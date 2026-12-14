/**
 * Saved sheets: the Google Sheets the user opened on this device, each with
 * a name the user chooses. The list is global (not per sheet). The data of
 * each sheet is in its own storage scope (see storageScope.ts).
 */

const STORAGE_KEY = 'savedSheets';

export interface SavedSheet {
  /** The Google Sheet ID (`tableId`). */
  id: string;
  /** The name the user gave. Empty: the UI shows "Untitled sheet". */
  name: string;
  addedAt: number;
  lastOpenedAt: number;
}

type Listener = () => void;
type Store = Record<string, SavedSheet>; // sheet id -> sheet

/** First start after the update: make entries for the sheets in the songs cache. */
function entriesFromSongsCache(): Store {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem('songsCache') ?? '[]');
    if (!Array.isArray(parsed)) return {};
    const store: Store = {};
    for (const entry of parsed as Array<{ tableId?: unknown; savedAt?: unknown }>) {
      if (typeof entry.tableId !== 'string') continue;
      const time = typeof entry.savedAt === 'number' ? entry.savedAt : Date.now();
      store[entry.tableId] = { id: entry.tableId, name: '', addedAt: time, lastOpenedAt: time };
    }
    return store;
  } catch {
    return {};
  }
}

function loadFromStorage(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Store;
    const migrated = entriesFromSongsCache();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    return migrated;
  } catch {
    return {};
  }
}

let store = loadFromStorage();
const listeners = new Set<Listener>();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore (e.g. storage disabled/full)
  }
  listeners.forEach(listener => listener());
}

function cleanName(name: string): string {
  return name.replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Names typed in "Add sheet" for sheets that are still loading. The sheet is
 * saved only after it loads (see `markSheetOpened`), so a wrong ID adds no
 * entry; the name waits here until then.
 */
const pendingNames = new Map<string, string>();

export function setPendingSheetName(id: string, name: string) {
  const clean = cleanName(name);
  if (clean) pendingNames.set(id, clean);
  else pendingNames.delete(id);
}

/** Adds the sheet if it is new, and records that it was opened now. */
export function markSheetOpened(id: string) {
  const existing = store[id];
  const pendingName = pendingNames.get(id);
  pendingNames.delete(id);
  const now = Date.now();
  store = {
    ...store,
    [id]: existing
      ? { ...existing, name: pendingName ?? existing.name, lastOpenedAt: now }
      : { id, name: pendingName ?? '', addedAt: now, lastOpenedAt: now },
  };
  persist();
}

export function renameSavedSheet(id: string, name: string) {
  const existing = store[id];
  if (!existing) return;
  store = { ...store, [id]: { ...existing, name: cleanName(name) } };
  persist();
}

/** Removes the sheet from the list. Its data stays unless the caller also deletes the scope. */
export function removeSavedSheet(id: string) {
  if (!(id in store)) return;
  const next = { ...store };
  delete next[id];
  store = next;
  persist();
}

/** Adds sheets from a backup file. A sheet that is already in the list keeps its name if it has one. */
export function mergeSavedSheets(incoming: Array<{ id: string; name: string }>) {
  const now = Date.now();
  const next = { ...store };
  for (const sheet of incoming) {
    const existing = next[sheet.id];
    next[sheet.id] = existing
      ? { ...existing, name: existing.name || cleanName(sheet.name) }
      : { id: sheet.id, name: cleanName(sheet.name), addedAt: now, lastOpenedAt: 0 };
  }
  store = next;
  persist();
}

/** Most recently opened first. */
export function sortSavedSheets(all: SavedSheet[]): SavedSheet[] {
  return [...all].sort((a, b) => b.lastOpenedAt - a.lastOpenedAt);
}

export function getSavedSheet(id: string | null): SavedSheet | undefined {
  return id ? store[id] : undefined;
}

export function getAllSavedSheets(): SavedSheet[] {
  return Object.values(store);
}

export function subscribeSavedSheets(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSavedSheetsSnapshot(): Store {
  return store;
}
