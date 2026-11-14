# globalNameSearch: rules and detector

Checks whether a username is taken on a site. It returns only `taken`,
`available`, `uncertain` or `invalid` per site. No profile content is read
out, returned or stored.

## Layout

| Path | Purpose |
| --- | --- |
| `rules/policy.json` | Filter policy: excluded categories, protocols, tier threshold |
| `rules/rules.json` | Generated rule set (do not edit by hand) |
| `src/gns/build_rules.py` | Builds `rules.json` from Maigret's `data.json` |
| `src/gns/detector.py` | Async detector with decoy verification |
| `src/gns/cli.py` | `check` and `selfcheck` commands |
| `tests/` | Unit tests, no network needed |

## Setup

All commands below run inside `detector/`.

```bash
pip install -e ".[dev]"
pytest
```

## Rebuild the rules

```bash
mkdir -p vendor_data
curl -sSL -o vendor_data/data.json \
  https://raw.githubusercontent.com/soxoj/maigret/main/maigret/resources/data.json
python -m gns.build_rules vendor_data/data.json rules/policy.json rules/rules.json
```

Review the diff of `rules.json` before releasing a new version. Rules are
never pulled from upstream automatically at runtime.

## Use

```bash
python -m gns.cli check myname                 # tier 1 (top sites)
python -m gns.cli check myname --tier 2 --json
python -m gns.cli check myname --tags social,coding
python -m gns.cli selfcheck --tier 1 --out selfcheck.json
```

`selfcheck` runs every rule against its known claimed and unclaimed test
names and prints the pass rate. Run it from a home or mobile connection.
Datacenter IPs are blocked by many large sites and give misleading numbers.

## What is filtered out

- Sites disabled upstream
- Dating, adult, religion, health, psychology, parenting, gambling, firearms,
  military, cybercrime, torrent (see `policy.json`)
- Tor, I2P and DNS checks
- Lookups by platform id instead of username
- Mirror and aggregator sites, fuzzy search engines
- Sites needing login, guest tokens or POST requests

## How a result is decided

1. Username does not match the site's format: `invalid`, no request sent.
2. Known error text, HTTP 401/403/407/429/999 or 5xx: `uncertain`.
3. By rule type: HTTP status, page markers, or redirect.
4. Every `taken` hit is re-checked with a random decoy name. If the decoy
   also reads as taken, the result becomes `uncertain`.

## Licenses

Site rules derive from Maigret, which derives from Sherlock. Both are MIT.
See `THIRD_PARTY_NOTICES.md`. Keep that file in every distribution.
