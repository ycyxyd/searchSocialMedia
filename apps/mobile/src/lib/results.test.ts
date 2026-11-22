import { describe, expect, it } from "vitest";
import type { SiteResult } from "@gns/core";
import { countByStatus, shareText, sortResults, toCsv } from "./results";

const r = (name: string, status: SiteResult["status"]): SiteResult => ({
  siteId: name.toLowerCase(),
  name,
  url: `https://${name.toLowerCase()}.example/u`,
  category: "social",
  status,
  reason: "",
});

describe("results helpers", () => {
  const list = [r("Zeta", "taken"), r("Beta", "uncertain"), r("Alpha", "available"), r("Gamma", "available")];

  it("sorts available first, then by name", () => {
    expect(sortResults(list).map((x) => x.name)).toEqual(["Alpha", "Gamma", "Zeta", "Beta"]);
  });

  it("counts by status", () => {
    expect(countByStatus(list)).toEqual({ available: 2, taken: 1, uncertain: 1, invalid: 0 });
  });

  it("writes CSV and neutralises formulas", () => {
    const csv = toCsv("=cmd", [r("Alpha", "available")]);
    expect(csv.split("\n")[0]).toBe("name,site,category,status,url");
    expect(csv.split("\n")[1]!.startsWith("'=cmd,Alpha,social,available,")).toBe(true);
  });

  it("lists available sites in share text", () => {
    expect(shareText("bob", list, "Available")).toBe("bob\nAvailable: Alpha, Gamma");
  });
});
