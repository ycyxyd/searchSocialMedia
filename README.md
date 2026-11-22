# searchSocialMedia (globalNameSearch)

Username availability checker for creators and brands. Checks whether a name is free on 600+
websites, which domains are registered, and links to official trademark searches. Only the status
per site is returned, never profile content.

| Folder | Content |
| --- | --- |
| `detector/` | Site rules (derived from Maigret, MIT), Python detector, selfcheck, rule export |
| `packages/core/` | Shared TypeScript detection core used by app and website |
| `apps/mobile/` | iOS and Android app (Expo SDK 58, Expo Router, AdMob rewarded ads, RevenueCat) |
| `apps/saas/` | Website with accounts, membership and payments (Open SaaS / Wasp, Paddle) |
| `docs/legal/` | Privacy policy, terms, imprint (DE and EN), synced into app and website |
| `docs/store/` | Store texts, privacy answers, review notes, store graphics |
| `docs/release/` | Release checklist: everything that needs your accounts |

## Plans

| | Free | Pro (€4.99/month, €39/year) |
| --- | --- | --- |
| Popular platforms | Yes | Yes |
| All sites | App: one rewarded ad per name. Web: free account, 3 per day | Always |
| Ads | Only rewarded, user initiated | None |
| Watchlist (app) | 3 names | Unlimited |
| Share and CSV export | No | Yes |

One account works on website and app. Web purchases go through Paddle, app purchases through
Apple and Google (RevenueCat); a webhook keeps the account in sync.

## Develop

```bash
# rules and detector
cd detector && PYTHONPATH=src python3 -m pytest -q

# shared core
cd packages/core && npm ci && npm test

# app
cd apps/mobile && npm ci && npx expo start        # needs a development build for ads and purchases
npm run typecheck && npm run lint && npm test

# website
cd apps/saas && wasp start db && wasp db migrate-dev && EMAIL_PROVIDER=Dummy wasp start
```

After editing `docs/legal` run `node scripts/sync-legal.mjs`. After editing `packages/core` or the
rules run `node scripts/sync-core.mjs` (the website keeps a copy so Wasp can deploy it).

Release: see [`docs/release/RELEASE_CHECKLIST.md`](docs/release/RELEASE_CHECKLIST.md).

## Scope

In scope: is a username taken or free, per site. Out of scope: profile details, linking accounts to
a person, lookups by email or phone, and sites in sensitive categories (dating, adult, religion,
health and others, see `detector/rules/policy.json`). Owners can have their username excluded
(`scripts/opt-out-hash.mjs`).

## Licenses

Site rules are derived from Maigret and Sherlock (both MIT), see `detector/THIRD_PARTY_NOTICES.md`.
The website is based on Open SaaS (MIT), see `apps/saas/LICENSE.open-saas`.
