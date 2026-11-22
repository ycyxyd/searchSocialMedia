import { api, page, route, type Spec } from "@wasp.sh/spec";

import { nameCheckBatch, nameCheckDomains, nameCheckStart } from "./api" with { type: "ref" };
import { NameCheckPage } from "./NameCheckPage" with { type: "ref" };
import { PlatformCheckPage } from "./PlatformCheckPage" with { type: "ref" };

export const nameCheckSpec: Spec = [
  route("NameCheckRoute", "/check", page(NameCheckPage)),
  route("PlatformCheckRoute", "/check/:platform", page(PlatformCheckPage)),
  api("POST", "/api/check/start", nameCheckStart, { entities: ["User"] }),
  api("POST", "/api/check/batch", nameCheckBatch, { entities: ["User"] }),
  api("POST", "/api/check/domains", nameCheckDomains, { entities: ["User"] }),
];
