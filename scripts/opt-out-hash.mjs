#!/usr/bin/env node
// Hash a username for the opt-out list (Art. 21 GDPR objection).
//   node scripts/opt-out-hash.mjs <username>         print the hash
//   node scripts/opt-out-hash.mjs <username> --add   also append it to detector/rules/opt-out.sha256.txt
// Only the hash is stored, never the name.
import { createHash } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [name, flag] = process.argv.slice(2);
if (!name) {
  console.error("usage: node scripts/opt-out-hash.mjs <username> [--add]");
  process.exit(2);
}
const normalized = name.trim().replace(/^@+/, "").toLowerCase();
const hash = createHash("sha256").update(normalized).digest("hex");
console.log(hash);
if (flag === "--add") {
  const file = join(dirname(fileURLToPath(import.meta.url)), "..", "detector/rules/opt-out.sha256.txt");
  const existing = readFileSync(file, "utf8");
  if (existing.split("\n").some((l) => l.trim() === hash)) {
    console.log("already listed");
  } else {
    appendFileSync(file, (existing.endsWith("\n") ? "" : "\n") + hash + "\n");
    console.log("added to", file);
  }
  console.log("Next: re-export app rules, run scripts/sync-core.mjs, and set NAMECHECK_OPT_OUT_SHA256 on the server for immediate effect.");
}
