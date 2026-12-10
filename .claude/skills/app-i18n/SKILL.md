---
name: app-i18n
description: Add, rename or remove user-facing strings of the React app, or add an app language. Use whenever a t('…') key changes in src/ or src/locales/*.json.
---

# App strings

Rules: ARCHITECTURE.md → i18n. The English string is the key; there is no en.json.

1. Change the key in all of `src/locales/{uk,pl,ja,es,pt,hi,bn}.json`, same
   position in each. Plurals need `_one`, `_few`, `_many`, `_other` and the base
   key everywhere.
2. Reuse the terms already in that language file. Names stay as in the
   original: the product, services (Google, GitHub) and sheet column names.
3. `npm run check:locales`. It can't see a key missing from every file, so
   search `uk.json` for each new key.
4. If a renamed term also appears on the landing page or FAQ, update
   `scripts/static-i18n/locales/` too (skill `static-i18n`).
