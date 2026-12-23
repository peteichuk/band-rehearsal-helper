import { describe, expect, it } from 'vitest';
import {
  filterByGroup,
  filterByLanguages,
  songsInOrder,
  sortForDisplay,
  sortSetlistSongs,
} from '@/lib/songs/sortAndFilter';
import type { Song } from '@/types/song';

const song = (Name: string, rest: Partial<Song> = {}): Song => ({ Name, _rowIndex: 2, ...rest });
const names = (songs: Song[]) => songs.map(s => s.Name);

describe('sortForDisplay', () => {
  it('sorts by name, drops songs without a name, ignores the old pin columns', () => {
    const songs = [
      song('Delta', { PinedByDefault: true, SortingPriority: 1 } as Partial<Song>),
      song('Bravo'),
      song(''),
      song('Alpha'),
    ];
    expect(names(sortForDisplay(songs))).toEqual(['Alpha', 'Bravo', 'Delta']);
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

describe('songsInOrder', () => {
  const songs = [song('Alpha'), song('Bravo'), song('Charlie')];

  it('gives the songs in the order of the names and drops unknown names', () => {
    expect(names(songsInOrder(songs, ['Charlie', 'Gone', 'Alpha']))).toEqual(['Charlie', 'Alpha']);
  });
});
