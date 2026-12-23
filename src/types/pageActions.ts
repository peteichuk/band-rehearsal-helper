export type CatalogViewMode = 'library' | 'setlists';

export interface PageActions {
  showBack: boolean;
  /** Where the header's back arrow goes instead of the catalog root — e.g. the setlist a song was opened from. */
  backTo: string | null;
  /** Location state to navigate to `backTo` with — e.g. Settings returning to a song opened from a setlist. */
  backState?: unknown;
  showPrint: boolean;
  shareTitle: string | null;
  /** The title that the header shows from 768 px. */
  title?: string | null;
}

export const DEFAULT_PAGE_ACTIONS: PageActions = {
  showBack: false,
  backTo: null,
  showPrint: false,
  shareTitle: null,
};
