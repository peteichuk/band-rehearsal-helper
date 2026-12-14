import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSavedSheets, useSheetDisplayName } from '@/hooks/useSavedSheets';
import { sheetScope } from '@/lib/storageScope';
import {
  SHEET_DATA_CATEGORIES,
  SHEET_DATA_CATEGORY_LABEL_KEY,
  applySheetData,
  presentSheetDataOf,
  readSheetDataFromStorage,
  sheetDataSelectionOf,
  type SheetDataCategory,
  type SheetDataSelection,
} from '@/lib/sheetDataTransfer';
import { showToast } from '@/lib/toast';
import type { SavedSheet } from '@/lib/savedSheets';

interface CopySheetSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  /** The open sheet: the data goes here. */
  targetSheet: SavedSheet;
}

type Mode = 'merge' | 'replace';

/** "Copy settings from…": copies per-song data of another saved sheet into the open sheet. */
export function CopySheetSettingsDialog({
  open,
  onClose,
  targetSheet,
}: CopySheetSettingsDialogProps) {
  const { t } = useTranslation();
  const displayName = useSheetDisplayName();
  const sources = useSavedSheets().filter(sheet => sheet.id !== targetSheet.id);
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [selection, setSelection] = useState<SheetDataSelection>(sheetDataSelectionOf(true));
  const [mode, setMode] = useState<Mode>('merge');

  // Fall back to the first sheet when the chosen one was removed meanwhile.
  const activeSourceId = sources.find(sheet => sheet.id === sourceId)?.id ?? sources[0]?.id ?? null;
  const sourceData = useMemo(
    () => (activeSourceId && open ? readSheetDataFromStorage(sheetScope(activeSourceId)) : {}),
    [activeSourceId, open]
  );
  const present = presentSheetDataOf(sourceData);
  const hasAnyData = Object.values(present).some(Boolean);

  const toggle = (key: SheetDataCategory) => setSelection(prev => ({ ...prev, [key]: !prev[key] }));

  const copy = () => {
    const effective = Object.fromEntries(
      SHEET_DATA_CATEGORIES.map(key => [key, selection[key] && present[key]])
    ) as SheetDataSelection;
    const done = applySheetData(sourceData, effective, mode, t);
    showToast(
      done.length > 0
        ? t('Copied: {{list}}.', { list: done.join(', ') })
        : t('Nothing was checked.'),
      done.length > 0 ? 'success' : 'info'
    );
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={next => !next && onClose()}>
      <DialogContent className="max-h-[80vh] flex flex-col overflow-hidden max-w-md">
        <DialogTitle>{t('Copy settings from another sheet')}</DialogTitle>
        <div className="min-h-0 overflow-y-auto -m-1 p-1 space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t('To the open sheet:')} <bdi className="font-medium">{displayName(targetSheet)}</bdi>
          </p>

          <div className="space-y-1">
            <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
              {t('From sheet')}
            </span>
            <Select value={activeSourceId ?? undefined} onValueChange={setSourceId}>
              <SelectTrigger className="w-full" aria-label={t('From sheet')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" sideOffset={4}>
                {sources.map(sheet => (
                  <SelectItem key={sheet.id} value={sheet.id}>
                    <bdi>{displayName(sheet)}</bdi>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {hasAnyData ? (
            <div className="grid grid-cols-2 gap-x-2 gap-y-1">
              {SHEET_DATA_CATEGORIES.map(key => {
                const disabled = !present[key];
                return (
                  <label
                    key={key}
                    className={`flex items-center gap-1.5 text-xs ${disabled ? 'text-gray-400 dark:text-gray-600' : 'text-gray-700 dark:text-gray-300'}`}
                  >
                    <input
                      type="checkbox"
                      checked={selection[key] && !disabled}
                      disabled={disabled}
                      onChange={() => toggle(key)}
                      className="h-3.5 w-3.5 accent-blue-600"
                    />
                    {t(SHEET_DATA_CATEGORY_LABEL_KEY[key])}
                  </label>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {t('This sheet has no data on this device.')}
            </p>
          )}

          <fieldset className="space-y-1">
            <legend className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              {t('How to copy')}
            </legend>
            <label className="flex items-start gap-1.5 text-xs text-gray-700 dark:text-gray-300">
              <input
                type="radio"
                name="copy-sheet-mode"
                checked={mode === 'merge'}
                onChange={() => setMode('merge')}
                className="mt-0.5 h-3.5 w-3.5 accent-blue-600"
              />
              {t('Merge: keep what the open sheet already has, add the rest')}
            </label>
            <label className="flex items-start gap-1.5 text-xs text-gray-700 dark:text-gray-300">
              <input
                type="radio"
                name="copy-sheet-mode"
                checked={mode === 'replace'}
                onChange={() => setMode('replace')}
                className="mt-0.5 h-3.5 w-3.5 accent-blue-600"
              />
              {t('Replace: delete the checked data of the open sheet first')}
            </label>
          </fieldset>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button
            type="button"
            onClick={copy}
            disabled={!hasAnyData}
            variant={mode === 'replace' ? 'destructive' : 'default'}
          >
            {t('Copy')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
