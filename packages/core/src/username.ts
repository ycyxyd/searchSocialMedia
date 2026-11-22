/** Characters most platforms accept. Stricter per-site formats come from each rule's regex. */
const USERNAME = /^[A-Za-z0-9_](?:[A-Za-z0-9._-]{0,38}[A-Za-z0-9_])?$/;

export const MAX_USERNAME_LENGTH = 40;

export function normalizeUsername(input: string): string {
  return input.trim().replace(/^@+/, "");
}

export function isValidUsername(input: string): boolean {
  return USERNAME.test(input) && !input.includes("..");
}

/** Does the name fit this site's own format? Unknown or broken patterns pass. */
export function matchesSiteFormat(username: string, regex?: string): boolean {
  if (!regex) return true;
  try {
    return new RegExp(regex).test(username);
  } catch {
    return true;
  }
}

/** A random name nobody has registered, used to catch sites that answer the same for every name. */
export function decoyUsername(random: () => number = Math.random): string {
  let s = "zq";
  for (let i = 0; i < 14; i++) s += Math.floor(random() * 16).toString(16);
  return s;
}
