import type { GridFeature } from "./components/FeaturesGrid";

// Site URL used in metadata. Set REACT_APP_PUBLIC_SITE_URL when you know the domain.
export const features: GridFeature[] = [
  {
    name: "400+ sites in one check",
    description: "Social networks, video, music, developer and creator platforms, checked at once.",
    emoji: "🔎",
    href: "/check",
    size: "large",
  },
  {
    name: "Domains and trademarks",
    description: "See if .com, .de, .io and more are free, with links to the official trademark registers.",
    emoji: "🌐",
    href: "/check",
    size: "medium",
  },
  {
    name: "Name ideas",
    description: "Name taken? Get variations to try right away.",
    emoji: "💡",
    href: "/check",
    size: "small",
  },
  {
    name: "Privacy first",
    description: "Only availability is checked. Profile content is never read, shown or stored.",
    emoji: "🔒",
    href: "/privacy",
    size: "medium",
  },
  {
    name: "Web, iPhone and Android",
    description: "One account and one membership on every device.",
    emoji: "📱",
    href: "/pricing",
    size: "small",
  },
  {
    name: "Owner opt-out",
    description: "Own a username and do not want it checked? We exclude it on request.",
    emoji: "✋",
    href: "/privacy#3-name-checks",
    size: "small",
  },
];

export const faqs = [
  {
    id: 1,
    question: "How does the check work?",
    answer:
      "For each site we request the public profile address for your name without logging in. If the page exists, the name is taken. If the site reports that no such account exists, the name is available. Sites that block the request are shown as unclear.",
  },
  {
    id: 2,
    question: "Is a name shown as available guaranteed to be free?",
    answer:
      "No. Names can be reserved, banned or recently deleted, and sites change. Treat the result as a strong hint and register the name on the site to be sure.",
  },
  {
    id: 3,
    question: "What is free and what is Pro?",
    answer:
      "Checking popular platforms, domains and trademarks is free. With a free account you get a few full scans of all sites per day. Pro has unlimited full scans, no ads in the app, an unlimited watchlist and CSV export.",
  },
  {
    id: 4,
    question: "Do you store the names I check?",
    answer:
      "No. Names are sent to the checked sites to look up the profile address and are not stored or logged by us.",
  },
  {
    id: 5,
    question: "Can I use it to find out about a person?",
    answer:
      "No. The service is for checking names you want to use yourself. Tracking, monitoring or researching people is not allowed by our terms, and we never show profile content.",
  },
  {
    id: 6,
    question: "My username should not be checked. What can I do?",
    answer:
      "Send us the name and a link that shows it is yours. We add it to our exclusion list, and checks for it are refused.",
    href: "/privacy",
  },
];

export const footerNavigation = {
  app: [
    { name: "Check a name", href: "/check" },
    { name: "Pricing", href: "/pricing" },
  ],
  company: [
    { name: "Privacy", href: "/privacy" },
    { name: "Datenschutz", href: "/datenschutz" },
    { name: "Terms", href: "/terms" },
    { name: "AGB", href: "/agb" },
    { name: "Imprint", href: "/imprint" },
  ],
};
