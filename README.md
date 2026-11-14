# searchSocialMedia

Username availability checker (working name: globalNameSearch). Checks whether
a name is taken on social networks and other sites. Only the status per site is
returned, never profile content.

| Folder | Content | Status |
| --- | --- | --- |
| `detector/` | Site rules (from Maigret, MIT) and the Python detector | Prototype |
| `web/` | Next.js website | Planned |

Start with [`detector/README.md`](detector/README.md).

## Scope

In scope: is a username taken or free, per site. Out of scope: profile
details, linking accounts to a person, lookups by email or phone, and sites in
sensitive categories (dating, adult, religion, health and others, see
`detector/rules/policy.json`).
