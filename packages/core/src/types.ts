export type CheckType = "status" | "message" | "redirect";

export type Category =
  | "social"
  | "video"
  | "music"
  | "dev"
  | "creative"
  | "gaming"
  | "business"
  | "writing"
  | "other";

export interface Rule {
  id: string;
  name: string;
  /** Profile URL with a {username} placeholder. */
  url: string;
  main?: string;
  check: CheckType;
  tier: number;
  category: Category;
  popular?: boolean;
  /** Alternative URL used for the request instead of `url`. */
  probe?: string;
  presence?: string[];
  absence?: string[];
  /** Text found on error or captcha pages, mapped to a reason. */
  errors?: Record<string, string>;
  headers?: Record<string, string>;
  regex?: string;
  ignore403?: boolean;
  head?: boolean;
}

export interface RuleSet {
  version: string;
  count: number;
  popular: number;
  source: { project: string; file: string; sha256: string };
  rules: Rule[];
  /** SHA-256 (hex) of lowercased usernames whose owners objected to checks (Art. 21 GDPR). */
  optOut?: string[];
}

export type Status = "taken" | "available" | "uncertain" | "invalid";

export interface SiteResult {
  siteId: string;
  name: string;
  /** Public profile URL for this username on the site. */
  url: string;
  /** Site home page, used to sign up when the name is free. */
  main?: string;
  category: Category;
  status: Status;
  reason: string;
}

export interface HttpObservation {
  status: number;
  body: string;
  /** True when the client followed a redirect to another URL. */
  redirected: boolean;
}
