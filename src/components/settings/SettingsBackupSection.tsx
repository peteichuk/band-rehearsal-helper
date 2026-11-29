import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { applyBackupAppPreferences, getBackupAppPreferences } from '@/lib/appPreferences';
import { showToast } from '@/lib/toast';
import { getLocalFavorites, setLocalFavorites } from '@/lib/localFavorites';
import { getPinOverrides, setPinOverrides } from '@/lib/localPins';
import { getAllLocalGroups, setAllLocalGroups, type LocalGroups } from '@/lib/localGroups';
import { getAllSongTonalityPrefs, mergeSongTonalityPrefs } from '@/lib/songKeyPrefs';
import { getChordPositionsBackup, mergeChordPositions } from '@/lib/chordPositions';
import { getSongLineNotesSnapshot, mergeSongLineNotes } from '@/lib/songLineNotes';
import { getMetronomePresetsSnapshot, mergeMetronomePresets } from '@/lib/metronomePresets';
import { getAllSetlists, mergeImportedSetlists } from '@/lib/localSetlists';
import { getAllGlobalDefaults, mergeGlobalDefaults } from '@/lib/songDisplayConfig';
import type { ExportedSettings } from '@/lib/settingsBackupFormat';

type BackupCategory =
  | 'favorites'
  | 'pins'
  | 'tags'
  | 'tonality'
  | 'lineNotes'
  | 'setlists'
  | 'appearance'
  | 'appPreferences'
  | 'metronomePresets'
  | 'chordPositions';

const BACKUP_CATEGORY_KEYS: BackupCategory[] = [
  'favorites',
  'pins',
  'tags',
  'tonality',
  'lineNotes',
  'setlists',
  'appearance',
  'appPreferences',
  'metronomePresets',
  'chordPositions',
];

function selectionOf(value: boolean): Record<BackupCategory, boolean> {
  return Object.fromEntries(BACKUP_CATEGORY_KEYS.map(key => [key, value])) as Record<
    BackupCategory,
    boolean
  >;
}

/** Which categories a parsed file actually has data for — drives which import toggles are even selectable. */
function presentCategoriesOf(parsed: Partial<ExportedSettings>): Record<BackupCategory, boolean> {
  return {
    favorites: Array.isArray(parsed.favorites),
    pins: Boolean(parsed.pinOverrides && typeof parsed.pinOverrides === 'object'),
    tags: Boolean(parsed.customGroups && typeof parsed.customGroups === 'object'),
    tonality: Boolean(parsed.tonalityPrefs && typeof parsed.tonalityPrefs === 'object'),
    lineNotes: Boolean(parsed.lineNotes && typeof parsed.lineNotes === 'object'),
    setlists: Array.isArray(parsed.setlists),
    appearance: Boolean(parsed.appearanceDefaults),
    appPreferences: Boolean(parsed.appPreferences && typeof parsed.appPreferences === 'object'),
    metronomePresets: Boolean(
      parsed.metronomePresets && typeof parsed.metronomePresets === 'object'
    ),
    chordPositions: Boolean(parsed.chordPositions && typeof parsed.chordPositions === 'object'),
  };
}

type BackupStep =
  | { kind: 'idle' }
  | { kind: 'export'; selection: Record<BackupCategory, boolean> }
  | {
      kind: 'import';
      parsed: Partial<ExportedSettings>;
      present: Record<BackupCategory, boolean>;
      selection: Record<BackupCategory, boolean>;
    };

const BACKUP_CATEGORY_LABEL_KEY: Record<BackupCategory, string> = {
  favorites: 'Favorites',
  pins: 'Pinned overrides',
  tags: 'Labels',
  tonality: 'Tonality/Capo choices',
  lineNotes: 'Line/label notes',
  setlists: 'Setlists',
  appearance: 'Appearance settings',
  appPreferences: 'App preferences (chord diagrams, metronome, song display)',
  metronomePresets: 'Metronome presets',
  chordPositions: 'Chord positions',
};

/** Settings → Backup: export/import of every local data category as one JSON file. */
export function SettingsBackupSection() {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupStep, setBackupStep] = useState<BackupStep>({ kind: 'idle' });

  const toggleCategory = (key: BackupCategory) => {
    setBackupStep(prev => {
      if (prev.kind === 'idle') return prev;
      if (prev.kind === 'import' && !prev.present[key]) return prev; // not in the file — not toggleable
      return { ...prev, selection: { ...prev.selection, [key]: !prev.selection[key] } };
    });
  };

  const startExport = () =>
    setBackupStep({
      kind: 'export',
      selection: { ...selectionOf(true), appearance: false, chordPositions: false },
    });
  const cancelBackupStep = () => setBackupStep({ kind: 'idle' });

  const confirmExport = () => {
    if (backupStep.kind !== 'export') return;
    const { selection } = backupStep;
    const data: ExportedSettings = {
      version: 2,
      exportedAt: new Date().toISOString(),
      ...(selection.favorites && { favorites: getLocalFavorites() }),
      ...(selection.pins && { pinOverrides: getPinOverrides() }),
      ...(selection.tags && { customGroups: getAllLocalGroups() }),
      ...(selection.tonality && { tonalityPrefs: getAllSongTonalityPrefs() }),
      ...(selection.lineNotes && { lineNotes: getSongLineNotesSnapshot() }),
      ...(selection.setlists && {
        setlists: getAllSetlists().map(setlist => ({ name: setlist.name, songs: setlist.songs })),
      }),
      ...(selection.appearance && { appearanceDefaults: getAllGlobalDefaults() }),
      ...(selection.appPreferences && { appPreferences: getBackupAppPreferences() }),
      ...(selection.metronomePresets && { metronomePresets: getMetronomePresetsSnapshot() }),
      ...(selection.chordPositions && { chordPositions: getChordPositionsBackup() }),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `band-rehearsal-helper-settings-${new Date().toISOString().slice(0, 10)}.json`;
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
    const imported: string[] = [];

    if (selection.favorites && Array.isArray(parsed.favorites)) {
      const merged = new Set([...getLocalFavorites(), ...parsed.favorites]);
      setLocalFavorites(Array.from(merged));
      imported.push(t('{{count}} favorite(s)', { count: parsed.favorites.length }));
    }

    if (selection.pins && parsed.pinOverrides) {
      setPinOverrides({ ...getPinOverrides(), ...parsed.pinOverrides });
      imported.push(
        t('{{count}} pin override(s)', { count: Object.keys(parsed.pinOverrides).length })
      );
    }

    if (selection.tags && parsed.customGroups) {
      const merged: LocalGroups = { ...getAllLocalGroups() };
      for (const [songName, labels] of Object.entries(parsed.customGroups)) {
        const existing = merged[songName] ?? [];
        const toAdd = labels.filter(
          label => !existing.some(e => e.toLowerCase() === label.toLowerCase())
        );
        merged[songName] = [...existing, ...toAdd];
      }
      setAllLocalGroups(merged);
      imported.push(
        t('{{count}} song(s) with labels', {
          count: Object.keys(parsed.customGroups).length,
        })
      );
    }

    if (selection.tonality && parsed.tonalityPrefs) {
      mergeSongTonalityPrefs(parsed.tonalityPrefs);
      imported.push(
        t('{{count}} tonality/capo choice(s)', { count: Object.keys(parsed.tonalityPrefs).length })
      );
    }

    if (selection.lineNotes && parsed.lineNotes) {
      mergeSongLineNotes(parsed.lineNotes);
      imported.push(
        t('{{count}} song(s) with line notes', { count: Object.keys(parsed.lineNotes).length })
      );
    }

    if (selection.setlists && parsed.setlists) {
      const added = mergeImportedSetlists(parsed.setlists);
      imported.push(t('{{count}} new setlist(s) (existing names skipped)', { count: added }));
    }

    if (selection.appearance && parsed.appearanceDefaults) {
      mergeGlobalDefaults(parsed.appearanceDefaults);
      imported.push(t('appearance defaults'));
    }

    if (selection.appPreferences && parsed.appPreferences) {
      applyBackupAppPreferences(parsed.appPreferences);
      imported.push(t('app preferences'));
    }

    if (selection.metronomePresets && parsed.metronomePresets) {
      mergeMetronomePresets(parsed.metronomePresets);
      imported.push(
        t('{{count}} metronome preset(s)', { count: Object.keys(parsed.metronomePresets).length })
      );
    }

    if (selection.chordPositions && parsed.chordPositions) {
      mergeChordPositions(parsed.chordPositions);
      imported.push(t('chord positions'));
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
