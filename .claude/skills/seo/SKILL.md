---
name: seo
description: SEO rules and target search phrases for the public pages. Use when adding a user-visible feature or a page, editing text or <head> in index.html or public/*.html, or when asked about search visibility, keywords or the sitemap.
---

# SEO

Pages live at `https://peteichuk.github.io/band-rehearsal-helper/`.
`public/landing.<lang>.html`, `public/faq.<lang>.html` and `sitemap.xml` are
generated: follow the `static-i18n` skill.

## Target phrases

[`keywords.md`](keywords.md) lists, for all 8 languages, the phrases each page
should be found by. Read it before writing or translating page text. The raw
Search Console or Bing report and any comparison with other products go in
`notes/`.

## Rules

- Work phrases into sentences a musician would read, in visible text. Title,
  description and H1 alone don't carry a phrase.
- Describe only what the app does today.
- A new feature that people would search for gets its phrase in
  `keywords.md` (every language) and in `landing.html` or `faq.html`.
- `index.html` has `<meta name="keywords">`, which the owner wants kept: add new
  English phrases from `keywords.md` to it (except those noted there as listed
  only). Other pages don't carry the tag.
- Optimizing existing text means adding key phrases to it. Its wording and
  meaning stay (a FAQ title that covers every topic doesn't name just one), in
  every language alike.
- Each page: its own title and description, one H1, a canonical link to itself.
- `index.html` keeps static text inside `#root` for crawlers that run no
  JavaScript, ending with links to every `landing.<lang>.html`. The app's own
  H1 is in `SongListPage.tsx`; keep the two in step.
- The JSON-LD `description` and the Open Graph tags say the same as the page's
  title and description.
- A new page goes into the sitemap through `scripts/static-i18n/config.json`
  (`pages` for a translated one, `sitemap.after` otherwise).
- Translations use that language's phrases from `keywords.md`, not a literal
  translation of the English ones.

## Done when

`npm run check:seo` and `npm run check:static-i18n` pass. After a deploy that
changed titles, text or pages, remind the owner to request indexing in Search
Console and Bing Webmaster Tools.
