---
name: static-i18n
description: Keep the localized landing and FAQ pages in sync. Use after editing public/landing.html or public/faq.html, when changing a translation of those pages, or when adding a language or a localized static page.
---

# Localized static pages

Background: ARCHITECTURE.md → Static pages. English `public/<page>.html` is the
source; `public/<page>.<lang>.html` and `sitemap.xml` are generated — never
edit them.

## English page changed

1. `git diff public/landing.html public/faq.html` — find changed fragments.
2. In every `scripts/static-i18n/locales/*.json` rename the key to the new
   English fragment (or add it, same position in all files) and translate.
   Remove keys for deleted text.
3. `npm run generate:static-i18n`, then `npm run check:static-i18n` until clean.

## Translation rules

- Feature, button and Settings names exactly as in `src/locales/<lang>.json`.
- Portuguese is Brazilian. Keep the header button (`>Launch App</a>`) to about
  one word, so the header fits 375px.
- Don't translate the product name, service names, sheet column names or the
  demo song. Mark links to English-only pages with "(in English)" in the target
  language.
- Anything legitimately identical to English goes to `config.json` →
  `untranslated`.

## New language or page

- Language: `config.json` → `languages`, then
  `node scripts/static-i18n/index.mjs add-lang <code>`. Add its link to the
  language list inside `#root` in `index.html` by hand: the generator doesn't
  touch that file.
- Page: `config.json` → `pages` (remove it from `sitemap.after`), add a section
  with its name to every locale file. The page needs the same canonical link,
  `<style>` and header brand markup as `faq.html`.

## Visual check

Headless Chrome screenshots: desktop 1280px, and phone widths via a local page
with `<iframe>` of 390 and 375px (`--window-size` can't go below ~500px). Look
at the header, the open language menu and line breaks in ja/hi/bn.
