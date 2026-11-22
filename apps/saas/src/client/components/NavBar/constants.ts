import { routes } from "wasp/client/router";
import type { NavigationItem } from "./NavBar";

export const marketingNavigationItems: NavigationItem[] = [
  { name: "Check a name", to: routes.NameCheckRoute.to },
  { name: "Features", to: "/#features" },
  { name: "Pricing", to: routes.PricingPageRoute.to },
] as const;

export const demoNavigationitems: NavigationItem[] = [
  { name: "Check a name", to: routes.NameCheckRoute.to },
  { name: "Pricing", to: routes.PricingPageRoute.to },
] as const;
