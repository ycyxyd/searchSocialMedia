// JSON-LD structured data for SEO. Helps search engines and LLMs understand
// your app so it can appear in rich results and AI answers. Customize the
// placeholders below to match your product. See https://schema.org for types.
const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": "https://globalnamesearch.example/#software",
      name: "globalNameSearch",
      description: "Check if a username, brand or project name is still available on 400+ sites, domains and trademark registers.",
      url: "https://globalnamesearch.example",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Cross-platform",
      image: "https://globalnamesearch.example/public-banner.webp",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://globalnamesearch.example/#website",
      url: "https://globalnamesearch.example",
      name: "globalNameSearch",
      description: "Check if a username, brand or project name is still available on 400+ sites, domains and trademark registers.",
    },
  ],
};

export function SchemaMarkup() {
  return <script type="application/ld+json">{JSON.stringify(schema)}</script>;
}
