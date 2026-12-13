---
name: seo
description: SEO rules and target search phrases for the public pages. Use when adding a user-visible feature or a page, editing text or <head> in index.html or public/*.html, or when asked about search visibility, keywords or the sitemap.
---

# SEO

The pages are at `https://peteichuk.github.io/band-rehearsal-helper/`. The
generator writes `public/landing.<lang>.html`, `public/faq.<lang>.html` and
`sitemap.xml`. Follow the `static-i18n` skill for them.

## Target phrases

[`keywords.md`](keywords.md) lists, for all 10 languages, the phrases that
people search to find each page. Read it before you write or translate page text. Put the
raw Search Console or Bing report and any comparison with other products in
`notes/`.

## Rules

- Put each phrase in a sentence that a musician would read, in visible text.
  Title, description and H1 alone do not carry a phrase.
- Describe only what the app does today.
- A new feature that people would search for gets its phrase in `keywords.md`
  (every language) and in `landing.html` or `faq.html`.
- `index.html` has `<meta name="keywords">`. The owner wants it kept. Add new
  English phrases from `keywords.md` to it, except the phrases that
  `keywords.md` marks as "listed here only". Other pages do not carry the tag.
- To optimize existing text, add key phrases to it. Keep its wording and
  meaning, in every language. (A FAQ title that covers every topic does not
  name only one.)
- Each page has its own title and description, one H1 and a canonical link to
  itself.
- `index.html` keeps static text inside `#root` for crawlers that run no
  JavaScript. The text ends with links to every `landing.<lang>.html`. The H1 of
  the app is in `SongListPage.tsx`. Keep the two in step.
- The JSON-LD `description` and the Open Graph tags repeat the title and
  description of the page.
- Add a new page to the sitemap through `scripts/static-i18n/config.json`:
  `pages` for a translated page, `sitemap.after` for any other page.
- Translate with the phrases of that language from `keywords.md`. Do not
  translate the English phrases literally.

## Done when

`npm run check:seo` and `npm run check:static-i18n` pass. After a deploy that
changed titles, text or pages, remind the owner to request indexing in Search
Console and Bing Webmaster Tools.
