# Saved sheets

**Status:** implemented. Waits for review and release.

## Goal

A musician can play in more than one band, or keep more than one songbook.
The app keeps many Google Sheets on one device. Each sheet keeps its own
personal data.

## What the user gets

- A sheet switcher with the saved sheets. One tap opens a sheet.
- "Add sheet" in the switcher opens a dialog: a Google Sheets ID or URL and an
  optional name. The app opens the sheet and saves it after it loads, so a
  wrong ID adds nothing. "Manage sheets" opens Settings → Google Sheets.
- A name for each sheet. The app shows the name instead of the sheet ID.
- Each sheet has its own wishlist, labels, setlists, key and capo
  choices, line notes, metronome presets, per-song chord positions and
  per-song layout.
- Settings → Google Sheets: add a sheet (link and name), rename, remove
  (with an option to also delete the data of the sheet on the device).
- "Copy settings from another sheet": the user selects a sheet and the data
  categories, then merges or replaces the data of the open sheet.
- Settings → Backup: export the open sheet, or all saved sheets in one file.
  An import of an all-sheets file puts the data of each sheet in that sheet.
- The empty start page shows the saved sheets.

## Design

- `src/lib/storageScope.ts`: the active scope is `sheet:<tableId>`. The
  per-song stores use the key `<base>::<scope>` and reload when the scope
  changes. Global settings do not use a scope.
- `src/lib/savedSheets.ts`: the list of saved sheets (ID, name, dates).
- `src/lib/sheetDataTransfer.ts`: read and write the data of a sheet, used by
  Backup and by "Copy settings from…".
- Backup file format version 3. Import accepts versions 2 and 3.

## Migration

Before this version, all sheets showed the same data. On the first start
after the update, the app copies the old data into every sheet that the user
used (the sheet in the URL and the recently opened sheets), so each sheet
keeps showing it. The old keys stay for one release as a backup. Remove them
in a later release.

## Later

- Manual order of the saved sheets (today: the most recently opened first).
- Delete the old unscoped keys (one release after this one).
