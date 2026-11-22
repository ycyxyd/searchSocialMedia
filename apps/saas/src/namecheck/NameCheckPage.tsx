import { useEffect } from "react";
import { Link as WaspRouterLink, routes } from "wasp/client/router";
import { popularPlatforms, totalSiteCount } from "../gns-core/platforms";
import { NameChecker } from "./NameChecker";

export function NameCheckPage() {
  useEffect(() => {
    document.title = "Username checker: is your name free on YouTube, GitHub, Twitch and 400+ sites?";
  }, []);
  const initial = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search).get("name") ?? "";

  return (
    <div className="px-6 py-16 lg:py-24">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Is your name still free?</h1>
        <p className="text-muted-foreground mt-4 text-lg">
          Check a username, brand or project name on popular platforms for free, and on all {totalSiteCount} sites
          with an account.
        </p>
      </div>
      <NameChecker initialName={initial} />
      <div className="mx-auto mt-16 max-w-3xl">
        <h2 className="mb-3 text-lg font-semibold">Username checkers by platform</h2>
        <div className="flex flex-wrap gap-2 text-sm">
          {popularPlatforms.map((p) => (
            <WaspRouterLink
              key={p.id}
              to={routes.PlatformCheckRoute.to}
              params={{ platform: p.id }}
              className="hover:bg-accent rounded-full border px-3 py-1"
            >
              {p.name}
            </WaspRouterLink>
          ))}
        </div>
      </div>
    </div>
  );
}
