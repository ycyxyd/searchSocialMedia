"""Build the filtered rule set (rules.json) from Maigret's data.json.

Only site rules are taken from Maigret (MIT). Everything that turns an
existence check into a person profile is dropped here: non-username id types,
mirror/aggregator sites, fuzzy search engines, login-walled sites and the
sensitive categories listed in rules/policy.json.

Usage:
    python -m gns.build_rules vendor_data/data.json rules/policy.json rules/rules.json
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path

CHECK_TYPES = {"status_code": "status", "message": "message", "response_url": "redirect"}


def _slug(name: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return s or "site"


def _resolve(site: dict, engines: dict) -> dict:
    """Merge the engine template under the site's own fields."""
    engine = site.get("engine")
    if not engine:
        return dict(site)
    template = engines.get(engine, {}).get("site", {})
    merged = dict(template)
    merged.update(site)
    return merged


def _fill(url: str, site: dict) -> str:
    main = (site.get("urlMain") or "").rstrip("/")
    return url.replace("{urlMain}", main).replace("{urlSubpath}", site.get("urlSubpath", ""))


def exclusion_reason(name: str, site: dict, policy: dict) -> str | None:
    if site.get("disabled"):
        return "disabled_upstream"
    if site.get("type", "username") != "username":
        return "not_username_id"
    if site.get("protocol") in policy["excluded_protocols"]:
        return "protocol"
    if set(site.get("tags", [])) & set(policy["excluded_tags"]):
        return "sensitive_tag"
    if set(site.get("protection", [])) & set(policy["excluded_protections"]):
        return "login_required"
    if site.get("activation"):
        return "needs_token_activation"
    if site.get("source") or site.get("mirrors"):
        return "mirror_or_aggregator"
    if site.get("similarSearch") or "Search" in (site.get("engine") or ""):
        return "fuzzy_search"
    if site.get("requestPayload") or site.get("requestMethod") == "POST":
        return "post_request"
    if name in policy.get("excluded_names", []):
        return "excluded_by_name"
    if site.get("checkType") not in CHECK_TYPES:
        return "unknown_check_type"
    if "{username}" not in (site.get("url") or ""):
        return "no_profile_url"
    if not site.get("usernameUnclaimed"):
        return "no_test_username"
    return None


def to_rule(name: str, site: dict, policy: dict, used_ids: set[str]) -> dict:
    rid = base = _slug(name)
    n = 2
    while rid in used_ids:
        rid = f"{base}-{n}"
        n += 1
    used_ids.add(rid)

    rank = site.get("alexaRank")
    if rank and rank <= policy["tier1_max_rank"]:
        tier = 1
    elif rank:
        tier = 2
    else:
        tier = 3

    rule = {
        "id": rid,
        "name": name,
        "url": _fill(site["url"], site),
        "main": site.get("urlMain"),
        "check": CHECK_TYPES[site["checkType"]],
        "tier": tier,
        "tags": sorted(site.get("tags", [])),
        "test": {"claimed": site.get("usernameClaimed"), "unclaimed": site["usernameUnclaimed"]},
    }
    if site.get("urlProbe"):
        rule["probe"] = _fill(site["urlProbe"], site)
    if rank:
        rule["rank"] = rank
    for src, dst in (
        ("presenseStrs", "presence"),
        ("absenceStrs", "absence"),
        ("errors", "errors"),
        ("headers", "headers"),
        ("regexCheck", "regex"),
        ("protection", "protection"),
        ("errorUrl", "error_url"),
    ):
        if site.get(src):
            rule[dst] = site[src]
    if site.get("ignore403"):
        rule["ignore403"] = True
    if site.get("requestHeadOnly"):
        rule["head"] = True
    return rule


def build(data: dict, policy: dict, source_sha256: str = "") -> tuple[dict, Counter]:
    engines = data.get("engines", {})
    reasons: Counter = Counter()
    rules: list[dict] = []
    used: set[str] = set()
    for name, raw in data["sites"].items():
        site = _resolve(raw, engines)
        reason = exclusion_reason(name, site, policy)
        if reason:
            reasons[reason] += 1
            continue
        rules.append(to_rule(name, site, policy, used))
    rules.sort(key=lambda r: (r["tier"], r.get("rank", 10**9), r["id"]))
    out = {
        "version": date.today().strftime("%Y.%m.%d"),
        "source": {
            "project": "Maigret (MIT) https://github.com/soxoj/maigret",
            "file": "maigret/resources/data.json",
            "sha256": source_sha256,
        },
        "counts": {
            "total": len(rules),
            "tier1": sum(r["tier"] == 1 for r in rules),
            "tier2": sum(r["tier"] == 2 for r in rules),
            "tier3": sum(r["tier"] == 3 for r in rules),
        },
        "rules": rules,
    }
    return out, reasons


def main(argv: list[str]) -> int:
    if len(argv) != 4:
        print(__doc__)
        return 2
    src, policy_path, dst = map(Path, argv[1:])
    raw = src.read_bytes()
    data = json.loads(raw)
    policy = json.loads(policy_path.read_text(encoding="utf-8"))
    out, reasons = build(data, policy, hashlib.sha256(raw).hexdigest())
    dst.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"source sites: {len(data['sites'])}")
    print(f"kept: {out['counts']}")
    print("excluded:")
    for reason, n in reasons.most_common():
        print(f"  {reason}: {n}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
