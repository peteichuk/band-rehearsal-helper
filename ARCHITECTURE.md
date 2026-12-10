# Architecture

A map of the codebase — what lives where and how it connects. Working rules
(setup, build, conventions, git) are in [`AGENTS.md`](AGENTS.md); planned
features are in [`design-notes/`](design-notes/). If this file disagrees with
the code, trust the code and update this file.

## Overview

React + TypeScript + Vite, a static SPA (`HashRouter`), no backend.

- **Shared data:** a public Google Sheet, read straight from the browser via
  the Google Visualization API (gviz), no API key.
- **Personal data:** everything else (favorites, pins, labels, setlists,
  notes, metronome presets, appearance) is per-device `localStorage`, never
  written to the sheet.
- **Deploy:** GitHub Pages serves `docs/` — committed build output, not CI.

## Routes (`src/App.tsx`)

| Path                   | Page                    | Purpose                                       |
| :--------------------- | :---------------------- | :-------------------------------------------- |
| `/`                    | `SongListPage.tsx`      | Song catalog, filters, search                 |
| `/song/:songName`      | `SongDetailPage.tsx`    | Lyrics + chords, transpose, metronome, notes  |
| `/setlists/:setlistId` | `SetlistDetailPage.tsx` | A single setlist                              |
| `/settings/:section?`  | `SettingsPage.tsx`      | Settings (sections in `components/settings/`) |

Settings: on phones a category list → section, from `md` up two columns. The
header passes `returnTo` in router state, so "back" returns to the page (and
its state) Settings was opened from.

`RootLayout` in `App.tsx` owns the header/bottom tab bar, the global modals
(`MetronomeModal`, `ShareModal`, `SongFormDialog`), pull-to-refresh, and
passes the current song (from the route) to `MetronomeModal`.

## Google Sheets layer

- `src/lib/sheets/gviz.ts` — fetches and parses the sheet into `Song[]`.
  Columns come from the header row, so a new sheet column appears in `Song`
  without code changes (`src/types/song.ts`; `_rowIndex` isn't a column, it's
  only used to target writes).
- `src/lib/sheets/songsCache.ts` — last good copy of up to 3 sheets in
  `localStorage`, used as `initialData` so a cold start doesn't wait for the
  network. A cache, not user data — not a Settings category.
- `src/lib/google/` — Sign-In (`gis.ts`), OAuth config (`config.ts`), token
  session (`authStorage.ts`), edit-access check (`drive.ts`), Admin Mode
  writes (`sheetsWrite.ts`), sheet ID from URL or raw ID (`sheetId.ts`).
- Hooks: `useSongsQuery`, `useSheetTitle`, `useEditAccess`, `useGoogleAuth`.

## Local state — the store pattern

Each category is one file in `src/lib/` with the same shape: module-level
state + `localStorage` + a listener set (pub-sub), read through
`useSyncExternalStore` in a matching hook in `src/hooks/`.

| Category                   | Store (`src/lib/`)     | Hook                                               | UI                                        |
| :------------------------- | :--------------------- | :------------------------------------------------- | :---------------------------------------- |
| Favorites                  | `localFavorites.ts`    | `useLocalFavorites`                                | —                                         |
| Pins (override)            | `localPins.ts`         | `useEffectivePins`                                 | —                                         |
| Labels                     | `localGroups.ts`       | `useLocalGroups`                                   | `GroupEditorDialog.tsx`                   |
| Setlists                   | `localSetlists.ts`     | `useLocalSetlists`                                 | `components/setlists/`                    |
| Key/capo per song          | `songKeyPrefs.ts`      | — (read directly)                                  | `CapoSelect.tsx`, `TransposeControls.tsx` |
| Line notes                 | `songLineNotes.ts`     | `useSongLineNotes`                                 | `InlineNote.tsx`                          |
| Metronome presets per song | `metronomePresets.ts`  | `useSyncedMetronomePreset`                         | metronome                                 |
| Display defaults           | `songDisplayConfig.ts` | `useSongDisplayConfig`, `useGlobalDisplayDefaults` | —                                         |
| Appearance                 | `appPreferences.ts`    | `useDarkMode`, `useLocale`                         | `SettingsAppearanceSection.tsx`           |

All of them are viewed/reset in Settings → My data
(`SettingsMyDataSection.tsx`, `CachedSongListModal.tsx`) and exported/imported
via `settingsBackupFormat.ts`, `songSettingsTransfer.ts` (per song) and
`setlistFileTransfer.ts` (per setlist).

**New category:** copy this shape rather than inventing a new one — store (with
a `reset*` function) + hook + wiring in `SettingsMyDataSection.tsx` and
`SettingsBackupSection.tsx`; a per-song list also gets a value in
`SongListCategory`. `metronomePresets.ts` is the reference, including how bulk
import merges (`deepMerge.ts`).

## Metronome (`src/components/metronome/`)

Our own Web Audio engine.

- `useMetronomeEngine.ts` — lookahead scheduler ("A Tale of Two Clocks"): a
  `setTimeout` tick schedules clicks on the `AudioContext` clock; `rAF` syncs
  the visual `currentBeat` to audio time. No CSS transition on the active
  beat, or it lags.
- `sounds.ts` — click sounds (`tick` default, `beep`, `woodblock`, `cowbell`,
  `clave`). `timeSignatures.ts` — meters, `beatUnitScale` (1 for /4, 2 for
  /8), accent patterns + `Custom`.
- `MetronomePanel.tsx` — the panel. Edits stay in React state until **Save**:
  `useSyncedMetronomePreset`'s `save()`/`reset()` are the only paths to
  `metronomePresets.ts`. Save/Reset show only when a song is open.
- `MetronomeModal.tsx` — global modal, `w-auto` (shrinks to content).
- `TempoControl.tsx` — SVG dial, clickable BPM number and ±1 buttons in one
  flex row (not absolute positioning — it conflicts with the button's active
  transform).
- Audio output device: `src/lib/audioOutputDevice.ts`,
  `useAudioOutputDevice`, `AudioOutputButton`/`AudioOutputDialog`
  (Chromium-only `setSinkId`).

## Chords (`src/lib/chords/`, `src/components/chords/`)

- `parseLine.ts` — finds chords in a line (needs spaces between chord symbols
  in the `Text` column). `transpose.ts` — transposition.
- `chordDiagrams.ts` — instruments, lazy per-instrument databases
  (`loadFretboardDb`), `parseChordSymbol`, `findFretboardPositions`,
  `getPianoChord`. Diagram settings live in `appPreferences.ts`, controls in
  `ChordDiagramControls.tsx`.
- UI: `ChordDiagram`, `FretboardDiagram` (`baseFret === 1` → thick nut, else
  fret number), `PianoDiagram`, `ChordPopover`, `ChordStrip`,
  `InstrumentIcons` (custom icons for instruments lucide lacks).
- **Sources.** Guitar and ukulele: `@tombatossals/chords-db`. Piano: computed
  by `@tonaljs/chord`. **Experimental, generated:** mandolin, banjo, bass
  (4/5 strings), Drop D and DADGAD guitar — keep that label in README and
  `faq.html` until the generator matches chords-db quality.
- **Generator:** `npm run generate:chords` (`scripts/generate-chord-dbs.mjs`
  → committed `src/lib/chords/*Chords.json`, not part of the build). Rules:
  4-fret window, ≤4 fingers, barre on the lowest fret, a minimum of sounding
  strings; 10 chord types (major, minor, 7, m7, maj7, dim, aug, sus2, sus4,
  6). Bass shows chord tones, not full chords.
- **Saved fingerings** (`chordPositions.ts`, key `instrument|chord`) store an
  **index** — reordering positions silently changes users' saved choices.
  Fine for experimental instruments; never reorder guitar/ukulele.

**Adding an instrument:**

1. Generator `INSTRUMENTS` config + `npm run generate:chords`.
2. `ChordInstrument`, `CHORD_INSTRUMENTS`, `sources` in `chordDiagrams.ts`.
3. `OPTIONS` in `ChordDiagramControls.tsx` (+ icon in `InstrumentIcons`).
4. Label in `ChordPositionsDialog.tsx`.
5. The literal `diagramSettings` list in `appPreferences.ts` — a literal on
   purpose: importing `CHORD_INSTRUMENTS` would pull `tonal` into the main
   bundle.
6. Label in all locales.
7. README + `faq.html`.

`main.name` in the generated JSON must equal the instrument key — it's how
ukulele and mandolin (both 4 strings) are told apart.

## UI conventions (`src/components/ui/`)

shadcn/radix-ui primitives — always use `Button`/`Select`/`Dialog` from here.
`button.tsx` documents its sizing formula at the top. `cursor: pointer` for
all buttons is one global rule in `src/index.css`.

**Dialogs.** Only the content scrolls; title, close button and action buttons
stay put. Never put `overflow-y-auto` on `DialogContent` itself (the close
button would scroll away):

```tsx
<DialogContent className="max-h-[80vh] flex flex-col overflow-hidden">
  <DialogTitle>…</DialogTitle>
  {/* min-h-0 is required, or the flex child won't shrink and won't scroll */}
  <div className="min-h-0 overflow-y-auto">…</div>
  <div className="flex justify-end gap-2">
    <Button variant="outline">Cancel</Button>
    <Button>Save</Button>
  </div>
</DialogContent>
```

Width: pass only the desktop size (`max-w-md`/`max-w-lg`/`max-w-[800px]`;
default `max-w-sm`) — the mobile margin comes from `DialogContent` itself.
No `sm:` prefixes or `calc()` widths. Exception: `w-auto` modals restore the
margin with `max-w-[min(660px,calc(100%-2rem))]`.

**Icon buttons outside `ui/button.tsx`** (print, zoom, toggles, "⋮" menus):
import `NEUTRAL_ICON_BUTTON_CLASS` / `ACTIVE_ICON_BUTTON_CLASS` from
`src/components/shared/iconButtonStyles.ts`; padding (`p-2.5`) at the call
site. White, not grey — grey means disabled in this app. No `hover:bg-muted`
(invisible in the light theme). Icon-only buttons need `aria-label`, not just
`title`.

**Metadata colors** (`src/components/shared/chipStyles.ts`) — one hue, one
meaning: blue key/chords, orange BPM, teal local labels, purple `GroupBy`,
amber favorites, filled neutral pins. Soft chips (`bg-*-100 text-*-800`).

**Confirmations:** `await confirmAction(msg, { confirmLabel })` from
`src/lib/confirm.ts`, never `window.confirm`.

## i18n (`src/locales/`, `src/lib/i18n.ts`)

`react-i18next`; the English string is the key (no `en.json`). Seven
lazy-loaded flat JSON locales: `uk`, `pl`, `ja`, `es`, `pt`, `hi`, `bn` (key
separators are off — keys are whole sentences).

Rules, checked by `npm run check:locales`:

- Every added/renamed/removed `t('…')` key changes **all 7 files** in the same
  change — even when the text is identical to English. (Updating only
  `uk.json` once broke a feature in 6 locales.)
- All files have the **same keys in the same order** (following `uk.json`),
  so they also have the same line count (the owner checks it with `wc -l`).
- Plural keys carry the full family in every locale, contiguous: `_one`,
  `_few`, `_many`, `_other`, then the base key — even where CLDR doesn't use a
  form (fill it with the nearest used form, usually `other`).

The check can't see a key missing from _every_ file — after adding `t('…')`
in code, add the key everywhere, `uk.json` included.

## Splash & logo

- `index.html` inlines the theme script (no white flash in dark mode) and the
  `#splash` animation — a band on stage, pure CSS/SVG, playing before JS
  loads. `src/lib/splash.ts` decides when it ends: at least 3 s (5 beats at
  100 BPM), then until `App.tsx` calls `markSplashReady()`, snapped to a
  beat, 12 s cap. The guitarist throws a pick into the header logo
  (`[data-splash-target]` in `Header.tsx`, hidden via `splash-active` on
  `<html>` meanwhile); with no logo or "reduce motion" it just fades. The
  scene's styles hang on `.splash-scene` because Settings → About reuses it
  (`getSplashSceneMarkup()`).
- **Logo:** a white pick with an eighth note cut out, on a `#2563eb` tile; one
  path with `fill-rule="evenodd"` (no masks). Copies: `public/images/`
  (`favicon.svg`, `favicon-white.svg`, `icon-512.png`,
  `icon-maskable-512.png`, `apple-touch-icon.png`),
  `src/assets/favicon-white.svg` (header), the splash, and the `.brand` SVG in
  `landing.html`/`faq.html`, and the link-preview image
  `public/images/og-image.jpg` (1200×630) — change them all together.

## Static pages (`public/*.html`)

`landing.html`, `faq.html`, `privacy.html`, `terms.html` — standalone pages
outside the React app, copied as-is into `docs/` by the build. `faq.html`
holds the detail that's too long for README (README keeps one line per
feature + a link). Edit them in `public/` only.

**Localized landing/FAQ** — `landing.<lang>.html` and `faq.<lang>.html` in 7
languages are generated from the English pages by `scripts/static-i18n/`
(Node, no dependencies) and committed. **Never edit them by hand.**
`privacy.html` and `terms.html` are English only.

- `config.json` — pages, languages, sitemap entries, and `untranslated`: text
  that is allowed to stay the same as in English (names, the demo song).
- `locales/<lang>.json` — `common` / `landing` / `faq` sections mapping an
  English fragment (text or markup; line wrapping doesn't matter) to its
  translation. Same keys in the same order as `uk.json`. Terms follow
  `src/locales/<lang>.json`.
- The generator also writes the language switcher (`switcher.mjs`), hreflang,
  `og:locale`, canonical/`og:url` — into the English pages too — and
  `sitemap.xml`. Don't edit those parts by hand either.

**After editing an English page:** update the changed or new fragments in every
`locales/*.json`, then `npm run generate:static-i18n` and
`npm run check:static-i18n`. The check reports fragments that no longer match,
English text left untranslated, structure differences and stale output.

**New language:** add it to `config.json` → `languages`, run
`node scripts/static-i18n/index.mjs add-lang <code>`, fill the file, generate,
check, and add a link to the language list inside `#root` in `index.html`.

**SEO** — `npm run check:seo` (`scripts/check-seo.mjs`) checks title and
description (present and unique per page), H1, canonical and the sitemap for
`index.html` and `public/*.html`; the rules and target phrases are in the `seo` skill.
`index.html` keeps static text inside `#root` for crawlers and no-JS visitors
(React replaces it on mount), and the app's own H1 is in `SongListPage.tsx`.

## Misc

- `src/hooks/` — one hook per concern; check for an existing one before
  adding cross-component state.
- Releases: `npm run release*` (`.versionrc.cjs`) — see README.
