import { describe, expect, it } from "vitest";
import { SubscriptionStatus } from "../payment/plans";
import { candidateUserIds, mapRevenueCatEvent, shouldApply } from "./revenuecat";

const base = { id: "evt1", app_user_id: "user-1", store: "APP_STORE", product_id: "pro_monthly" };

describe("mapRevenueCatEvent", () => {
  it("purchases and renewals activate", () => {
    for (const type of ["INITIAL_PURCHASE", "RENEWAL", "UNCANCELLATION", "PRODUCT_CHANGE"]) {
      expect(mapRevenueCatEvent({ ...base, type })).toMatchObject({
        kind: "update",
        status: SubscriptionStatus.Active,
        source: "app_store",
        plan: "pro_monthly",
        downgrade: false,
      });
    }
  });
  it("cancellation keeps access until the period ends", () => {
    expect(mapRevenueCatEvent({ ...base, type: "CANCELLATION" })).toMatchObject({
      status: SubscriptionStatus.CancelAtPeriodEnd,
      downgrade: true,
    });
  });
  it("expiration and billing issues", () => {
    expect(mapRevenueCatEvent({ ...base, type: "EXPIRATION" })).toMatchObject({ status: SubscriptionStatus.Deleted });
    expect(mapRevenueCatEvent({ ...base, type: "BILLING_ISSUE" })).toMatchObject({ status: SubscriptionStatus.PastDue });
  });
  it("play store source", () => {
    expect(mapRevenueCatEvent({ ...base, type: "RENEWAL", store: "PLAY_STORE" })).toMatchObject({ source: "play_store" });
  });
  it("ignores tests, other stores and unknown types", () => {
    expect(mapRevenueCatEvent({ ...base, type: "TEST" }).kind).toBe("ignore");
    expect(mapRevenueCatEvent({ ...base, type: "RENEWAL", store: "STRIPE" }).kind).toBe("ignore");
    expect(mapRevenueCatEvent({ ...base, type: "TRANSFER" }).kind).toBe("ignore");
  });
});

describe("candidateUserIds", () => {
  it("drops anonymous ids and duplicates", () => {
    expect(
      candidateUserIds({
        id: "e",
        type: "RENEWAL",
        app_user_id: "$RCAnonymousID:abc",
        original_app_user_id: "user-1",
        aliases: ["user-1", "$RCAnonymousID:abc", "user-2"],
      }),
    ).toEqual(["user-1", "user-2"]);
  });
});

describe("shouldApply", () => {
  const up = mapRevenueCatEvent({ ...base, type: "RENEWAL" });
  const down = mapRevenueCatEvent({ ...base, type: "EXPIRATION" });
  it("activation always applies", () => {
    expect(shouldApply(up, "paddle")).toBe(true);
    expect(shouldApply(up, null)).toBe(true);
  });
  it("store downgrade never ends a website subscription", () => {
    expect(shouldApply(down, "paddle")).toBe(false);
    expect(shouldApply(down, "app_store")).toBe(true);
    expect(shouldApply(down, null)).toBe(true);
    expect(shouldApply(down, "play_store")).toBe(false);
  });
});
