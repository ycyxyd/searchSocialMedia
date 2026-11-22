import { type App } from "@wasp.sh/spec";

// Replace https://globalnamesearch.example with your domain before going live
// (also in src/landing-page/components/SchemaMarkup.tsx and public/robots.txt).
const SITE = "https://globalnamesearch.example";
const DESCRIPTION =
  "Check if a username, brand or project name is still available on Instagram, TikTok, YouTube, GitHub and 600+ sites, plus domains and trademarks.";

export const head: App["head"] = [
  "<link rel='icon' href='/favicon.ico' />",
  `<meta name='description' content='${DESCRIPTION}' />`,
  "<meta name='keywords' content='username checker, username availability, handle checker, social media username, brand name check, domain check' />",
  "<meta property='og:type' content='website' />",
  "<meta property='og:title' content='globalNameSearch: is your username still free?' />",
  "<meta property='og:site_name' content='globalNameSearch' />",
  `<meta property='og:url' content='${SITE}' />`,
  `<meta property='og:description' content='${DESCRIPTION}' />`,
  `<meta property='og:image' content='${SITE}/public-banner.webp' />`,
  "<meta name='twitter:card' content='summary_large_image' />",
  // Plausible (cookie-less) can be added here once you have a site id:
  // "<script defer data-domain='your-domain' src='https://plausible.io/js/script.js'></script>",
];
