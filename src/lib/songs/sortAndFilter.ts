import type { Song } from '@/types/song';
import type { SetlistSongEntry } from '@/lib/localSetlists';

/** The songs with a name, A to Z. */
export function sortForDisplay(songs: Song[]): Song[] {
  return songs.filter(song => song.Name).sort((a, b) => a.Name.localeCompare(b.Name));
}

/** The songs in the order of `names`. Names that are not in `songs` are dropped. */
export function songsInOrder(songs: Song[], names: string[]): Song[] {
  const byName = new Map(songs.map(song => [song.Name, song]));
  return names.map(name => byName.get(name)).filter((song): song is Song => Boolean(song));
}

/** Matches the sheet's `GroupBy` column OR any locally-added custom group for that song. */
export function filterByGroup(
  songs: Song[],
  group: string,
  localGroups: Record<string, string[]> = {}
): Song[] {
  return songs.filter(
    song => song.GroupBy === group || (localGroups[song.Name] ?? []).includes(group)
  );
}

/** Multi-select: keeps songs whose Language is one of the selected ones (no selection = no filtering). */
export function filterByLanguages(songs: Song[], languages: string[]): Song[] {
  if (languages.length === 0) return songs;
  return songs.filter(song => song.Language != null && languages.includes(song.Language));
}

/**
 * Order for songs inside a setlist: entries with an explicit `customIndex`
 * (set by dragging or typing a position) come first, sorted by it; every
 * other song in the setlist follows, alphabetically. Sparse by design — most
 * songs never get a customIndex at all. Songs no longer present in `songs`
 * (e.g. removed from the sheet) are dropped.
 */
export function sortSetlistSongs(songs: Song[], entries: SetlistSongEntry[]): Song[] {
  const byName = new Map(songs.map(song => [song.Name, song]));
  const present = entries
    .map(entry => ({ entry, song: byName.get(entry.songName) }))
    .filter((x): x is { entry: SetlistSongEntry; song: Song } => Boolean(x.song));

  const withIndex = present.filter(x => x.entry.customIndex != null);
  const withoutIndex = present.filter(x => x.entry.customIndex == null);

  withIndex.sort((a, b) => Number(a.entry.customIndex) - Number(b.entry.customIndex));
  withoutIndex.sort((a, b) => a.song.Name.localeCompare(b.song.Name));

  return [...withIndex, ...withoutIndex].map(x => x.song);
}
