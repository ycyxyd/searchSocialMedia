import * as z from "zod";

export const mobileEnvSchema = z.object({
  // Secret set as the Authorization header value of the RevenueCat webhook.
  // Without it the webhook endpoint answers 503 and app purchases do not
  // sync to the website account (they still work inside the app).
  REVENUECAT_WEBHOOK_AUTH: z.string().optional(),
});
