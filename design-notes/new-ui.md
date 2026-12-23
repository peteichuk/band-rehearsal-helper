# New UI

> Maintainer notes with the details: `notes/new-ui.md` (private, not in the
> repo).

**Status:** the code is done. The FAQ, landing and privacy pages are not
updated yet.

## Goal

Musicians use the app on a dark stage, 1 to 2 m from the screen, with busy
hands. The app gets a calmer look, larger touch targets and a clear place for
each control. The app stays local and free: Google Sheets hold the songs, and
all other data is on the device.

## What the user gets

- **Colors:** new light and dark themes with stronger contrast. One blue for
  main actions and active items. Orange stays the color of the metronome.
- **Wishlist:** a heart replaces the star. A new page shows the songs that the
  user keeps. Old stars become hearts. The backup file contains the wishlist.
- **No pins:** the song list is sorted A to Z. The app ignores the sheet columns
  `PinedByDefault` and `SortingPriority`.
- **Phone:** a bottom bar with Songs, Setlists, Wishlist and More. A sheet switcher in
  the header shows which songbook is open.
- **Tablet and computer:** a sidebar with the same items. It folds to icons,
  and the app remembers the choice.
- **Adding:** a round "+" button in the bottom corner adds a song (with edit
  access), a setlist, or songs to a setlist. An empty list has a button to add.
- **Google sign-in:** at the bottom of the sidebar, or in More on a phone. It
  shows the account and the edit access. "Edit song" is in the menu of a song.
- **Song page:** the key and the tempo are next to the title. A bar at the
  bottom has Previous, Play mode and Next. Key, capo, text and chord diagram
  settings are in one panel: a sheet on a phone, a side panel on a wide screen.
- **Previous and Next:** they go through the setlist or the wishlist from which
  the user opened the song. From the song list they go through all songs.
- **Play mode:** browser Back does not leave it. Only the exit button does.
- **Setlists:** each setlist has one menu with rename, share, export and
  delete. The user can remove many songs from a setlist at once.
- **Loading:** a thin line and placeholders. No loader covers the page.
- **Launch:** the same animated band, without the app name.
- **Print:** black on white in both themes.
- **Zoom:** pinch zoom is off. The song panel sets the text size.
- **Fonts:** the app has its own font files, so they also work offline.

## What stays the same

- Google Sheets as the source of songs, Admin Mode, saved sheets.
- How sign-in and song editing work: an edit goes to the Google Sheet.
- Labels, notes, key and capo choices, metronome presets, setlists.
- Links, backup files and shared setlist files. Old files still work.
- The app does not delete songs from the sheet.

## Design

- Colors, radius and touch size are tokens in `src/index.css`. Components use
  tokens, not raw colors.
- The layout changes at 768 px (sidebar) and 1280 px (side panel, "Add"
  buttons with text).
- Right-to-left languages mirror the layout. Chords and the metronome do not
  mirror.
- Two new display preferences stay on the device and are not in the backup:
  the folded sidebar and the folded song panel.

## Phases

1. Colors, fonts, launch screen, base components.
2. Header, sidebar, bottom bar, sheet switcher, place of the sign-in.
3. Wishlist, no pins, song list.
4. Setlists.
5. Song page, Play mode, metronome.
6. Settings and dialogs.
7. Chords stay over their words when a long line wraps.
8. Documentation and clean-up.

All phases go out in one release.

## Later

The FAQ, landing and privacy pages change in a separate task. The input for it is
`notes/ui-change-list.md` (private).
