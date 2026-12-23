import { describe, expect, it } from 'vitest';
import {
  filterByGroup,
  filterByLanguages,
  songsForNavigation,
  sortForDisplay,
  sortSetlistSongs,
} from '@/lib/songs/sortAndFilter';
import type { Song } from '@/types/song';

const song = (Name: string, rest: Partial<Song> = {}): Song => ({ Name, _rowIndex: 2, ...rest });
const names = (songs: Song[]) => songs.map(s => s.Name);

describe('sortForDisplay', () => {
  const songs = [
    song('Delta'),
    song('Charlie', { SortingPriority: 2 }),
    song('Bravo'),
    song('Alpha', { SortingPriority: 1 }),
    song('Echo', { SortingPriority: 1 }),
    song(''),
  ];

  it('sorts by name and drops songs without a name', () => {
    expect(names(sortForDisplay(songs))).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo']);
  });

  it('puts pinned songs first: by priority, then by name', () => {
    const pinned = new Set(['Delta', 'Charlie', 'Bravo', 'Echo']);
    expect(names(sortForDisplay(songs, pinned))).toEqual([
      'Echo',
      'Charlie',
      'Bravo',
      'Delta',
      'Alpha',
    ]);
  });
});

describe('sortSetlistSongs', () => {
  it('puts manual positions first, then sorts by name, and drops missing songs', () => {
    const songs = [song('Alpha'), song('Bravo'), song('Charlie'), song('Delta')];
    const entries = [
      { songName: 'Delta' },
      { songName: 'Charlie', customIndex: 1 },
      { songName: 'Gone', customIndex: 0 },
      { songName: 'Bravo', customIndex: 0 },
      { songName: 'Alpha' },
    ];
    expect(names(sortSetlistSongs(songs, entries))).toEqual(['Bravo', 'Charlie', 'Alpha', 'Delta']);
  });
});

describe('filterByGroup', () => {
  it('matches the sheet group or a local label', () => {
    const songs = [song('Alpha', { GroupBy: 'Fast' }), song('Bravo'), song('Charlie')];
    expect(names(filterByGroup(songs, 'Fast', { Bravo: ['Fast'] }))).toEqual(['Alpha', 'Bravo']);
  });
});

describe('filterByLanguages', () => {
  const songs = [
    song('Alpha', { Language: 'en' }),
    song('Bravo', { Language: 'uk' }),
    song('Charlie'),
  ];

  it.each([
    [[], ['Alpha', 'Bravo', 'Charlie']],
    [['uk'], ['Bravo']],
    [
      ['uk', 'en'],
      ['Alpha', 'Bravo'],
    ],
    [['de'], []],
  ])('keeps the songs for %j', (languages, expected) => {
    expect(names(filterByLanguages(songs, languages))).toEqual(expected);
  });
});

describe('songsForNavigation', () => {
  const songs = [song('Alpha'), song('Bravo')];

  it('uses favorites when there are some', () => {
    expect(names(songsForNavigation(songs, new Set(['Bravo']), new Set(['Alpha'])))).toEqual([
      'Bravo',
    ]);
  });

  it('uses pinned songs when there are no favorites', () => {
    expect(names(songsForNavigation(songs, new Set(), new Set(['Alpha'])))).toEqual(['Alpha']);
  });
});
