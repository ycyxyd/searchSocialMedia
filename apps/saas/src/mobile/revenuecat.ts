import { SubscriptionStatus } from "../payment/plans";

/** The fields of a RevenueCat webhook event this app uses. */
export interface RevenueCatEvent {
  id: string;
  type: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  product_id?: string;
  store?: string;
}

export type SubscriptionUpdate =
  | { kind: "ignore"; reason: string }
  | { kind: "update"; status: SubscriptionStatus; source: "app_store" | "play_store"; plan?: string; downgrade: boolean };

const ACTIVE = new Set([
  "INITIAL_PURCHASE",
  "RENEWAL",
  "UNCANCELLATION",
  "PRODUCT_CHANGE",
  "SUBSCRIPTION_EXTENDED",
  "TEMPORARY_ENTITLEMENT_GRANT",
]);

export function storeSource(store: string | undefined): "app_store" | "play_store" | null {
  if (store === "APP_STORE" || store === "MAC_APP_STORE") return "app_store";
  if (store === "PLAY_STORE") return "play_store";
  return null;
}

/** Maps a RevenueCat event to a change of the account's subscription. Pure, unit tested. */
export function mapRevenueCatEvent(event: RevenueCatEvent): SubscriptionUpdate {
  const source = storeSource(event.store);
  if (event.type === "TEST") return { kind: "ignore", reason: "test" };
  if (!source) return { kind: "ignore", reason: `store:${event.store ?? "unknown"}` };
  if (ACTIVE.has(event.type)) {
    return { kind: "update", status: SubscriptionStatus.Active, source, plan: event.product_id, downgrade: false };
  }
  switch (event.type) {
    case "CANCELLATION":
      return { kind: "update", status: SubscriptionStatus.CancelAtPeriodEnd, source, downgrade: true };
    case "BILLING_ISSUE":
      return { kind: "update", status: SubscriptionStatus.PastDue, source, downgrade: true };
    case "EXPIRATION":
      return { kind: "update", status: SubscriptionStatus.Deleted, source, downgrade: true };
    default:
      return { kind: "ignore", reason: `type:${event.type}` };
  }
}

/** RevenueCat ids of anonymous app users start with $RCAnonymousID; only real account ids map to users. */
export function candidateUserIds(event: RevenueCatEvent): string[] {
  const ids = [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? [])];
  return [...new Set(ids.filter((id): id is string => !!id && !id.startsWith("$RCAnonymousID")))];
}

/**
 * A downgrade from the app store must not end a subscription the user pays on
 * the website. Only apply it when the current subscription came from a store.
 */
export function shouldApply(update: SubscriptionUpdate, currentSource: string | null | undefined): boolean {
  if (update.kind !== "update") return false;
  if (!update.downgrade) return true;
  return currentSource === update.source || !currentSource;
}
