import json
from pathlib import Path

import httpx
import pytest

from gns.build_rules import build, exclusion_reason
from gns.detector import AVAILABLE, INVALID, TAKEN, UNCERTAIN, Detector, classify, select_rules

ROOT = Path(__file__).resolve().parents[1]
POLICY = json.loads((ROOT / "rules" / "policy.json").read_text(encoding="utf-8"))

STATUS = {"id": "s", "name": "S", "url": "https://s.test/{username}", "check": "status", "tier": 1, "tags": []}
MESSAGE = {
    "id": "m", "name": "M", "url": "https://m.test/u/{username}", "check": "message", "tier": 1, "tags": [],
    "presence": ['"name":'], "absence": ["Not Found"], "errors": {"captcha-page": "Captcha"},
}
REDIRECT = {"id": "r", "name": "R", "url": "https://r.test/{username}", "check": "redirect", "tier": 1, "tags": []}
ALWAYS200 = {"id": "a", "name": "A", "url": "https://a.test/{username}", "check": "status", "tier": 1, "tags": []}
REGEX = dict(STATUS, id="x", regex="^[a-z]{3,10}$")


# --- classify -------------------------------------------------------------

@pytest.mark.parametrize(
    "rule,code,body,expected",
    [
        (STATUS, 200, "", TAKEN),
        (STATUS, 404, "", AVAILABLE),
        (STATUS, 403, "", UNCERTAIN),
        (STATUS, 429, "", UNCERTAIN),
        (STATUS, 503, "", UNCERTAIN),
        (STATUS, 302, "", UNCERTAIN),
        (dict(STATUS, ignore403=True), 403, "", UNCERTAIN),
        (MESSAGE, 200, '{"name": "x"}', TAKEN),
        (MESSAGE, 200, "Not Found", AVAILABLE),
        (MESSAGE, 404, "Not Found", AVAILABLE),
        (MESSAGE, 200, "<html>login wall</html>", UNCERTAIN),
        (MESSAGE, 200, "captcha-page", UNCERTAIN),
        (dict(MESSAGE, presence=[]), 200, "some profile", TAKEN),
        (REDIRECT, 200, "", TAKEN),
        (REDIRECT, 302, "", AVAILABLE),
        (REDIRECT, 403, "", UNCERTAIN),
    ],
)
def test_classify(rule, code, body, expected):
    assert classify(rule, code, body, "")[0] == expected


def test_absence_wins_over_presence():
    assert classify(MESSAGE, 200, '"name": Not Found', "")[0] == AVAILABLE


# --- detector with a fake network ----------------------------------------

def handler(request: httpx.Request) -> httpx.Response:
    host, path = request.url.host, request.url.path
    if host == "s.test":
        return httpx.Response(200 if path == "/alice" else 404)
    if host == "m.test":
        if path == "/u/alice":
            return httpx.Response(200, text='{"name": "alice"}')
        return httpx.Response(200, text="Not Found")
    if host == "r.test":
        if path == "/alice":
            return httpx.Response(200)
        return httpx.Response(302, headers={"location": "https://r.test/"})
    if host == "a.test":
        return httpx.Response(200)  # same answer for every name
    if host == "t.test":
        raise httpx.ReadTimeout("slow")
    return httpx.Response(500)


@pytest.fixture
async def detector():
    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    d = Detector(client=client)
    yield d
    await client.aclose()


async def test_taken_and_available(detector):
    rules = [STATUS, MESSAGE, REDIRECT]
    taken = {r.site_id: r.status for r in await detector.check("alice", rules)}
    free = {r.site_id: r.status for r in await detector.check("bob", rules)}
    assert taken == {"s": TAKEN, "m": TAKEN, "r": TAKEN}
    assert free == {"s": AVAILABLE, "m": AVAILABLE, "r": AVAILABLE}


async def test_decoy_catches_site_that_always_says_yes(detector):
    (res,) = await detector.check("alice", [ALWAYS200])
    assert res.status == UNCERTAIN and res.reason == "indistinguishable"


async def test_regex_invalid_makes_no_request(detector):
    (res,) = await detector.check("Alice_99", [REGEX])
    assert res.status == INVALID


async def test_timeout_is_uncertain(detector):
    rule = dict(STATUS, id="t", url="https://t.test/{username}")
    (res,) = await detector.check("alice", [rule])
    assert res.status == UNCERTAIN and res.reason == "timeout"


async def test_result_carries_no_profile_content(detector):
    (res,) = await detector.check("alice", [MESSAGE])
    assert set(res.to_dict()) == {"site_id", "name", "url", "status", "reason", "tier"}


async def test_selfcheck(detector):
    rules = [
        dict(STATUS, test={"claimed": "alice", "unclaimed": "nobody"}),
        dict(ALWAYS200, test={"claimed": "alice", "unclaimed": "nobody"}),
    ]
    report = {r["id"]: r["ok"] for r in await detector.selfcheck(rules)}
    assert report == {"s": True, "a": False}


# --- rule building --------------------------------------------------------

BASE = {"url": "https://x.test/{username}", "checkType": "status_code", "usernameUnclaimed": "nobody"}


@pytest.mark.parametrize(
    "extra,reason",
    [
        ({}, None),
        ({"disabled": True}, "disabled_upstream"),
        ({"tags": ["dating"]}, "sensitive_tag"),
        ({"tags": ["porn", "video"]}, "sensitive_tag"),
        ({"tags": ["religion"]}, "sensitive_tag"),
        ({"tags": ["medicine"]}, "sensitive_tag"),
        ({"protocol": "tor"}, "protocol"),
        ({"type": "vk_id"}, "not_username_id"),
        ({"protection": ["login"]}, "login_required"),
        ({"source": "Twitter"}, "mirror_or_aggregator"),
        ({"similarSearch": True}, "fuzzy_search"),
        ({"activation": {"method": "twitter"}}, "needs_token_activation"),
    ],
)
def test_exclusion(extra, reason):
    assert exclusion_reason("X", dict(BASE, **extra), POLICY) == reason


def test_build_resolves_engine_and_tiers():
    data = {
        "engines": {"E": {"site": {"checkType": "message", "url": "{urlMain}{urlSubpath}/u/{username}", "absenceStrs": ["nope"]}}},
        "sites": {
            "Forum": {"engine": "E", "urlMain": "https://f.test/", "urlSubpath": "/forum", "usernameUnclaimed": "n", "usernameClaimed": "y"},
            "Big": dict(BASE, alexaRank=10),
            "Mid": dict(BASE, alexaRank=90000),
            "Bad": dict(BASE, tags=["erotic"]),
        },
    }
    out, reasons = build(data, POLICY)
    by_id = {r["id"]: r for r in out["rules"]}
    assert by_id["forum"]["url"] == "https://f.test/forum/u/{username}"
    assert by_id["forum"]["check"] == "message" and by_id["forum"]["tier"] == 3
    assert by_id["big"]["tier"] == 1 and by_id["mid"]["tier"] == 2
    assert "bad" not in by_id and reasons["sensitive_tag"] == 1
    assert out["rules"][0]["id"] == "big"


def test_shipped_rules_have_no_sensitive_sites():
    rules = json.loads((ROOT / "rules" / "rules.json").read_text(encoding="utf-8"))["rules"]
    banned = set(POLICY["excluded_tags"])
    assert rules and not [r["id"] for r in rules if banned & set(r["tags"])]
    assert len({r["id"] for r in rules}) == len(rules)
    assert all("{username}" in r["url"] for r in rules)
    assert select_rules(rules, max_tier=1)


# --- parity with the TypeScript core ---------------------------------------

VECTORS = json.loads((ROOT.parent / "packages" / "core" / "test" / "vectors.json").read_text(encoding="utf-8"))
CHECK_MAP = {"status": "status", "message": "message", "redirect": "redirect"}


@pytest.mark.parametrize("case", VECTORS["cases"], ids=lambda c: f"{c['rule']}-{c['status']}-{c['expect']}")
def test_shared_vectors(case):
    rule = dict(VECTORS["rules"][case["rule"]])
    rule["check"] = CHECK_MAP[rule["check"]]
    assert classify(rule, case["status"], case["body"], "")[0] == case["expect"]


def test_app_export_filters():
    from gns.export_app_rules import export

    base = {"check": "status", "tags": ["social"], "test": {"unclaimed": "n"}}
    rules = [
        dict(base, id="a", name="Instagram", url="https://a.test/{username}", main="https://a.test/", tier=1),
        dict(base, id="b", name="B", url="https://a.test/x/{username}", main="https://www.a.test/", tier=1),
        dict(base, id="c", name="C", url="http://c.test/{username}", main="http://c.test/", tier=1),
        dict(base, id="d", name="D", url="https://d.test/{username}", main="https://d.test/", tier=1, protection=["cf_js_challenge"]),
        dict(base, id="e", name="E", url="https://e.test/{username}", main="https://e.test/", tier=3),
    ]
    out = export(rules)
    assert [r["id"] for r in out] == ["a"]
    assert out[0]["popular"] is True and out[0]["category"] == "social"
    assert "test" not in out[0]


def test_opt_out_list(tmp_path):
    from gns.export_app_rules import read_opt_out

    f = tmp_path / "opt-out.sha256.txt"
    h = "a" * 64
    f.write_text(f"# comment\n{h.upper()}  # owner request\n\n{h}\n", encoding="utf-8")
    assert read_opt_out(f) == [h]
    assert read_opt_out(tmp_path / "missing.txt") == []
    f.write_text("not-a-hash\n", encoding="utf-8")
    with pytest.raises(ValueError):
        read_opt_out(f)


def test_quality_verdict():
    from gns.export_app_rules import quality_verdict

    assert quality_verdict(None, False) is None
    assert quality_verdict([1, 0, "ok", "taken", "available"], False) is None
    assert quality_verdict([0, 0, "c=available,u=available", "available", "available"], True) == "wrong_result"
    assert quality_verdict([0, 0, "blocked_http_403", "uncertain", "uncertain"], False) == "always_uncertain"
    assert quality_verdict([0, 0, "blocked_http_403", "uncertain", "uncertain"], True) is None
    assert quality_verdict([0, 0, "timeout", "uncertain", "uncertain"], False) is None
