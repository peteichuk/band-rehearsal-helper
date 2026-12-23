/** Sheet columns that the app does not use any more. */
const RETIRED_HEADERS = new Set(['PinedByDefault', 'SortingPriority']);

/**
 * The columns that the song form shows. A hidden column keeps its value: an
 * edit writes the whole row, so the form must still send it back.
 */
export function visibleHeaders(headers: string[]): string[] {
  return headers.filter(header => !RETIRED_HEADERS.has(header));
}
