import { useEffect } from "react";
import { useParams } from "react-router";
import { Link as WaspRouterLink, routes } from "wasp/client/router";
import { popularPlatforms, totalSiteCount } from "../gns-core/platforms";
import { NameChecker } from "./NameChecker";

/** SEO landing page per platform, e.g. /check/instagram. */
export function PlatformCheckPage() {
  const { platform } = useParams<{ platform: string }>();
  const p = popularPlatforms.find((x) => x.id === platform);

  useEffect(() => {
    if (p) document.title = `${p.name} username checker: is your ${p.name} name available?`;
  }, [p]);

  if (!p) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="text-2xl font-semibold">Platform not found</h1>
        <WaspRouterLink to={routes.NameCheckRoute.to} className="mt-4 inline-block underline">
          Check a name on all platforms
        </WaspRouterLink>
      </div>
    );
  }

  return (
    <div className="px-6 py-16 lg:py-24">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{p.name} username checker</h1>
        <p className="text-muted-foreground mt-4 text-lg">
          See if a name is still available on {p.name}, and on other popular platforms at the same time.
          With a free account you can check all {totalSiteCount} sites.
        </p>
      </div>
      <NameChecker highlightId={p.id} />
      <div className="text-muted-foreground mx-auto mt-16 max-w-3xl space-y-3 text-sm">
        <h2 className="text-foreground text-lg font-semibold">How the {p.name} check works</h2>
        <p>
          We request the public profile address for the name on {p.name} without logging in. If the page exists, the
          name is taken. If {p.name} reports that no such account exists, the name is available. If {p.name} blocks the
          request, the result is shown as unclear.
        </p>
        <p>
          A name that looks free can still be reserved, banned or recently deleted. Try to register it on {p.name} to
          be sure.
        </p>
      </div>
    </div>
  );
}
