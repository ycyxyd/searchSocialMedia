#!/usr/bin/env node
// Writes sitemap.xml, robots.txt and llms.txt for the website.
// Usage: SITE_URL=https://your-domain node scripts/build-seo.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const site = (process.env.SITE_URL || "https://globalnamesearch.example").replace(/\/+$/, "");
const rules = JSON.parse(readFileSync(join(root, "packages/core/rules/app-rules.json"), "utf8"));
const popular = rules.rules.filter((r) => r.popular);
const pub = join(root, "apps/saas/public");

const paths = ["/", "/check", "/pricing", "/privacy", "/datenschutz", "/terms", "/agb", "/imprint", ...popular.map((r) => `/check/${r.id}`)];
writeFileSync(
  join(pub, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    paths.map((p) => `  <url><loc>${site}${p}</loc></url>`).join("\n") +
    "\n</urlset>\n",
);
writeFileSync(
  join(pub, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: /account\nDisallow: /admin\nDisallow: /checkout\n\nSitemap: ${site}/sitemap.xml\n`,
);
writeFileSync(
  join(pub, "llms.txt"),
  `# globalNameSearch\n\n> Checks whether a username, brand or project name is still available on ${rules.count} websites (Instagram, TikTok, YouTube, GitHub and more), plus domains and trademark registers. Only availability is checked; profile content is never read or stored.\n\n## Pages\n\n- [Check a name](${site}/check): free check on popular platforms, full scan of all sites with an account\n- [Pricing](${site}/pricing): Pro plan with unlimited full scans\n` +
    popular.map((r) => `- [${r.name} username checker](${site}/check/${r.id})`).join("\n") +
    `\n\n## Policies\n\n- [Privacy policy](${site}/privacy)\n- [Terms](${site}/terms)\n`,
);
console.log(`wrote sitemap (${paths.length} urls), robots.txt and llms.txt for ${site}`);
