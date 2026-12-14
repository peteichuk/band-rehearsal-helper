import { useMemo, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getSavedSheetsSnapshot,
  sortSavedSheets,
  subscribeSavedSheets,
  type SavedSheet,
} from '@/lib/savedSheets';

/** The saved sheets, most recently opened first. */
export function useSavedSheets(): SavedSheet[] {
  const store = useSyncExternalStore(subscribeSavedSheets, getSavedSheetsSnapshot);
  return useMemo(() => sortSavedSheets(Object.values(store)), [store]);
}

/** The name to show for a sheet: the user's name, or "Untitled sheet". */
export function useSheetDisplayName(): (sheet: SavedSheet | undefined) => string {
  const { t } = useTranslation();
  return sheet => sheet?.name || t('Untitled sheet');
}
