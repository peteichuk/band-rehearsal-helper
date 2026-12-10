---
name: app-i18n
description: Add, rename or remove user-facing strings of the React app, or add an app language. Use whenever a t('…') key changes in src/ or src/locales/*.json.
---

# App strings

`react-i18next` (`src/lib/i18n.ts`); the English string is the key, so there is
no `en.json`. Locales are lazy-loaded flat JSON; key separators are off, since
keys are whole sentences.

1. Change the key in **all 7** of `src/locales/{uk,pl,ja,es,pt,hi,bn}.json` in
   the same change, even when the text is identical to English. (Updating only
   `uk.json` once broke a feature in 6 locales.) All files keep the same keys in
   the same order as `uk.json`, so also the same line count (the owner checks it
   with `wc -l`).
2. A plural key carries the full family in every locale, contiguous: `_one`,
   `_few`, `_many`, `_other`, then the base key. Fill a form CLDR doesn't use
   with the nearest used one, usually `other`.
3. Reuse the terms already in that language file. Names stay as in the
   original: the product, services (Google, GitHub) and sheet column names.
4. `npm run check:locales`. It can't see a key missing from every file, so
   search `uk.json` for each new key.
5. If a renamed term also appears on the landing page or FAQ, update
   `scripts/static-i18n/locales/` too (skill `static-i18n`).
