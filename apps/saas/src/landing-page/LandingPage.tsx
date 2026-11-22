import { NameChecker } from "../namecheck/NameChecker";
import { FAQ } from "./components/FAQ";
import { FeaturesGrid } from "./components/FeaturesGrid";
import { Footer } from "./components/Footer";
import { SchemaMarkup } from "./components/SchemaMarkup";
import { faqs, features, footerNavigation } from "./contentSections";

export function LandingPage() {
  return (
    <div className="bg-background text-foreground">
      <SchemaMarkup />
      <main className="isolate">
        <section className="px-6 pb-16 pt-14 sm:pt-24">
          <div className="mx-auto mb-10 max-w-3xl text-center">
            <h1 className="text-foreground text-4xl font-bold tracking-tight sm:text-6xl">
              Is your name still free?
            </h1>
            <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-lg leading-8">
              Check a username, brand or project name on Instagram, TikTok, YouTube, GitHub and 600+ other sites,
              plus domains and trademarks. Only availability is checked; profile content is never read or stored.
            </p>
          </div>
          <NameChecker />
        </section>
        <FeaturesGrid features={features} />
        <FAQ faqs={faqs} />
      </main>
      <Footer footerNavigation={footerNavigation} />
    </div>
  );
}
