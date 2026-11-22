import { action, api, apiNamespace, type Spec } from "@wasp.sh/spec";

import {
  apiCorsMiddleware,
  deleteOwnAccount,
  mobileDeleteAccount,
  mobileMe,
  revenueCatWebhook,
} from "./api" with { type: "ref" };

export const mobileSpec: Spec = [
  // Applies the default middleware (CORS) to OPTIONS preflights under /api too.
  apiNamespace("/api", { middlewareConfigFn: apiCorsMiddleware }),
  // Used by the iOS and Android app with `Authorization: Bearer <sessionId>`.
  api("GET", "/api/mobile/me", mobileMe, { entities: ["User"] }),
  api("POST", "/api/mobile/delete-account", mobileDeleteAccount, { entities: ["User"] }),
  // RevenueCat server-to-server events for in-app subscriptions.
  api("POST", "/api/revenuecat-webhook", revenueCatWebhook, {
    entities: ["User", "ProcessedWebhookEvent"],
    auth: false,
  }),
  // Website: delete account from the account page.
  action(deleteOwnAccount, { entities: ["User"] }),
];
