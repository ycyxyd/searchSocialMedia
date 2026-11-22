import * as z from "zod";

export const nameCheckEnvSchema = z.object({
  // Optional HTTP(S) proxy for outgoing checks, e.g. a residential proxy:
  // http://user:pass@host:port. Datacenter IPs are blocked by many big sites.
  NAMECHECK_PROXY_URL: z.string().optional(),
  // Comma separated SHA-256 hex digests of lowercase usernames whose owners
  // asked to be excluded (Art. 21 GDPR). Generate with scripts/opt-out-hash.mjs.
  NAMECHECK_OPT_OUT_SHA256: z.string().default(""),
  // Full scans per day for signed-in free accounts.
  NAMECHECK_FREE_FULL_SCANS_PER_DAY: z.coerce.number().int().min(0).default(3),
});
