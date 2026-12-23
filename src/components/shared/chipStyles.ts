/**
 * Song metadata colors — one meaning per hue, used the same everywhere:
 *
 * - blue   — musical key / chords (tonality, chord symbols in the lyrics)
 * - orange — tempo (BPM; same hue as the metronome button)
 * - teal   — the user's own local labels
 * - purple — the sheet's GroupBy category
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

export const TONALITY_TEXT_CLASS = 'text-brand-ink';
export const BPM_TEXT_CLASS = 'text-orange-600 dark:text-orange-400';

/**
 * Small icon toggles in song rows (label). Padding gives a ~32px hit area
 * around a 20px glyph, and the negative margin keeps the row's spacing tight.
 */
export const ROW_ICON_TOGGLE_CLASS =
  'shrink-0 p-1.5 -m-1 rounded-md transition-colors hover:bg-muted';
