import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { applyBackupAppPreferences, getBackupAppPreferences } from '@/lib/appPreferences';
import { showToast } from '@/lib/toast';
import { getChordPositionsBackup, mergeChordPositions } from '@/lib/chordPositions';
import { getAllGlobalDefaults, mergeGlobalDefaults } from '@/lib/songDisplayConfig';
import { getAllSavedSheets, mergeSavedSheets } from '@/lib/savedSheets';
import { sheetScope, withScope } from '@/lib/storageScope';
import {
  SHEET_DATA_CATEGORIES,
  SHEET_DATA_CATEGORY_LABEL_KEY,
  applySheetData,
  presentSheetDataOf,
  pickSheetData,
  readActiveSheetData,
  readSheetDataFromStorage,
  type SheetDataCategory,
  type SheetDataSelection,
} from '@/lib/sheetDataTransfer';
import { useSavedSheets, useSheetDisplayName } from '@/hooks/useSavedSheets';
import type { ExportedSettings, ExportedSheet } from '@/lib/settingsBackupFormat';

/** The `sheets` of an all-sheets file, without entries that have no valid ID (a hand-edited file). */
function validSheetsOf(parsed: Partial<ExportedSettings>): ExportedSheet[] | null {
  if (!Array.isArray(parsed.sheets)) return null;
  return parsed.sheets.filter(
    (sheet): sheet is ExportedSheet =>
      Boolean(sheet) &&
      typeof sheet.id === 'string' &&
      sheet.id.trim() !== '' &&
      Boolean(sheet.data) &&
      typeof sheet.data === 'object'
  );
}

/** Per-song categories (one copy per sheet) + the global ones. */
type BackupCategory = SheetDataCategory | 'appearance' | 'appPreferences';

const BACKUP_CATEGORY_KEYS: BackupCategory[] = [
  ...SHEET_DATA_CATEGORIES,
  'appearance',
  'appPreferences',
];

const BACKUP_CATEGORY_LABEL_KEY: Record<BackupCategory, string> = {
  ...SHEET_DATA_CATEGORY_LABEL_KEY,
  appearance: 'Appearance settings',
  appPreferences: 'App preferences (chord diagrams, metronome, song display)',
};

type ExportScope = 'sheet' | 'all';

function selectionOf(value: boolean): Record<BackupCategory, boolean> {
  return Object.fromEntries(BACKUP_CATEGORY_KEYS.map(key => [key, value])) as Record<
    BackupCategory,
    boolean
  >;
}

function sheetSelectionOf(selection: Record<BackupCategory, boolean>): SheetDataSelection {
  return Object.fromEntries(
    SHEET_DATA_CATEGORIES.map(key => [key, selection[key]])
  ) as SheetDataSelection;
}

/** Which categories a parsed file actually has data for — drives which import toggles are even selectable. */
function presentCategoriesOf(parsed: Partial<ExportedSettings>): Record<BackupCategory, boolean> {
  const present = selectionOf(false);
  const sources: Array<Partial<ExportedSettings>> = (validSheetsOf(parsed) ?? []).map(
    sheet => sheet.data
  );
  sources.push(parsed);
  for (const source of sources) {
    const sheetPresent = presentSheetDataOf(source ?? {});
    for (const key of SHEET_DATA_CATEGORIES) present[key] ||= sheetPresent[key];
  }
  present.appearance = Boolean(parsed.appearanceDefaults);
  present.appPreferences = Boolean(
    parsed.appPreferences && typeof parsed.appPreferences === 'object'
  );
  return present;
}

type BackupStep =
  | { kind: 'idle' }
  | { kind: 'export'; scope: ExportScope; selection: Record<BackupCategory, boolean> }
  | {
      kind: 'import';
      parsed: Partial<ExportedSettings>;
      present: Record<BackupCategory, boolean>;
      selection: Record<BackupCategory, boolean>;
    };

/**
 * Settings → Backup: export/import of the local data as one JSON file —
 * the data of the open sheet, or of every saved sheet (one file to move all
 * data to another device or site).
 */
export function SettingsBackupSection({ tableId }: { tableId: string | null }) {
  const { t } = useTranslation();
  const displayName = useSheetDisplayName();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupStep, setBackupStep] = useState<BackupStep>({ kind: 'idle' });
  // Subscribed, so a rename or a new sheet shows at once.
  const savedSheets = useSavedSheets();
  const currentSheet = savedSheets.find(sheet => sheet.id === tableId);
  const savedSheetCount = savedSheets.length;

  const toggleCategory = (key: BackupCategory) => {
    setBackupStep(prev => {
      if (prev.kind === 'idle') return prev;
      if (prev.kind === 'import' && !prev.present[key]) return prev; // not in the file — not toggleable
      return { ...prev, selection: { ...prev.selection, [key]: !prev.selection[key] } };
    });
  };

  const setExportScope = (scope: ExportScope) =>
    setBackupStep(prev => (prev.kind === 'export' ? { ...prev, scope } : prev));

  const startExport = () =>
    setBackupStep({
      kind: 'export',
      scope: 'sheet',
      selection: { ...selectionOf(true), appearance: false, chordPositions: false },
    });
  const cancelBackupStep = () => setBackupStep({ kind: 'idle' });

  const confirmExport = () => {
    if (backupStep.kind !== 'export') return;
    const { selection, scope } = backupStep;
    const sheetSelection = sheetSelectionOf(selection);
    const globalPart: Partial<ExportedSettings> = {
      ...(selection.appearance && { appearanceDefaults: getAllGlobalDefaults() }),
      ...(selection.appPreferences && { appPreferences: getBackupAppPreferences() }),
    };
    let data: ExportedSettings;
    if (scope === 'all') {
      const sheets: ExportedSheet[] = getAllSavedSheets().map(sheet => ({
        id: sheet.id,
        name: sheet.name,
        data: pickSheetData(readSheetDataFromStorage(sheetScope(sheet.id)), sheetSelection),
      }));
      data = {
        version: 3,
        exportedAt: new Date().toISOString(),
        sheets,
        ...globalPart,
        // The global chord picks are for all sheets; the per-song picks are in `sheets`.
        ...(selection.chordPositions && {
          chordPositions: { global: getChordPositionsBackup().global, bySong: {} },
        }),
      };
    } else {
      data = {
        version: 3,
        exportedAt: new Date().toISOString(),
        ...(tableId && { sheet: { id: tableId, name: currentSheet?.name ?? '' } }),
        ...readActiveSheetData(sheetSelection),
        ...globalPart,
        ...(selection.chordPositions && { chordPositions: getChordPositionsBackup() }),
      };
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `band-rehearsal-helper-${scope === 'all' ? 'all-sheets' : 'settings'}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupStep({ kind: 'idle' });
  };

  const handleFileSelected = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<ExportedSettings>;
      const present = presentCategoriesOf(parsed);
      if (!Object.values(present).some(Boolean)) {
        throw new Error(t('no recognized data in this file'));
      }
      // Pre-check only what the file actually has — the rest stay
      // unchecked AND disabled, so there's nothing to accidentally toggle on.
      setBackupStep({
        kind: 'import',
        parsed,
        present,
        selection: { ...present, chordPositions: false },
      });
    } catch (err) {
      showToast(t('Import failed: {{message}}', { message: (err as Error).message }), 'error');
    }
  };

  const confirmImport = () => {
    if (backupStep.kind !== 'import') return;
    const { parsed, selection } = backupStep;
    const sheetSelection = sheetSelectionOf(selection);
    const imported: string[] = [];

    const fileSheets = validSheetsOf(parsed);
    if (fileSheets) {
      // A file with every saved sheet: each sheet's data goes to that sheet.
      mergeSavedSheets(
        fileSheets.map(sheet => ({
          id: sheet.id,
          name: typeof sheet.name === 'string' ? sheet.name : '',
        }))
      );
      for (const sheet of fileSheets) {
        withScope(sheetScope(sheet.id), () =>
          applySheetData(sheet.data ?? {}, sheetSelection, 'merge', t)
        );
      }
      imported.push(t('{{count}} sheet(s)', { count: fileSheets.length }));
      if (selection.chordPositions && parsed.chordPositions?.global) {
        mergeChordPositions({ global: parsed.chordPositions.global });
      }
    } else {
      // One set of data (one sheet, or a file from an older version): it goes to the open sheet.
      imported.push(...applySheetData(parsed, sheetSelection, 'merge', t));
    }

    if (selection.appearance && parsed.appearanceDefaults) {
      mergeGlobalDefaults(parsed.appearanceDefaults);
      imported.push(t('appearance defaults'));
    }

    if (selection.appPreferences && parsed.appPreferences) {
      applyBackupAppPreferences(parsed.appPreferences);
      imported.push(t('app preferences'));
    }

    showToast(
      imported.length > 0
        ? t('Imported: {{list}}.', { list: imported.join(', ') })
        : t('Nothing was checked.'),
      imported.length > 0 ? 'success' : 'info'
    );
    setBackupStep({ kind: 'idle' });
  };

  return (
    <div>
      {backupStep.kind === 'idle' && (
        <>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
            {t(
              'Export picks which categories to include; import reads the file first and only lets you bring in what it actually contains.'
            )}
          </p>
          {tableId && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
              {t('Current sheet:')} <bdi>{displayName(currentSheet)}</bdi>
            </p>
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={startExport}>
              <Upload />
              {t('Export')}
            </Button>
            <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Download />
              {t('Import')}
            </Button>
          </div>
        </>
      )}

      {(backupStep.kind === 'export' || backupStep.kind === 'import') && (
        <div className="rounded border border-gray-200 dark:border-gray-700 p-2">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
            {backupStep.kind === 'export'
              ? t('Choose what to include in the exported file:')
              : t("Choose what to bring in — greyed-out categories aren't in this file:")}
          </p>
          {backupStep.kind === 'export' && (
            <fieldset className="mb-3 space-y-1">
              <legend className="sr-only">{t('Which sheets')}</legend>
              <label className="flex items-center gap-1.5 text-xs text-gray-700 dark:text-gray-300">
                <input
                  type="radio"
                  name="backup-export-scope"
                  checked={backupStep.scope === 'sheet'}
                  onChange={() => setExportScope('sheet')}
                  className="h-3.5 w-3.5 accent-blue-600"
                />
                <span>
                  {t('This sheet:')} <bdi>{displayName(currentSheet)}</bdi>
                </span>
              </label>
              <label className="flex items-center gap-1.5 text-xs text-gray-700 dark:text-gray-300">
                <input
                  type="radio"
                  name="backup-export-scope"
                  checked={backupStep.scope === 'all'}
                  onChange={() => setExportScope('all')}
                  disabled={savedSheetCount === 0}
                  className="h-3.5 w-3.5 accent-blue-600"
                />
                {t('All saved sheets ({{count}})', { count: savedSheetCount })}
              </label>
            </fieldset>
          )}
          {backupStep.kind === 'import' && validSheetsOf(backupStep.parsed) && (
            <p className="text-xs text-gray-700 dark:text-gray-300 mb-2">
              {t(
                'This file has the data of {{count}} sheet(s). The data of each sheet goes to that sheet.',
                { count: validSheetsOf(backupStep.parsed)?.length ?? 0 }
              )}
            </p>
          )}
          {backupStep.kind === 'import' && !validSheetsOf(backupStep.parsed) && (
            <div className="text-xs text-gray-700 dark:text-gray-300 mb-2 space-y-0.5">
              {/* One set of data: it goes to the current sheet, not to the sheet in the file. */}
              <p>
                {t('Current sheet:')} <bdi className="font-medium">{displayName(currentSheet)}</bdi>
              </p>
              {backupStep.parsed.sheet && backupStep.parsed.sheet.id !== tableId && (
                <p className="text-amber-700 dark:text-amber-400">
                  {t('This file is from another sheet:')}{' '}
                  <bdi className="font-medium">
                    {backupStep.parsed.sheet.name || t('Untitled sheet')}
                  </bdi>
                </p>
              )}
            </div>
          )}
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 mb-3">
            {BACKUP_CATEGORY_KEYS.map(key => {
              const disabled = backupStep.kind === 'import' && !backupStep.present[key];
              return (
                <label
                  key={key}
                  className={`flex items-center gap-1.5 text-xs ${disabled ? 'text-gray-400 dark:text-gray-600' : 'text-gray-700 dark:text-gray-300'}`}
                >
                  <input
                    type="checkbox"
                    checked={backupStep.selection[key]}
                    disabled={disabled}
                    onChange={() => toggleCategory(key)}
                    className="h-3.5 w-3.5 accent-blue-600"
                  />
                  {t(BACKUP_CATEGORY_LABEL_KEY[key])}
                </label>
              );
            })}
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={backupStep.kind === 'export' ? confirmExport : confirmImport}
            >
              {backupStep.kind === 'export' ? t('Export') : t('Apply')}
            </Button>
            <Button type="button" variant="outline" onClick={cancelBackupStep}>
              {t('Cancel')}
            </Button>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={event => {
          const file = event.target.files?.[0];
          if (file) void handleFileSelected(file);
          event.target.value = '';
        }}
      />
    </div>
  );
}
