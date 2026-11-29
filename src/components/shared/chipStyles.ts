/**
 * Song metadata colors — one meaning per hue, used the same everywhere:
 *
 * - blue   — musical key / chords (tonality, chord symbols in the lyrics)
 * - orange — tempo (BPM; same hue as the metronome button)
 * - teal   — the user's own local labels
 * - purple — the sheet's GroupBy category
 * - amber  — my favorites (star)
 *
 * Chips are soft tints (light fill + dark text), not solid fills with white
 * text: they read as quieter metadata next to the song title, and the old
 * `bg-teal-500 text-white` was only ~2.5:1 contrast. Same recipe as the
 * label chips already used in GroupEditorDialog / SetlistPickerDialog.
 */
export const LABEL_CHIP_CLASS =
  'px-2 py-0.5 rounded-lg text-xs bg-teal-100 text-teal-800 dark:bg-teal-900/70 dark:text-teal-200';

export const GROUP_CHIP_CLASS =
  'px-2 py-0.5 rounded-lg text-xs bg-purple-100 text-purple-800 dark:bg-purple-900/70 dark:text-purple-200';

export const TONALITY_TEXT_CLASS = 'text-blue-600 dark:text-blue-400';
export const BPM_TEXT_CLASS = 'text-orange-600 dark:text-orange-400';

/**
 * Small icon toggles in song rows/headers (pin, favorite, label). Padding
 * gives a ~32px hit area around a 20px glyph — the bare icons were 16–20px,
 * easy to miss on a phone held next to an instrument — and the negative
 * margin keeps the row's visual spacing as tight as before.
 */
export const ROW_ICON_TOGGLE_CLASS =
  'shrink-0 p-1.5 -m-1 rounded-md transition-colors hover:bg-gray-100 dark:hover:bg-gray-800';

/** Pinned: a filled neutral pin (not yellow — that hue is the favorite star's). */
export const PIN_ON_CLASS = 'text-gray-800 dark:text-gray-100';
export const FAVORITE_ON_CLASS = 'text-amber-500 dark:text-amber-400';
export const TOGGLE_OFF_CLASS =
  'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300';
