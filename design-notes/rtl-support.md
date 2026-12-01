# Right-to-left languages (Arabic, Hebrew)

> Maintainer notes with the research details: `.claude/notes/rtl-support.md`
> (private, not in the repo).

**Status:** planned, not started.

## Goal

Support RTL UI languages. This is more than adding `ar.json`/`he.json` — the
app has no RTL infrastructure yet.

## Plan

1. **Logical Tailwind classes** instead of physical ones (`ml-`/`mr-` →
   `ms-`/`me-`, `left-`/`right-` → `start-`/`end-`, `text-left` → `text-start`,
   etc.), so the layout mirrors itself under `dir="rtl"`. Not a blind
   find-and-replace: chord/tab alignment above lyrics must stay physical in
   every language.
2. **`document.documentElement.dir`** set next to `lang` in
   `src/hooks/useLocale.ts`.
3. **Direction-aware behavior** — swipe navigation between songs and the
   prev/next arrows flip under RTL.
4. **The languages themselves** — `src/lib/locale.ts` + translations, kept in
   sync with the other locales (`npm run check:locales`).
5. A visual pass over the whole UI in RTL mode.
