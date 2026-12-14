import { useQuery } from '@tanstack/react-query';
import { fetchSongs } from '@/lib/sheets/gviz';
import { readCachedSongs, writeCachedSongs } from '@/lib/sheets/songsCache';

export const SONGS_STALE_TIME = 5 * 60 * 1000;

export const songsQueryKey = (tableId: string | null) => ['songs', tableId] as const;

/** Loads a sheet and keeps the last good copy (songsCache). Also used by "Add sheet" to check a sheet before it opens. */
export async function fetchAndCacheSongs(tableId: string) {
  const data = await fetchSongs(tableId);
  writeCachedSongs(tableId, data);
  return data;
}

export function useSongsQuery(tableId: string | null) {
  return useQuery({
    queryKey: songsQueryKey(tableId),
    queryFn: () => fetchAndCacheSongs(tableId as string),
    enabled: !!tableId,
    staleTime: SONGS_STALE_TIME,
    // Last good copy from a previous launch (see songsCache.ts): shown at
    // once, and since its timestamp is passed along, React Query still
    // refetches it in the background whenever it's older than staleTime.
    initialData: () => (tableId ? readCachedSongs(tableId)?.data : undefined),
    initialDataUpdatedAt: () => (tableId ? readCachedSongs(tableId)?.savedAt : undefined),
  });
}
