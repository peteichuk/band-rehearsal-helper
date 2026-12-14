import type { SheetData } from '@/types/song';

/**
 * Last successfully loaded copy of each sheet, so a cold start renders the
 * song list instantly (React Query `initialData`) and refreshes it in the
 * background — instead of a blank wait on the network every launch, which
 * on rehearsal-room Wi-Fi can be seconds.
 *
 * This is a plain cache of sheet data, not per-device user state: it's
 * always safe to lose (the next fetch just rebuilds it), so it's not a
 * Settings category and isn't part of the backup file. Kept to the few most
 * recently opened sheets so it can't creep toward the localStorage quota.
 */
const STORAGE_KEY = 'songsCache';
// Saved sheets (savedSheets.ts) make switching between sheets common, so keep more.
const MAX_SHEETS = 6;

interface CacheEntry {
  tableId: string;
  savedAt: number;
  data: SheetData;
}

function readAll(): CacheEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as CacheEntry[]) : [];
  } catch {
    return [];
  }
}

export function readCachedSongs(tableId: string): CacheEntry | undefined {
  const entry = readAll().find(candidate => candidate.tableId === tableId);
  return entry && Array.isArray(entry.data?.songs) ? entry : undefined;
}

export function writeCachedSongs(tableId: string, data: SheetData) {
  const rest = readAll().filter(entry => entry.tableId !== tableId);
  const next = [{ tableId, savedAt: Date.now(), data }, ...rest].slice(0, MAX_SHEETS);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Quota exceeded (a huge sheet) — retry with just this one sheet, and
    // give up quietly if even that doesn't fit: it's only a speed-up.
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, 1)));
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
}
