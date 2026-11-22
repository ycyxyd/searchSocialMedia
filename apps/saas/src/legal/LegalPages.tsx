import Markdown from "react-markdown";
import { Link as WaspRouterLink, routes } from "wasp/client/router";
// Generated from docs/legal by scripts/sync-legal.mjs.
import agb from "./content/agb.de.md?raw";
import datenschutz from "./content/datenschutz.de.md?raw";
import imprint from "./content/imprint.md?raw";
import privacy from "./content/privacy.en.md?raw";
import terms from "./content/terms.en.md?raw";

function LegalDocument({
  text,
  alternate,
}: {
  text: string;
  alternate?: { label: string; to: string };
}) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 lg:py-24">
      {alternate && (
        <p className="text-muted-foreground mb-6 text-sm">
          <WaspRouterLink to={alternate.to as never} className="underline">
            {alternate.label}
          </WaspRouterLink>
        </p>
      )}
      <article className="prose prose-neutral dark:prose-invert max-w-none">
        <Markdown>{text}</Markdown>
      </article>
    </div>
  );
}

export function PrivacyPage() {
  return <LegalDocument text={privacy} alternate={{ label: "Deutsche Fassung", to: routes.DatenschutzRoute.to }} />;
}

export function DatenschutzPage() {
  return <LegalDocument text={datenschutz} alternate={{ label: "English version", to: routes.PrivacyRoute.to }} />;
}

export function TermsPage() {
  return <LegalDocument text={terms} alternate={{ label: "Deutsche Fassung", to: routes.AgbRoute.to }} />;
}

export function AgbPage() {
  return <LegalDocument text={agb} alternate={{ label: "English version", to: routes.TermsRoute.to }} />;
}

export function ImprintPage() {
  return <LegalDocument text={imprint} />;
}
