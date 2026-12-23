/**
 * Storage scopes: each saved Google Sheet keeps its own per-song data
 * (wishlist, labels, setlists, tonality, line notes, metronome
 * presets, per-song chord positions, per-song display overrides).
 *
 * A per-song store reads and writes `scopedKey('localFavorites')` instead of
 * the bare key, and registers a reload function with
 * `registerScopedStore()`. `setActiveScope()` calls every reload function, so
 * the stores show the data of the new sheet. No store imports another store.
 *
 * Global data (app preferences, audio device, global chord positions, the
 * songs cache, the saved-sheets list) does not use a scope.
 */

/** Base keys of the per-song stores. The scoped key is `<base>::<scope>`. */
export const SCOPED_STORAGE_KEYS = [
  'localFavorites',
  'localGroups',
  'localSetlists',
  'songTonalityPrefs',
  'songLineNotes',
  'metronomePresets',
  'chordPositionsBySong',
  'songDisplayOverrides',
] as const;

/** Keys of removed features. Nothing reads them; they go away with the data of their sheet. */
const RETIRED_SCOPED_STORAGE_KEYS = ['localPinOverrides'];

export type ScopedStorageKey = (typeof SCOPED_STORAGE_KEYS)[number];

/** The scope for data with no known sheet (no `tableId` in the URL). */
export const UNASSIGNED_SCOPE = 'sheet:unassigned';

/** Set once the unscoped data of an older version was copied into a scope. */
const MIGRATION_FLAG_KEY = 'storageScopeVersion';
/** The key of `localSetlists` before it was renamed. */
const LEGACY_SETLISTS_KEY = 'localAlbums';

type Listener = () => void;

export function sheetScope(tableId: string | null | undefined): string {
  return tableId ? `sheet:${tableId}` : UNASSIGNED_SCOPE;
}

/** The `tableId` of a scope, or null for the unassigned scope. */
export function tableIdOfScope(scope: string): string | null {
  if (scope === UNASSIGNED_SCOPE || !scope.startsWith('sheet:')) return null;
  return scope.slice('sheet:'.length);
}

/** `tableId` from the hash URL (`#/song/x?tableId=…`) at start-up, before the router runs. */
function tableIdFromLocation(): string | null {
  try {
    const hash = window.location.hash;
    const queryStart = hash.indexOf('?');
    if (queryStart === -1) return null;
    return new URLSearchParams(hash.slice(queryStart + 1)).get('tableId');
  } catch {
    return null;
  }
}

/** The sheets in the songs cache (the sheets the user opened recently). */
function cachedTableIds(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem('songsCache') ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(entry => (entry as { tableId?: unknown }).tableId)
      .filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

/**
 * One-time copy of the data of an older version (unscoped keys) into the
 * scope of every sheet the user used: the sheet in the URL and each sheet in
 * the songs cache. Before this version all sheets showed the same data, so
 * each sheet keeps showing it, and no data is hidden in one sheet only. With
 * no `tableId` in the URL, the unassigned scope also gets a copy. The old
 * keys stay as a backup for one release.
 */
function migrateUnscopedData(targetScopes: string[]) {
  try {
    if (localStorage.getItem(MIGRATION_FLAG_KEY)) return;
    for (const base of SCOPED_STORAGE_KEYS) {
      const legacy =
        localStorage.getItem(base) ??
        (base === 'localSetlists' ? localStorage.getItem(LEGACY_SETLISTS_KEY) : null);
      if (legacy === null) continue;
      for (const scope of targetScopes) {
        const target = `${base}::${scope}`;
        if (localStorage.getItem(target) === null) localStorage.setItem(target, legacy);
      }
    }
    localStorage.setItem(MIGRATION_FLAG_KEY, '1');
  } catch {
    // Storage disabled or full: the stores start empty, the same as before.
  }
}

let activeScope = sheetScope(tableIdFromLocation());
migrateUnscopedData(
  Array.from(new Set([activeScope, ...cachedTableIds().map(id => sheetScope(id))]))
);

const reloaders = new Set<() => void>();
const listeners = new Set<Listener>();

export function scopedKey(base: ScopedStorageKey, scope: string = activeScope): string {
  return `${base}::${scope}`;
}

export function getActiveScope(): string {
  return activeScope;
}

/** A per-song store calls this once, at module load, with a function that re-reads its data. */
export function registerScopedStore(reload: () => void) {
  reloaders.add(reload);
}

export function setActiveScope(scope: string) {
  if (scope === activeScope) return;
  activeScope = scope;
  reloaders.forEach(reload => reload());
  listeners.forEach(listener => listener());
}

/**
 * Runs `fn` with `scope` active, then goes back to the scope that was active
 * before. Use it to read or write the data of a sheet that is not open (copy
 * settings between sheets, import of a backup with many sheets).
 */
export function withScope<T>(scope: string, fn: () => T): T {
  const previous = activeScope;
  if (scope === previous) return fn();
  setActiveScope(scope);
  try {
    return fn();
  } finally {
    setActiveScope(previous);
  }
}

/** True when the scope has any stored per-song data. */
export function scopeHasData(scope: string): boolean {
  try {
    return SCOPED_STORAGE_KEYS.some(base => {
      const raw = localStorage.getItem(scopedKey(base, scope));
      return raw !== null && raw !== '{}' && raw !== '[]';
    });
  } catch {
    return false;
  }
}

/** Deletes every per-song key of a scope (Settings → Sheets → Remove, "also delete its data"). */
export function deleteScopeData(scope: string) {
  try {
    for (const base of [...SCOPED_STORAGE_KEYS, ...RETIRED_SCOPED_STORAGE_KEYS]) {
      localStorage.removeItem(`${base}::${scope}`);
    }
  } catch {
    // ignore (storage disabled)
  }
  if (scope === activeScope) {
    reloaders.forEach(reload => reload());
    listeners.forEach(listener => listener());
  }
}

export function subscribeActiveScope(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
