# Architecture

What lives where and the gotchas the code doesn't show. If this file disagrees
with the code, trust the code and update this file.

## Overview

Static SPA (`HashRouter`).

- **Shared data:** the public Google Sheet, read from the browser via gviz, no
  API key.
- **Personal data** (everything else): per-device `localStorage`, never written
  to the sheet.

## Pages and layout

Routes are in `src/App.tsx`, pages in `src/pages/`, Settings sections in
`src/components/settings/`. `RootLayout` (in `App.tsx`) owns the header/bottom
tab bar, global modals (`MetronomeModal`, `ShareModal`, `SongFormDialog`) and
pull-to-refresh, and passes the current song to `MetronomeModal`.

Settings: category list → section on phones, two columns from `md`. The header
passes `returnTo` in router state, so "back" restores the page Settings was
opened from.

## Google Sheets layer

- `src/lib/sheets/gviz.ts` fetches the sheet into `Song[]`. Columns come from
  the header row, so a new sheet column appears in `Song` without code changes
  (`src/types/song.ts`; `_rowIndex` isn't a column, it only targets writes).
- `src/lib/sheets/songsCache.ts`: last good copy of up to 3 sheets, used as
  `initialData` for cold starts. A cache, not a Settings category.
- `src/lib/google/`: Sign-In, token session, edit-access check, Admin Mode
  writes, sheet ID parsing.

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

## Subsystem notes

Each area has its own notes, loaded by `.claude/rules/*.md` when you open its
files: metronome/audio (`src/components/metronome/README.md`), chords
(`src/lib/chords/README.md`), splash/logo (`src/lib/splash.md`), RTL
(`src/lib/rtl.md`), UI
(`src/components/ui/README.md`), static pages (`static-i18n` and `seo` skills).

## i18n and static pages

- `react-i18next` (`src/lib/i18n.ts`); the English string is the key (no
  `en.json`), 9 locales. Arabic and Hebrew are right-to-left: see
  `src/lib/rtl.md`.
- `public/` `landing`, `faq`, `privacy`, `terms`: standalone pages the build
  copies into `docs/`. `faq.html` holds the detail too long for README (one
  line per feature and a link).

## Misc

- `src/hooks/`: one hook per concern; check for an existing one before adding
  cross-component state.
- Releases: `npm run release*`, see README.
