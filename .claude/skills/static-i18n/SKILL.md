---
name: static-i18n
description: Keep the localized landing and FAQ pages in sync. Use after editing public/landing.html or public/faq.html, when changing a translation of those pages, or when adding a language or a localized static page.
---

# Localized static pages

The English `public/<page>.html` is the source. The generator in
`scripts/static-i18n/` (Node, no dependencies) writes `public/<page>.<lang>.html`
and `sitemap.xml`. The repo commits these files. Never edit them.

The generator also writes the language switcher (`switcher.mjs`), hreflang,
`og:locale` and canonical/`og:url`, also in the English pages. Leave those parts
to the generator. `privacy.html` and `terms.html` exist in English only.

`config.json` holds pages, languages, sitemap entries and `untranslated`. Each
`locales/<lang>.json` has the sections `common`, `landing` and `faq`. A section
maps an English fragment (text or markup; line wrapping does not matter) to its
translation. The keys stay the same and in the same order as in `uk.json`.

## English page changed

1. Run `git diff public/landing.html public/faq.html` to find the changed
   fragments.
2. In every `scripts/static-i18n/locales/*.json`, rename the key to the new
   English fragment (or add it, at the same position in all files) and
   translate it. Remove the keys of deleted text.
3. Run `npm run generate:static-i18n`. Then run `npm run check:static-i18n`
   until it reports no problem. The check reports fragments that no longer
   match, English text left untranslated, structure differences and stale
   output.

## Right-to-left languages

`config.json` → `languages.<code>.dir: "rtl"` makes the generator write
`dir="rtl"`. In the English pages and in `switcher.mjs`, use logical CSS
properties (`margin-inline-start`, `inset-inline-end`, `text-align: start`).
Mark content that stays left to right (the demo song) with `dir="ltr"`.

## Translation rules

- Write feature, button and Settings names exactly as in
  `src/locales/<lang>.json`.
- Portuguese is Brazilian. Keep the header button (`>Launch App</a>`) to about
  one word, so the header fits 375px.
- Leave the product name, service names, sheet column names and the demo song as
  in the original. Mark links to English-only pages with "(in English)" in the target
  language.
- Put each text that is legitimately identical to English in `config.json` →
  `untranslated`.

## New language or page

- Language: add it to `config.json` → `languages`. Then run
  `node scripts/static-i18n/index.mjs add-lang <code>`. Add its link by hand to
  the language list inside `#root` in `index.html`. The generator does not touch
  that file.
- Page: add it to `config.json` → `pages` (remove it from `sitemap.after`). Add
  a section with its name to every locale file. The page needs the same
  canonical link, `<style>` and header brand markup as `faq.html`.

## Visual check

Take headless Chrome screenshots at desktop 1280px and at phone widths. For the
phone widths, use a local page with an `<iframe>` of 390px and 375px
(`--window-size` cannot go below about 500px). Check the header, the open
language menu and the line breaks in ja/hi/bn.
