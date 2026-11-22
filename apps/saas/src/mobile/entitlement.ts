import type { User } from "wasp/entities";
import { SubscriptionStatus } from "../payment/plans";

/** A user is Pro while a subscription from any source (website or app store) is active. */
export function isUserPro(user: Pick<User, "subscriptionStatus"> | null | undefined): boolean {
  return (
    !!user &&
    (user.subscriptionStatus === SubscriptionStatus.Active ||
      user.subscriptionStatus === SubscriptionStatus.CancelAtPeriodEnd)
  );
}
