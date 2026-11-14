"""Username existence detector.

Answers one question per site: is this username taken, available, or can we
not tell? Nothing from the profile page is extracted, returned or stored.

Statuses:
    taken      the site shows an account under this name
    available  the site says no such account
    uncertain  blocked, rate limited, error, or the site cannot tell names apart
    invalid    the name does not fit the site's username format
"""
from __future__ import annotations

import asyncio
import json
import re
import secrets
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Iterable

import httpx

TAKEN, AVAILABLE, UNCERTAIN, INVALID = "taken", "available", "uncertain", "invalid"

DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "en-US,en;q=0.9",
}
BLOCK_STATUSES = {401, 403, 407, 429, 999}
MAX_BODY = 1_000_000  # bytes read per page


@dataclass
class Result:
    site_id: str
    name: str
    url: str
    status: str
    reason: str = ""
    tier: int = 3

    def to_dict(self) -> dict:
        return asdict(self)


def load_rules(path: str | Path) -> list[dict]:
    return json.loads(Path(path).read_text(encoding="utf-8"))["rules"]


def select_rules(
    rules: Iterable[dict], max_tier: int = 1, tags: set[str] | None = None, ids: set[str] | None = None
) -> list[dict]:
    out = []
    for r in rules:
        if ids is not None:
            if r["id"] in ids:
                out.append(r)
            continue
        if r["tier"] > max_tier:
            continue
        if tags and not (tags & set(r["tags"])):
            continue
        out.append(r)
    return out


def decoy_username() -> str:
    """A random name nobody has registered, valid on most sites."""
    return "zq" + secrets.token_hex(7)


def classify(rule: dict, status_code: int, body: str, final_url: str) -> tuple[str, str]:
    """Pure decision logic. Returns (status, reason)."""
    for needle, why in (rule.get("errors") or {}).items():
        if needle in body:
            return UNCERTAIN, f"site_error:{why}"

    if status_code in BLOCK_STATUSES and not (status_code == 403 and rule.get("ignore403")):
        return UNCERTAIN, f"blocked_http_{status_code}"
    if status_code >= 500:
        return UNCERTAIN, f"server_http_{status_code}"

    check = rule["check"]
    if check == "status":
        if 200 <= status_code < 300:
            return TAKEN, ""
        if status_code in (404, 410):
            return AVAILABLE, ""
        return UNCERTAIN, f"unexpected_http_{status_code}"

    if check == "redirect":
        # Request is sent without following redirects.
        if 200 <= status_code < 300:
            return TAKEN, ""
        if 300 <= status_code < 400 or status_code in (404, 410):
            return AVAILABLE, ""
        return UNCERTAIN, f"unexpected_http_{status_code}"

    if check == "message":
        absence = rule.get("absence") or []
        presence = rule.get("presence") or []
        has_absence = any(s in body for s in absence)
        has_presence = any(s in body for s in presence) if presence else None
        if has_absence:
            return AVAILABLE, ""
        if has_presence:
            return TAKEN, ""
        if has_presence is None and absence and 200 <= status_code < 300:
            # Only absence markers are defined and none matched.
            return TAKEN, ""
        if status_code in (404, 410):
            return AVAILABLE, ""
        return UNCERTAIN, "no_marker_matched"

    return UNCERTAIN, "unknown_check"


class Detector:
    def __init__(
        self,
        client: httpx.AsyncClient | None = None,
        concurrency: int = 20,
        timeout: float = 12.0,
        verify_taken: bool = True,
        proxy: str | None = None,
    ):
        self._own_client = client is None
        self.client = client or httpx.AsyncClient(
            timeout=timeout, headers=DEFAULT_HEADERS, proxy=proxy, http2=False
        )
        self.sem = asyncio.Semaphore(concurrency)
        self.verify_taken = verify_taken

    async def aclose(self) -> None:
        if self._own_client:
            await self.client.aclose()

    async def __aenter__(self) -> "Detector":
        return self

    async def __aexit__(self, *exc) -> None:
        await self.aclose()

    async def _probe(self, rule: dict, username: str) -> tuple[str, str]:
        target = (rule.get("probe") or rule["url"]).replace("{username}", username)
        headers = dict(DEFAULT_HEADERS)
        headers.update(rule.get("headers") or {})
        method = "HEAD" if rule.get("head") and rule["check"] == "status" else "GET"
        follow = rule["check"] != "redirect"
        try:
            async with self.sem:
                async with self.client.stream(
                    method, target, headers=headers, follow_redirects=follow
                ) as resp:
                    body = ""
                    if rule["check"] == "message" or rule.get("errors"):
                        chunks, size = [], 0
                        async for chunk in resp.aiter_bytes():
                            chunks.append(chunk)
                            size += len(chunk)
                            if size >= MAX_BODY:
                                break
                        body = b"".join(chunks).decode(resp.encoding or "utf-8", errors="replace")
                    return classify(rule, resp.status_code, body, str(resp.url))
        except httpx.TimeoutException:
            return UNCERTAIN, "timeout"
        except httpx.HTTPError as e:
            return UNCERTAIN, f"network:{type(e).__name__}"

    async def check_site(self, rule: dict, username: str) -> Result:
        url = rule["url"].replace("{username}", username)
        res = Result(rule["id"], rule["name"], url, UNCERTAIN, tier=rule["tier"])

        regex = rule.get("regex")
        if regex:
            try:
                if not re.search(regex, username):
                    res.status, res.reason = INVALID, "username_format"
                    return res
            except re.error:
                pass

        res.status, res.reason = await self._probe(rule, username)

        if res.status == TAKEN and self.verify_taken:
            decoy_status, _ = await self._probe(rule, decoy_username())
            if decoy_status == TAKEN:
                # The site answers the same for a random name: it cannot tell.
                res.status, res.reason = UNCERTAIN, "indistinguishable"
        return res

    async def check(self, username: str, rules: list[dict]) -> list[Result]:
        return list(await asyncio.gather(*(self.check_site(r, username) for r in rules)))

    async def selfcheck(self, rules: list[dict]) -> list[dict]:
        """Run every rule against its known claimed/unclaimed test names.

        A rule passes when the claimed name reads as taken and the unclaimed
        name reads as available. Run this from the network the product will
        use (phone network or residential proxy), not from a datacenter.
        """

        async def one(rule: dict) -> dict:
            claimed = rule["test"].get("claimed")
            c_status, c_reason = (
                await self._probe(rule, claimed) if claimed else (UNCERTAIN, "no_claimed_name")
            )
            u_status, u_reason = await self._probe(rule, rule["test"]["unclaimed"])
            ok = c_status == TAKEN and u_status == AVAILABLE
            return {
                "id": rule["id"],
                "name": rule["name"],
                "tier": rule["tier"],
                "ok": ok,
                "claimed": c_status,
                "claimed_reason": c_reason,
                "unclaimed": u_status,
                "unclaimed_reason": u_reason,
            }

        return list(await asyncio.gather(*(one(r) for r in rules)))
