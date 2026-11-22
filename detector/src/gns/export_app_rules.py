"""Export the compact rule set the mobile app and the TypeScript core ship with.

Takes rules/rules.json (already filtered by build_rules) and keeps tier 1 and 2.
Drops sites behind JavaScript challenges or bot walls, which a plain HTTP client
cannot pass, and keeps one rule per host so regional copies do not repeat.

Usage:
    python -m gns.export_app_rules rules/rules.json ../packages/core/rules/app-rules.json
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

UNPASSABLE = {"cf_js_challenge", "cf_firewall", "custom_bot_protection"}

# Shown to every user for free. Names must match rule names; missing ones are skipped.
POPULAR = [
    "Instagram", "TikTok", "YouTube", "Facebook", "Twitch", "Reddit", "Pinterest",
    "Telegram", "GitHub", "LinkedIn", "Spotify", "SoundCloud", "Tumblr", "Medium",
    "Substack", "Bluesky", "linktr.ee", "Behance", "Dribbble", "GitLab", "Imgur",
    "Vimeo", "Patreon", "Steam", "Snapchat", "Threads", "Etsy", "Kick", "Discord",
    "Bandcamp", "DailyMotion", "Flickr", "VK", "Weibo", "Bilibili", "Douyin",
]

CATEGORY_BY_TAG = [
    ("social", {"social", "networking", "messaging", "links"}),
    ("video", {"video", "streaming"}),
    ("music", {"music"}),
    ("dev", {"coding", "tech", "hacking"}),
    ("creative", {"art", "design", "photo", "sharing"}),
    ("gaming", {"gaming"}),
    ("business", {"business", "shopping", "freelance", "finance", "crypto"}),
    ("writing", {"blog", "writing", "news"}),
]

KEEP = (
    "id", "name", "url", "main", "check", "tier", "probe", "presence", "absence",
    "errors", "headers", "regex", "ignore403", "head",
)


def category(tags: list[str]) -> str:
    tagset = set(tags)
    for name, group in CATEGORY_BY_TAG:
        if tagset & group:
            return name
    return "other"


def host(rule: dict) -> str:
    h = urlparse(rule.get("main") or rule["url"]).hostname or rule["id"]
    return h.removeprefix("www.")


TRANSIENT = ("timeout", "server_http_", "blocked_http_429", "network:ReadTimeout", "network:RemoteProtocolError")


def quality_verdict(result: list | None, popular: bool) -> str | None:
    """Why a rule should be left out of the app, based on the last selfcheck, or None to keep it.

    result is [first_pass_ok, second_pass_ok, reason, claimed_status, unclaimed_status].
    - Wrong answers (a known name reads as free, or a random name reads as taken) are always dropped.
    - Rules that only ever return "uncertain" (blocked, markers outdated) are dropped unless popular,
      because users expect to see popular sites, shown as "unclear" with a link.
    - Transient failures (timeouts, 5xx, rate limits) are kept.
    """
    if result is None or result[0] or result[1]:
        return None
    reason = str(result[2])
    if reason.startswith("c="):
        return "wrong_result"
    if popular or reason.startswith(TRANSIENT):
        return None
    return "always_uncertain"


def export(rules: list[dict], quality: dict | None = None) -> list[dict]:
    seen: set[str] = set()
    popular = {n.lower() for n in POPULAR}
    quality = quality or {}
    out = []
    for r in rules:  # already sorted by tier, then rank
        if r["tier"] > 2 or UNPASSABLE & set(r.get("protection", [])):
            continue
        if quality_verdict(quality.get(r["id"]), r["name"].lower() in popular):
            continue
        # iOS (ATS) and Android block cleartext HTTP by default.
        if not r["url"].startswith("https://") or not (r.get("probe") or "https://").startswith("https://"):
            continue
        h = host(r)
        if h in seen:
            continue
        seen.add(h)
        item = {k: r[k] for k in KEEP if k in r}
        item["category"] = category(r.get("tags", []))
        if r["name"].lower() in popular:
            item["popular"] = True
        out.append(item)
    return out


HEX64 = re.compile(r"^[0-9a-f]{64}$")


def read_opt_out(path: Path) -> list[str]:
    """SHA-256 hashes of usernames whose owners objected (one per line, # comments)."""
    if not path.exists():
        return []
    out: set[str] = set()
    for line in path.read_text(encoding="utf-8").splitlines():
        h = line.split("#", 1)[0].strip().lower()
        if not h:
            continue
        if not HEX64.match(h):
            raise ValueError(f"invalid opt-out hash in {path}: {h!r}")
        out.add(h)
    return sorted(out)


def main(argv: list[str]) -> int:
    if len(argv) != 3:
        print(__doc__)
        return 2
    src, dst = Path(argv[1]), Path(argv[2])
    data = json.loads(src.read_text(encoding="utf-8"))
    qfile = src.parent / "selfcheck-summary.json"
    qdata = json.loads(qfile.read_text(encoding="utf-8")) if qfile.exists() else {}
    quality = qdata.get("results", {})
    # A new selfcheck changes the exported set, so it also bumps the version apps compare.
    version = max(data["version"], str(qdata.get("date", "")).replace("-", "."))
    rules = export(data["rules"], quality)
    payload = {
        "version": version,
        "source": data["source"],
        "count": len(rules),
        "popular": sum(bool(r.get("popular")) for r in rules),
        "rules": rules,
        "optOut": read_opt_out(src.parent / "opt-out.sha256.txt"),
    }
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"exported {payload['count']} rules, {payload['popular']} popular, to {dst}")
    missing = sorted({n for n in POPULAR} - {r["name"] for r in rules})
    if missing:
        print("popular names not found:", ", ".join(missing))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
