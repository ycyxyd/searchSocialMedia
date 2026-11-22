import * as z from "zod";

export const paymentPlansSchema = z.object({
  PAYMENTS_PRO_MONTHLY_PLAN_ID: z.string({
    error: "PAYMENTS_PRO_MONTHLY_PLAN_ID is required",
  }),
  PAYMENTS_PRO_YEARLY_PLAN_ID: z.string({
    error: "PAYMENTS_PRO_YEARLY_PLAN_ID is required",
  }),
});
