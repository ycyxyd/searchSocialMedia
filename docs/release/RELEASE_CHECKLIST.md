# Release checklist

Everything in the repository is ready to build. What remains needs your accounts, payment details,
signatures or a decision, so only you can do it. Work through the sections in order; later steps
use values from earlier ones.

Legend: [ ] to do. Commands run from the repository root unless noted.

## 0. Decisions and values to collect

- [ ] Final product name (default `globalNameSearch`) and domain, e.g. `globalnamesearch.com`
- [ ] Bundle ID / package name, default `de.globalnamesearch.app` (cannot be changed after the first store upload)
- [ ] Business address for Impressum and stores (a c/o or business address service is fine if you do not want your home address public)
- [ ] Contact, privacy and support email addresses
- [ ] Gewerbeanmeldung and tax: subscription income in Paddle, Apple and Google counts as business income; check Kleinunternehmerregelung with your Steuerberater
- [ ] Optional but recommended: a lawyer reviews docs/legal before launch (especially Art. 6(1)(f) reasoning and AGB)

## 1. Legal texts and placeholders

- [ ] Fill placeholders in `docs/legal/*.md`: `[STRASSE UND HAUSNUMMER]`, `[PLZ]`, `[STREET AND NUMBER]`, `[POSTCODE]`, `[PRIVACY_EMAIL]`, `[CONTACT_EMAIL]`, `[TELEFONNUMMER]`, USt-ID section, `[WEBSITE_DOMAIN]`, `[HOSTING_PROVIDER]` / `[HOSTING_ANBIETER]`, `[EMAIL_PROVIDER]` / `[E-MAIL_ANBIETER]`, `[PROXY_PROVIDER]` / `[PROXY_ANBIETER]`, `[RULES_URL]`
- [ ] `node scripts/sync-legal.mjs` (copies them into website and app)
- [ ] Replace `https://globalnamesearch.example` in `apps/saas/src/client/head.wasp.ts`
- [ ] `SITE_URL=https://your-domain node scripts/build-seo.mjs` (sitemap, robots, llms.txt)
- [ ] Replace `[WEBSITE_DOMAIN]` in `docs/store/*.md`

## 2. Website (Open SaaS) locally

Requirements: Node 24 (24.22.1 or newer, required by Wasp 0.26), Docker for the local database, Wasp CLI 0.26.1
(`npm i -g @wasp.sh/wasp-cli@0.26.1` or the installer from wasp.sh).

```bash
cd apps/saas
cp .env.server.example .env.server      # fill Paddle sandbox values, see section 3
cp .env.client.example .env.client
wasp start db                            # terminal 1
wasp db migrate-dev                      # terminal 2, applies migrations/
EMAIL_PROVIDER=Dummy wasp start          # emails are printed to the console
```

- [x] `migrations/20261122140000_init` is committed (generated with `prisma migrate diff` from the Wasp schema and tested on Postgres). `wasp db migrate-dev` locally then only applies it. After every later change to `schema.prisma` run `wasp db migrate-dev --name <change>` and commit the new folder, because production deploys apply only committed migrations.
- [ ] Sign up, confirm email from the console link, run a check on /check, open /pricing and /account
- [ ] `npm run test:server` in apps/saas passes

## 3. Payments on the website (Paddle)

- [ ] Paddle sandbox account, then a live account (Paddle checks the website and legal pages before approving)
- [ ] Product "Pro" with two prices: monthly €4.99, yearly €39 (Paddle handles VAT as merchant of record)
- [ ] Put the price IDs into `PAYMENTS_PRO_MONTHLY_PLAN_ID` and `PAYMENTS_PRO_YEARLY_PLAN_ID`
- [ ] API key (`PADDLE_API_KEY`), client-side token (`REACT_APP_PADDLE_CLIENT_TOKEN`)
- [ ] Notification destination `https://<server>/payments-webhook` with events transaction.completed, subscription.updated, subscription.canceled; secret into `PADDLE_WEBHOOK_SECRET`
- [ ] Default payment link / approved domain in Paddle set to your website
- [ ] Test purchase in sandbox, check /account shows Pro, cancel in the customer portal

## 4. Email sending

- [ ] SMTP provider with your domain verified (SPF, DKIM, DMARC), e.g. Brevo, Postmark, Amazon SES, Mailjet
- [ ] `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` as server secrets; `EMAIL_FROM` exported when deploying (read at build time)

## 5. Deploy the website (Fly.io example)

Prepared on 2026-11-22: Supabase project `globalnamesearch` (eu-central-1) as database, and in WSL
Ubuntu-24.04 Node 24, Wasp 0.26.1 and flyctl, repo in `~/work/searchSocialMedia`. Remaining:
`flyctl auth login`, then run `bash scripts/deploy-fly.sh` in WSL. It creates the Fly apps on first run,
asks for the Supabase session pooler URL, Brevo SMTP login and key, Paddle values, stages them as Fly
secrets and deploys. The site is then at https://globalnamesearch-client.fly.dev until your own domain
is connected. Commit the generated `fly-server.toml` and `fly-client.toml`.

Manual alternative:

```bash
cd apps/saas
export EMAIL_FROM=no-reply@your-domain
REACT_APP_PADDLE_CLIENT_TOKEN=live_... REACT_APP_PADDLE_SANDBOX_MODE=false \
  wasp deploy fly launch globalnamesearch fra \
  --server-secret PADDLE_API_KEY=... --server-secret PADDLE_WEBHOOK_SECRET=... \
  --server-secret PADDLE_SANDBOX_MODE=false \
  --server-secret PAYMENTS_PRO_MONTHLY_PLAN_ID=pri_... --server-secret PAYMENTS_PRO_YEARLY_PLAN_ID=pri_... \
  --server-secret SMTP_HOST=... --server-secret SMTP_PORT=587 \
  --server-secret SMTP_USERNAME=... --server-secret SMTP_PASSWORD=... \
  --server-secret ADMIN_EMAILS=you@your-domain \
  --server-secret REVENUECAT_WEBHOOK_AUTH=<long random string>
```

- [ ] Custom domains for client and server (`wasp deploy fly cmd certs create ...`, see Wasp docs "Deploying with the Wasp CLI")
- [ ] Later deploys: `wasp deploy fly deploy` (with the same REACT_APP_ variables and EMAIL_FROM exported)
- [ ] Optional proxy for server-side checks: `NAMECHECK_PROXY_URL`
- [ ] Run the selfcheck below from the server region and note sites that are blocked from datacenter IPs

## 6. Detector selfcheck (home network)

Done on 2026-11-22 from a residential connection in Germany: 418 of 769 tier 1+2 rules passed, failures
re-run once. Results are in `detector/rules/selfcheck-summary.json`; the exporter uses them and ships
411 rules to app and website. Dropped: rules with wrong answers (37) and rules that only ever return
"unclear" (except popular sites, which stay and show "unclear" with a link). Not yet working from this
network: Instagram (429), Reddit (403), TikTok and Pinterest (markers outdated), LinkedIn (999),
Behance, Tumblr, Flickr. Bandcamp and Dribbble were dropped. Repeat monthly:

```bash
cd detector
pip install -e .
PYTHONPATH=src python3 -m gns.cli selfcheck --tier 3 --out selfcheck.json
```

- [ ] Review sites reported as broken; remove or fix them in rules, then re-export:
  `PYTHONPATH=src python3 -m gns.export_app_rules rules/rules.json ../packages/core/rules/app-rules.json`
  and `node scripts/sync-core.mjs`
- [ ] Bump the version in rules.json when you change rules (the app prefers newer versions)

## 7. Developer and store accounts

- [ ] Apple Developer Program (99 USD/year). As an individual the seller name is your real name; as a company you need a D-U-N-S number.
- [ ] App Store Connect: Agreements, Tax and Banking (Paid Apps agreement) completed, otherwise subscriptions do not work
- [ ] Google Play Console (25 USD once). New personal accounts must run a closed test with at least 12 testers for 14 days before production access; an organisation account avoids this.
- [ ] Google Payments profile with bank account (merchant account) for subscriptions
- [ ] Expo account (free) for EAS Build: `npx eas-cli@latest login`, then in apps/mobile `npx eas-cli@latest init` (writes the project ID; put it into `EAS_PROJECT_ID`)

## 8. AdMob

- [ ] AdMob account, payments and tax info
- [ ] Two apps (iOS, Android) and one rewarded ad unit each; values into `ADMOB_IOS_APP_ID`, `ADMOB_ANDROID_APP_ID`, `ADMOB_REWARDED_IOS`, `ADMOB_REWARDED_ANDROID`
- [ ] Privacy & messaging: create a GDPR (European regulations) message and an IDFA explainer message, publish both. Without the GDPR message no ads are served in the EEA.
- [ ] app-ads.txt: host `https://your-domain/app-ads.txt` with the line AdMob shows you, and set the website URL in both store listings
- [ ] Optional: add Google's full SKAdNetwork list to `skAdNetworkItems` in apps/mobile/app.config.ts if you enable third-party bidding
- [ ] Release builds automatically use your units; debug builds always use Google test ads. Never click your own live ads.

## 9. In-app subscriptions and RevenueCat

- [ ] App Store Connect: create the app with the bundle ID, subscription group "Pro", products `pro_monthly` (1 month) and `pro_yearly` (1 year), prices, localised names, review screenshot of the Pro screen
- [ ] Google Play Console: subscription `pro` with base plans `monthly` and `yearly` (requires an uploaded build first, see section 10)
- [ ] RevenueCat: project, iOS app (App Store Connect API key / In-App Purchase key), Android app (service account JSON)
- [ ] RevenueCat entitlement `pro` with all products attached; offering `default` with packages Monthly and Annual
- [ ] Public SDK keys into `REVENUECAT_APPLE_KEY` / `REVENUECAT_GOOGLE_KEY`
- [ ] RevenueCat > Integrations > Webhooks: URL `https://<server>/api/revenuecat-webhook`, Authorization header = `REVENUECAT_WEBHOOK_AUTH`
- [ ] Sandbox purchase on a device: Pro screen shows active, website /account shows Pro after signing in with the same account

## 10. Build and submit the apps (EAS)

Set the variables from `apps/mobile/.env.example` as EAS environment variables for the `production` environment
(`npx eas-cli@latest env:create --environment production ...`) or in a local `.env`.

```bash
cd apps/mobile
npm ci
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
```

- [ ] EAS creates and stores the Android upload key and iOS certificates when asked; keep "Let EAS manage credentials"
- [ ] First Android upload: create the app in Play Console, upload the .aab manually once (or `eas submit` with a service account key)
- [ ] `npx eas-cli@latest submit --platform ios --profile production` (uploads to TestFlight)
- [ ] `npx eas-cli@latest submit --platform android --profile production` (internal track, draft)
- [ ] Test on real devices via TestFlight and the internal track: consent dialog, ATT prompt, rewarded ad (test ads on test devices), purchase, restore, login, account deletion, all three languages, dark mode

## 11. Store listings

- [ ] Texts from `docs/store/listing.md`, icon from `apps/mobile/assets/icon.png`, Play feature graphic from `docs/store/assets/`
- [ ] Screenshots (see listing.md)
- [ ] Privacy answers from `docs/store/app-privacy.md`, review notes from `docs/store/review-notes.md` with a working review account
- [ ] Privacy policy URL, support URL, marketing URL
- [ ] Apple: export compliance is preset (no non-exempt encryption). EU trader status (DSA): declare yourself a trader and enter the business address and contact details; they are shown in the EU storefront.
- [ ] Google: Data safety, Ads, Target audience (18+), Content rating, Account deletion URL, App access
- [ ] Countries: all, unless you decide otherwise. China mainland App Store needs extra licences; leave it out.
- [ ] Submit for review. Typical Apple questions concern Guideline 5.1.1 (data collection); answer with the "How it works" part of review-notes.md.

## 12. After launch

- [ ] Monitor RevenueCat, Paddle and AdMob dashboards; check the webhook logs for errors
- [ ] Opt-out requests: `node scripts/opt-out-hash.mjs <username> --add`, set `NAMECHECK_OPT_OUT_SHA256` for immediate effect on the website, re-export rules, ship with the next app update or host the rule set at `RULES_URL`
- [ ] Re-run the selfcheck monthly and update the rules
- [ ] Optional later: Chinese platforms (Bilibili, Douyin, Weibo) and Discord need custom checks; X/Twitter is excluded because it blocks automated checks

## What cannot be automated here

The build machine used for this project cannot reach Google's Maven repository, the Expo API or
Prisma's engine downloads. These steps therefore ran on your side only: `wasp db migrate-dev`,
EAS builds, store uploads, and the detector selfcheck from a residential network.
