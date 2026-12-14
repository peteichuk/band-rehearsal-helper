import type { TFunction } from 'i18next';
import { getLocalFavorites, resetLocalFavorites, setLocalFavorites } from '@/lib/localFavorites';
import { getPinOverrides, resetPinOverrides, setPinOverrides } from '@/lib/localPins';
import {
  getAllLocalGroups,
  resetLocalGroups,
  setAllLocalGroups,
  type LocalGroups,
} from '@/lib/localGroups';
import {
  getAllSongTonalityPrefs,
  mergeSongTonalityPrefs,
  resetSongTonalityPrefs,
} from '@/lib/songKeyPrefs';
import {
  getSongLineNotesSnapshot,
  mergeSongLineNotes,
  resetSongLineNotes,
} from '@/lib/songLineNotes';
import { getAllSetlists, mergeImportedSetlists, resetLocalSetlists } from '@/lib/localSetlists';
import {
  getMetronomePresetsSnapshot,
  mergeMetronomePresets,
  resetMetronomePresets,
} from '@/lib/metronomePresets';
import {
  getChordPositionsBackup,
  mergeChordPositions,
  resetSongChordPositions,
} from '@/lib/chordPositions';
import {
  getAllSongDisplayOverrides,
  mergeSongDisplayOverrides,
  resetSongDisplayOverrides,
} from '@/lib/songDisplayConfig';
import type { ExportedSheetData } from '@/lib/settingsBackupFormat';
import type { LocalSetlists } from '@/lib/localSetlists';
import { scopedKey, type ScopedStorageKey } from '@/lib/storageScope';

/**
 * The per-song data categories. Each saved sheet keeps its own copy (see
 * storageScope.ts). Used by Settings → Backup and by "Copy settings from…"
 * in Settings → Sheets.
 */
export type SheetDataCategory =
  | 'favorites'
  | 'pins'
  | 'tags'
  | 'tonality'
  | 'lineNotes'
  | 'setlists'
  | 'metronomePresets'
  | 'chordPositions'
  | 'displayOverrides';

export const SHEET_DATA_CATEGORIES: SheetDataCategory[] = [
  'favorites',
  'pins',
  'tags',
  'tonality',
  'lineNotes',
  'setlists',
  'metronomePresets',
  'chordPositions',
  'displayOverrides',
];

/** i18n keys of the category labels. */
export const SHEET_DATA_CATEGORY_LABEL_KEY: Record<SheetDataCategory, string> = {
  favorites: 'Favorites',
  pins: 'Pinned overrides',
  tags: 'Labels',
  tonality: 'Tonality/Capo choices',
  lineNotes: 'Line/label notes',
  setlists: 'Setlists',
  metronomePresets: 'Metronome presets',
  chordPositions: 'Chord positions',
  displayOverrides: 'Song layout (font size, columns)',
};

export type SheetDataSelection = Record<SheetDataCategory, boolean>;

export function sheetDataSelectionOf(value: boolean): SheetDataSelection {
  return Object.fromEntries(SHEET_DATA_CATEGORIES.map(key => [key, value])) as SheetDataSelection;
}

const isObject = (value: unknown) => Boolean(value) && typeof value === 'object';

/** Which categories have data in a file or in a sheet. */
export function presentSheetDataOf(data: Partial<ExportedSheetData>): SheetDataSelection {
  return {
    favorites: Array.isArray(data.favorites) && data.favorites.length > 0,
    pins: isObject(data.pinOverrides) && Object.keys(data.pinOverrides ?? {}).length > 0,
    tags: isObject(data.customGroups) && Object.keys(data.customGroups ?? {}).length > 0,
    tonality: isObject(data.tonalityPrefs) && Object.keys(data.tonalityPrefs ?? {}).length > 0,
    lineNotes: isObject(data.lineNotes) && Object.keys(data.lineNotes ?? {}).length > 0,
    setlists: Array.isArray(data.setlists) && data.setlists.length > 0,
    metronomePresets:
      isObject(data.metronomePresets) && Object.keys(data.metronomePresets ?? {}).length > 0,
    chordPositions:
      isObject(data.chordPositions) &&
      (Object.keys(data.chordPositions?.global ?? {}).length > 0 ||
        Object.keys(data.chordPositions?.bySong ?? {}).length > 0),
    displayOverrides:
      isObject(data.displayOverrides) && Object.keys(data.displayOverrides ?? {}).length > 0,
  };
}

/**
 * Reads the selected categories of the open sheet. `chordPositions` here has
 * only the per-song picks; the caller adds the global picks when it needs
 * them (Settings → Backup).
 */
export function readActiveSheetData(selection: SheetDataSelection): ExportedSheetData {
  return {
    ...(selection.favorites && { favorites: getLocalFavorites() }),
    ...(selection.pins && { pinOverrides: getPinOverrides() }),
    ...(selection.tags && { customGroups: getAllLocalGroups() }),
    ...(selection.tonality && { tonalityPrefs: getAllSongTonalityPrefs() }),
    ...(selection.lineNotes && { lineNotes: getSongLineNotesSnapshot() }),
    ...(selection.setlists && {
      setlists: getAllSetlists().map(setlist => ({ name: setlist.name, songs: setlist.songs })),
    }),
    ...(selection.metronomePresets && { metronomePresets: getMetronomePresetsSnapshot() }),
    ...(selection.chordPositions && {
      chordPositions: { global: {}, bySong: getChordPositionsBackup().bySong },
    }),
    ...(selection.displayOverrides && { displayOverrides: getAllSongDisplayOverrides() }),
  };
}

function readRaw<T>(base: ScopedStorageKey, scope: string): T | undefined {
  try {
    const raw = localStorage.getItem(scopedKey(base, scope));
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Reads all per-song data of any sheet straight from storage, without making
 * that sheet active (safe during render: no store changes, no re-renders).
 */
export function readSheetDataFromStorage(scope: string): ExportedSheetData {
  const setlists = readRaw<LocalSetlists>('localSetlists', scope);
  const bySong = readRaw<Record<string, Record<string, number>>>('chordPositionsBySong', scope);
  return {
    favorites: readRaw<string[]>('localFavorites', scope),
    pinOverrides: readRaw('localPinOverrides', scope),
    customGroups: readRaw('localGroups', scope),
    tonalityPrefs: readRaw('songTonalityPrefs', scope),
    lineNotes: readRaw('songLineNotes', scope),
    setlists: setlists
      ? Object.values(setlists).map(setlist => ({ name: setlist.name, songs: setlist.songs }))
      : undefined,
    metronomePresets: readRaw('metronomePresets', scope),
    chordPositions: bySong ? { global: {}, bySong } : undefined,
    displayOverrides: readRaw('songDisplayOverrides', scope),
  };
}

/** Only the selected categories of `data`. */
export function pickSheetData(
  data: ExportedSheetData,
  selection: SheetDataSelection
): ExportedSheetData {
  const keyOf: Record<SheetDataCategory, keyof ExportedSheetData> = {
    favorites: 'favorites',
    pins: 'pinOverrides',
    tags: 'customGroups',
    tonality: 'tonalityPrefs',
    lineNotes: 'lineNotes',
    setlists: 'setlists',
    metronomePresets: 'metronomePresets',
    chordPositions: 'chordPositions',
    displayOverrides: 'displayOverrides',
  };
  const picked: ExportedSheetData = {};
  for (const category of SHEET_DATA_CATEGORIES) {
    const field = keyOf[category];
    if (selection[category] && data[field] !== undefined) {
      Object.assign(picked, { [field]: data[field] });
    }
  }
  return picked;
}

/**
 * Writes data into the open sheet.
 * - `merge`: keeps the data that is already there (the same rules as a
 *   backup import).
 * - `replace`: first deletes the selected categories of the open sheet.
 *
 * Returns one short summary per category, for a toast.
 */
export function applySheetData(
  data: Partial<ExportedSheetData>,
  selection: SheetDataSelection,
  mode: 'merge' | 'replace',
  t: TFunction
): string[] {
  const done: string[] = [];
  const replace = mode === 'replace';

  if (selection.favorites && Array.isArray(data.favorites)) {
    if (replace) resetLocalFavorites();
    setLocalFavorites(Array.from(new Set([...getLocalFavorites(), ...data.favorites])));
    done.push(t('{{count}} favorite(s)', { count: data.favorites.length }));
  }

  if (selection.pins && data.pinOverrides) {
    if (replace) resetPinOverrides();
    setPinOverrides({ ...getPinOverrides(), ...data.pinOverrides });
    done.push(t('{{count}} pin override(s)', { count: Object.keys(data.pinOverrides).length }));
  }

  if (selection.tags && data.customGroups) {
    if (replace) resetLocalGroups();
    const merged: LocalGroups = { ...getAllLocalGroups() };
    for (const [songName, labels] of Object.entries(data.customGroups)) {
      const existing = merged[songName] ?? [];
      const toAdd = labels.filter(
        label => !existing.some(e => e.toLowerCase() === label.toLowerCase())
      );
      merged[songName] = [...existing, ...toAdd];
    }
    setAllLocalGroups(merged);
    done.push(t('{{count}} song(s) with labels', { count: Object.keys(data.customGroups).length }));
  }

  if (selection.tonality && data.tonalityPrefs) {
    if (replace) resetSongTonalityPrefs();
    mergeSongTonalityPrefs(data.tonalityPrefs);
    done.push(
      t('{{count}} tonality/capo choice(s)', { count: Object.keys(data.tonalityPrefs).length })
    );
  }

  if (selection.lineNotes && data.lineNotes) {
    if (replace) resetSongLineNotes();
    mergeSongLineNotes(data.lineNotes);
    done.push(
      t('{{count}} song(s) with line notes', { count: Object.keys(data.lineNotes).length })
    );
  }

  if (selection.setlists && data.setlists) {
    if (replace) resetLocalSetlists();
    const added = mergeImportedSetlists(data.setlists);
    done.push(t('{{count}} new setlist(s) (existing names skipped)', { count: added }));
  }

  if (selection.metronomePresets && data.metronomePresets) {
    if (replace) resetMetronomePresets();
    mergeMetronomePresets(data.metronomePresets);
    done.push(
      t('{{count}} metronome preset(s)', { count: Object.keys(data.metronomePresets).length })
    );
  }

  if (selection.chordPositions && data.chordPositions) {
    if (replace) resetSongChordPositions();
    mergeChordPositions(data.chordPositions);
    done.push(t('chord positions'));
  }

  if (selection.displayOverrides && data.displayOverrides) {
    if (replace) resetSongDisplayOverrides();
    mergeSongDisplayOverrides(data.displayOverrides);
    done.push(t('{{count}} song layout(s)', { count: Object.keys(data.displayOverrides).length }));
  }

  return done;
}
