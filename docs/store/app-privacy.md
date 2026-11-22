# Privacy answers for the stores

Based on the code in apps/mobile and the privacy policy in docs/legal. Check the AdMob part against
Google's current disclosure pages before submitting, because Google updates them:
- Apple: "Prepare for Apple's App Store data disclosure requirements" in the AdMob iOS docs
- Google Play: "Google Mobile Ads SDK: Data safety" in the AdMob Android docs

What the app itself sends:
- Name checks go from the device directly to the checked websites and to rdap.org (domains). Not to us.
- Account (optional): email, password, session to our server (API_URL).
- RevenueCat: app user ID (account ID when signed in), purchase receipts.
- AdMob (free users, after consent): advertising ID, IP address, ad interaction, diagnostics.
- Rule updates (optional RULES_URL): plain download, no personal data.

## Apple App Store: App Privacy

Data used to track you (only if the user allows tracking in the ATT prompt):
- Identifiers: Device ID (IDFA) for Third-Party Advertising

Data linked to you:
- Contact Info: Email Address. Purpose: App Functionality (account). Optional.
- Identifiers: User ID. Purpose: App Functionality (account, purchases).
- Purchases: Purchase History. Purpose: App Functionality.

Data not linked to you (AdMob, collected by Google):
- Location: Coarse Location (derived from IP). Purpose: Third-Party Advertising.
- Identifiers: Device ID. Purpose: Third-Party Advertising (also listed under tracking above).
- Usage Data: Product Interaction, Advertising Data. Purpose: Third-Party Advertising, Analytics.
- Diagnostics: Crash Data, Performance Data, Other Diagnostic Data. Purpose: Third-Party Advertising (fraud prevention).

Not collected: names the user checks (they never reach us or our partners), contacts, photos, health, financial info, precise location, browsing history, search history.

Privacy manifest: the app's own manifest is in app.config.ts (UserDefaults, CA92.1). The Google Mobile Ads SDK and RevenueCat ship their own manifests.

## Google Play: Data safety

Does the app collect or share user data? Yes.
Is all data encrypted in transit? Yes.
Do you provide a way for users to request deletion? Yes (in the app: Settings > Account > Delete account; on the website: Account page; or by email).

| Data type | Collected | Shared | Optional | Purpose |
| --- | --- | --- | --- | --- |
| Personal info: Email address | Yes | No | Yes | Account management |
| Personal info: User IDs | Yes | No | Yes | Account management, App functionality |
| Financial info: Purchase history | Yes | No | Yes | App functionality |
| Location: Approximate location | Yes (AdMob) | Yes (AdMob) | No | Advertising or marketing |
| App activity: App interactions | Yes (AdMob) | Yes (AdMob) | No | Advertising or marketing, Analytics |
| App info and performance: Crash logs, Diagnostics | Yes (AdMob) | Yes (AdMob) | No | Advertising or marketing, Fraud prevention |
| Device or other IDs | Yes (AdMob, RevenueCat) | Yes (AdMob) | No | Advertising or marketing, App functionality |

"Optional" for AdMob data is "No" for free users who watch ads; Pro users never load ads.

Account deletion URL (required by Google): https://[WEBSITE_DOMAIN]/account (sign in, then "Delete account"),
and the email address from the privacy policy for users who cannot sign in.

## Other Google Play declarations

- Ads: Yes, the app contains ads (rewarded video, user initiated).
- Advertising ID: Yes, used for advertising (the AD_ID permission comes from the Google Mobile Ads SDK).
- Target audience: 18 and over. The service is not directed at children (privacy policy section 8).
- Content rating (IARC): Utility/Productivity. No violence, sexuality, gambling, drugs. Users do not interact with each other. Shares location with other users: No. Digital purchases: Yes. Unrestricted internet: answer "No" (links open single pages in the system browser view; there is no general browser).
- Financial features, health features, government app, news app: No.
- Data deletion: in-app and web, see above.

## Apple age rating

Answer "None" for all content questions. Unrestricted Web Access: No (links open single third-party pages in SFSafariViewController; the app is not a browser). Expected rating: 4+ under the current questionnaire. If App Review asks for web access, switch that answer to Yes and accept the higher rating.
