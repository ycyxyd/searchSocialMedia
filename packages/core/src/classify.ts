import type { HttpObservation, Rule, Status } from "./types";

/** HTTP codes that mean the site blocked or limited us, not that the name is free. */
export const BLOCK_STATUSES = new Set([401, 403, 407, 429, 999]);

export interface Verdict {
  status: Status;
  reason: string;
}

const v = (status: Status, reason = ""): Verdict => ({ status, reason });

/**
 * Pure decision logic. Mirrors detector/src/gns/detector.py `classify`
 * (shared cases live in test/vectors.json). For redirect rules the client
 * follows redirects, so a redirect away from the profile URL means "available".
 */
export function classify(rule: Rule, obs: HttpObservation): Verdict {
  const { status, body, redirected } = obs;

  for (const [needle, why] of Object.entries(rule.errors ?? {})) {
    if (needle && body.includes(needle)) return v("uncertain", `site_error:${why}`);
  }

  if (BLOCK_STATUSES.has(status) && !(status === 403 && rule.ignore403)) {
    return v("uncertain", `blocked_http_${status}`);
  }
  if (status >= 500) return v("uncertain", `server_http_${status}`);

  switch (rule.check) {
    case "status":
      if (status >= 200 && status < 300) return v("taken");
      if (status === 404 || status === 410) return v("available");
      return v("uncertain", `unexpected_http_${status}`);

    case "redirect":
      if (redirected || (status >= 300 && status < 400)) return v("available");
      if (status >= 200 && status < 300) return v("taken");
      if (status === 404 || status === 410) return v("available");
      return v("uncertain", `unexpected_http_${status}`);

    case "message": {
      const absence = rule.absence ?? [];
      const presence = rule.presence ?? [];
      if (absence.some((s) => body.includes(s))) return v("available");
      if (presence.length > 0) {
        if (presence.some((s) => body.includes(s))) return v("taken");
      } else if (absence.length > 0 && status >= 200 && status < 300) {
        // Only absence markers are defined and none matched.
        return v("taken");
      }
      if (status === 404 || status === 410) return v("available");
      return v("uncertain", "no_marker_matched");
    }

    default:
      return v("uncertain", "unknown_check");
  }
}
