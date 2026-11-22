# Notes for App Review (Apple) and Google Play review

Paste into App Store Connect > App Review Information > Notes, and into the Google Play "App access" section.

## Notes (English)

globalNameSearch checks whether a username, brand or project name is still available on public websites, so creators and businesses can pick a free name before they register accounts or a brand.

How it works
- The user enters a name. The app requests the public profile address on each site (for example https://site.example/NAME) directly from the device and only evaluates whether a page exists. The result per site is "available", "taken" or "unclear".
- No profile content (names, photos, posts, followers) is read, displayed or stored. The app does not link accounts to a person and does not search by email, phone or real name.
- Sites in sensitive categories (dating, adult, health, religion, politics and similar) are excluded.
- Owners of a username can ask to have it excluded (Art. 21 GDPR); the app then refuses to check it.

Account
- Optional. All core features work without an account. The account is shared with our website.
- Demo account: [REVIEW_EMAIL] / [REVIEW_PASSWORD] (create it on the website before submitting and confirm the email).
- Account deletion: Settings > Account > Delete account.

In-app purchases
- Auto-renewable subscriptions "Pro monthly" and "Pro yearly" (subscription group "Pro"), sold through In-App Purchase and managed with RevenueCat.
- Restore purchases: Pro screen > "Restore purchases". Manage: Pro screen > "Manage subscription".
- The app contains no links or calls to action for purchases outside the App Store. Users who subscribed on our website get Pro after signing in (Guideline 3.1.3(b), multiplatform services).

Advertising
- Free users can watch a rewarded video ad to check all sites for one name. Ads are only shown after the user taps the button; there are no banners or interstitials.
- Consent: Google UMP (TCF) where required, then the App Tracking Transparency prompt, then the ads SDK is initialised. Tracking only happens if the user allows it.

Steps to test
1. Search tab: enter "testbrand2026" and tap "Check". Popular platforms are checked.
2. Tap "Watch a short ad..." to check all sites (test ads in review builds may show "Test Ad").
3. Settings shows privacy policy, terms, legal notice, open source licenses, the opt-out contact and "Delete data on this device".

## Google Play: App access

All functionality is available without login. Optional login: [REVIEW_EMAIL] / [REVIEW_PASSWORD].
