import type { PinOverrides } from '@/lib/localPins';
import type { LocalGroups } from '@/lib/localGroups';
import type { MetronomePreset } from '@/lib/metronomePresets';
import type { ChordPositionsBackup } from '@/lib/chordPositions';
import type { SetlistSongEntry } from '@/lib/localSetlists';
import type { BackupAppPreferences } from '@/lib/appPreferences';
import type {
  Orientation,
  OrientationDisplayConfig,
  SongDisplayOverrides,
} from '@/lib/songDisplayConfig';

export type AppearanceDefaults = Record<Orientation, OrientationDisplayConfig>;
export type ExportedSetlist = { name: string; songs: SetlistSongEntry[] };

/**
 * The shared shape for both the all-songs Settings → Backup export and a
 * single song's own export (`songSettingsTransfer.ts`) — a per-song file is
 * just this same format with every per-song `Record<songName, …>` field
 * filtered down to one key, so either kind of file imports cleanly through
 * either flow.
 */
export interface ExportedSettings {
  /**
   * 2: one set of per-song data. 3: adds `displayOverrides`, the sheet the
   * data came from (`sheet`) or the data of every saved sheet (`sheets`).
   * Import accepts both.
   */
  version: 2 | 3;
  /** The sheet the per-song data of this file belongs to (version 3, one sheet). */
  sheet?: { id: string; name: string };
  /** The data of every saved sheet (version 3, "All saved sheets"). Then the top-level per-song fields are empty. */
  sheets?: ExportedSheet[];
  displayOverrides?: SongDisplayOverrides;
  exportedAt: string;
  favorites?: string[];
  pinOverrides?: PinOverrides;
  customGroups?: LocalGroups;
  tonalityPrefs?: Record<string, string>;
  lineNotes?: Record<string, Record<string, string>>;
  setlists?: ExportedSetlist[];
  appearanceDefaults?: AppearanceDefaults;
  appPreferences?: Partial<BackupAppPreferences>;
  metronomePresets?: Record<string, MetronomePreset>;
  chordPositions?: Partial<ChordPositionsBackup>;
}

/** The per-song fields of `ExportedSettings`: the data that belongs to one sheet. */
export type ExportedSheetData = Pick<
  ExportedSettings,
  | 'favorites'
  | 'pinOverrides'
  | 'customGroups'
  | 'tonalityPrefs'
  | 'lineNotes'
  | 'setlists'
  | 'metronomePresets'
  | 'chordPositions'
  | 'displayOverrides'
>;

export interface ExportedSheet {
  id: string;
  name: string;
  data: ExportedSheetData;
}
