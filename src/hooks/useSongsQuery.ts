import { useQuery } from '@tanstack/react-query';
import { fetchSongs } from '@/lib/sheets/gviz';
import { readCachedSongs, writeCachedSongs } from '@/lib/sheets/songsCache';

export function useSongsQuery(tableId: string | null) {
  return useQuery({
    queryKey: ['songs', tableId],
    queryFn: async () => {
      const data = await fetchSongs(tableId as string);
      writeCachedSongs(tableId as string, data);
      return data;
    },
    enabled: !!tableId,
    staleTime: 5 * 60 * 1000,
    // Last good copy from a previous launch (see songsCache.ts): shown at
    // once, and since its timestamp is passed along, React Query still
    // refetches it in the background whenever it's older than staleTime.
    initialData: () => (tableId ? readCachedSongs(tableId)?.data : undefined),
    initialDataUpdatedAt: () => (tableId ? readCachedSongs(tableId)?.savedAt : undefined),
  });
}
