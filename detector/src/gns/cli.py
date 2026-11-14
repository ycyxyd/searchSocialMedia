"""Command line for the detector.

    python -m gns.cli check <username> [--tier 1] [--tags social,coding] [--json]
    python -m gns.cli selfcheck [--tier 1] [--out report.json]
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
from collections import Counter
from pathlib import Path

from .detector import Detector, load_rules, select_rules

DEFAULT_RULES = Path(__file__).resolve().parents[2] / "rules" / "rules.json"


def _common(p: argparse.ArgumentParser) -> None:
    p.add_argument("--rules", default=str(DEFAULT_RULES))
    p.add_argument("--tier", type=int, default=1, help="1 = top sites, 2 = ranked sites, 3 = all")
    p.add_argument("--tags", default="", help="comma separated, e.g. social,coding")
    p.add_argument("--sites", default="", help="comma separated rule ids")
    p.add_argument("--concurrency", type=int, default=20)
    p.add_argument("--timeout", type=float, default=12.0)
    p.add_argument("--proxy", default=None)


def _pick(args) -> list[dict]:
    rules = load_rules(args.rules)
    tags = {t for t in args.tags.split(",") if t} or None
    ids = {s for s in args.sites.split(",") if s} or None
    return select_rules(rules, max_tier=args.tier, tags=tags, ids=ids)


async def _check(args) -> int:
    rules = _pick(args)
    async with Detector(concurrency=args.concurrency, timeout=args.timeout, proxy=args.proxy) as d:
        results = await d.check(args.username, rules)
    if args.json:
        print(json.dumps([r.to_dict() for r in results], ensure_ascii=False, indent=1))
        return 0
    order = {"taken": 0, "available": 1, "uncertain": 2, "invalid": 3}
    for r in sorted(results, key=lambda r: (order[r.status], r.name.lower())):
        extra = f"  ({r.reason})" if r.reason else ""
        print(f"{r.status:<10} {r.name:<28} {r.url}{extra}")
    print("\n" + "  ".join(f"{k}: {v}" for k, v in Counter(r.status for r in results).items()))
    return 0


async def _selfcheck(args) -> int:
    rules = _pick(args)
    async with Detector(concurrency=args.concurrency, timeout=args.timeout, proxy=args.proxy) as d:
        report = await d.selfcheck(rules)
    passed = [r for r in report if r["ok"]]
    print(f"rules tested: {len(report)}  passed: {len(passed)}  ({len(passed) / max(len(report), 1):.0%})")
    reasons = Counter(
        (r["claimed_reason"] or r["unclaimed_reason"] or f"claimed={r['claimed']},unclaimed={r['unclaimed']}")
        for r in report
        if not r["ok"]
    )
    for reason, n in reasons.most_common(15):
        print(f"  {n:>5}  {reason}")
    if args.out:
        Path(args.out).write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"report written to {args.out}")
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="gns")
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("check", help="check one username")
    c.add_argument("username")
    c.add_argument("--json", action="store_true")
    _common(c)
    s = sub.add_parser("selfcheck", help="measure rule accuracy with known test names")
    s.add_argument("--out", default="")
    _common(s)
    args = ap.parse_args(argv)
    return asyncio.run(_check(args) if args.cmd == "check" else _selfcheck(args))


if __name__ == "__main__":
    sys.exit(main())
