import { page, route, type Spec } from "@wasp.sh/spec";

import {
  AgbPage,
  DatenschutzPage,
  ImprintPage,
  PrivacyPage,
  TermsPage,
} from "./LegalPages" with { type: "ref" };

export const legalSpec: Spec = [
  route("PrivacyRoute", "/privacy", page(PrivacyPage), { prerender: true }),
  route("DatenschutzRoute", "/datenschutz", page(DatenschutzPage), { prerender: true }),
  route("TermsRoute", "/terms", page(TermsPage), { prerender: true }),
  route("AgbRoute", "/agb", page(AgbPage), { prerender: true }),
  route("ImprintRoute", "/imprint", page(ImprintPage), { prerender: true }),
];
