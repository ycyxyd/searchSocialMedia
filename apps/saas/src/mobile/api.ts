import { timingSafeEqual } from "node:crypto";
import { HttpError, env, type MiddlewareConfigFn } from "wasp/server";
import type { DeleteOwnAccount } from "wasp/server/operations";
import type { MobileDeleteAccount, MobileMe, RevenueCatWebhook } from "wasp/server/api";
import { isUserPro } from "./entitlement";
import { candidateUserIds, mapRevenueCatEvent, shouldApply, type RevenueCatEvent } from "./revenuecat";

export const apiCorsMiddleware: MiddlewareConfigFn = (config) => config;

/** GET /api/mobile/me: account and membership for the signed-in app user. */
export const mobileMe: MobileMe = async (_req, res, context) => {
  const user = context.user;
  if (!user) return res.status(401).json({ error: "not_signed_in" });
  return res.json({
    id: user.id,
    email: user.email,
    isPro: isUserPro(user),
    subscriptionStatus: user.subscriptionStatus,
    subscriptionPlan: user.subscriptionPlan,
    subscriptionSource: user.subscriptionSource,
  });
};

/**
 * POST /api/mobile/delete-account: Apple guideline 5.1.1(v) requires in-app
 * account deletion. Sessions and auth identities are removed by cascade.
 */
export const mobileDeleteAccount: MobileDeleteAccount = async (_req, res, context) => {
  const user = context.user;
  if (!user) return res.status(401).json({ error: "not_signed_in" });
  await context.entities.User.delete({ where: { id: user.id } });
  return res.json({ deleted: true });
};

/** Website action behind the "Delete account" button. */
export const deleteOwnAccount: DeleteOwnAccount<void, { deleted: true }> = async (_args, context) => {
  if (!context.user) throw new HttpError(401);
  await context.entities.User.delete({ where: { id: context.user.id } });
  return { deleted: true };
};

function authorized(header: string | undefined, secret: string): boolean {
  if (!header) return false;
  const a = Buffer.from(header);
  const candidates = [secret, `Bearer ${secret}`].map((s) => Buffer.from(s));
  return candidates.some((b) => b.length === a.length && timingSafeEqual(a, b));
}

/** POST /api/revenuecat-webhook: keeps app store subscriptions in sync with the account. */
export const revenueCatWebhook: RevenueCatWebhook = async (req, res, context) => {
  const secret = env.REVENUECAT_WEBHOOK_AUTH;
  if (!secret) return res.status(503).json({ error: "not_configured" });
  if (!authorized(req.headers.authorization, secret)) return res.status(401).json({ error: "unauthorized" });

  const event = req.body?.event as RevenueCatEvent | undefined;
  if (!event?.id || !event.type) return res.status(400).json({ error: "invalid_event" });

  const eventKey = `revenuecat:${event.id}`;
  const seen = await context.entities.ProcessedWebhookEvent.findUnique({
    where: { paymentProcessorEventId: eventKey },
  });
  if (seen) return res.json({ received: true, duplicate: true });

  const update = mapRevenueCatEvent(event);
  if (update.kind === "update") {
    const ids = candidateUserIds(event);
    const user = ids.length
      ? await context.entities.User.findFirst({ where: { id: { in: ids } } })
      : null;
    if (user && shouldApply(update, user.subscriptionSource)) {
      await context.entities.User.update({
        where: { id: user.id },
        data: {
          subscriptionStatus: update.status,
          subscriptionSource: update.source,
          ...(update.plan ? { subscriptionPlan: update.plan } : {}),
          ...(update.downgrade ? {} : { datePaid: new Date() }),
        },
      });
    }
  }

  await context.entities.ProcessedWebhookEvent.create({
    data: { paymentProcessorEventId: eventKey, eventType: `revenuecat.${event.type}` },
  });
  return res.json({ received: true });
};
