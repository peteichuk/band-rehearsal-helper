/**
 * The one look for ad-hoc icon buttons outside ui/button.tsx (print, zoom,
 * filter/controls toggles, "⋮" menu triggers) — see src/components/ui/README.md →
 * "Neutral icon buttons". Import these instead of retyping the classes,
 * so the convention can't drift again (it had: 8 call sites used a
 * near-invisible `hover:bg-muted`, one used a gray fill).
 *
 * White, not gray-200, at rest: gray-200 is this app's *disabled* look
 * (SongNavigation / PlayModeBar), so a gray resting button read as
 * unavailable. Same surface + hover as SelectTrigger (ui/select.tsx), since
 * the two sit side by side in the song controls panel.
 *
 * Padding is left to the call site (`p-2.5` for a 20px icon is the norm).
 */
export const NEUTRAL_ICON_BUTTON_CLASS =
  'shrink-0 flex items-center justify-center rounded border transition-colors ' +
  'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 ' +
  'hover:bg-blue-100 dark:hover:bg-input/50';

/** Toggled-on state (an open filter/controls panel): solid accent, no border. */
export const ACTIVE_ICON_BUTTON_CLASS =
  'shrink-0 flex items-center justify-center rounded border border-transparent transition-colors ' +
  'bg-blue-700 dark:bg-blue-600 text-white hover:bg-blue-800 dark:hover:bg-blue-700';
