import { describe, expect, it } from 'vitest';
import { findMatchingLine, findWordSpan, queryWords, searchSongs } from '@/lib/songs/search';
import type { Song } from '@/types/song';

const song = (Name: string, rest: Partial<Song> = {}): Song => ({ Name, _rowIndex: 2, ...rest });
const names = (songs: Song[]) => songs.map(s => s.Name);

describe('searchSongs', () => {
  const target = song('Target', {
    GroupBy: 'Worship',
    Language: 'Ukrainian',
    Text: 'amazing grace how sweet',
  });
  const songs = [song('Other'), target];
  const context = (s: Song) =>
    s === target ? { tags: ['acoustic'], setlistNames: ['Sunday'] } : {};

  it.each([
    ['name', 'target'],
    ['label', 'acoustic'],
    ['group', 'worship'],
    ['setlist', 'sunday'],
    ['lyrics', 'sweet'],
    ['language', 'ukrainian'],
  ])('finds a song by its %s', (_, query) => {
    expect(names(searchSongs(songs, query, context))).toEqual(['Target']);
  });

  it.each([
    ['a missing letter', 'amazng'],
    ['an extra letter', 'amazzing'],
    ['a wrong letter', 'amaxing'],
    ['capitals and spaces', '  AMAZING  '],
  ])('accepts %s', (_, query) => {
    expect(names(searchSongs(songs, query))).toEqual(['Target']);
  });

  it.each([
    ['two typos', 'amzng'],
    ['one word that is absent', 'amazing elephant'],
    ['a typo in a word of 2 letters', 'hx'],
  ])('finds nothing with %s', (_, query) => {
    expect(searchSongs(songs, query)).toEqual([]);
  });

  it.each(['', '   ', 'a', 'z'])('returns the whole list for the query "%s"', query => {
    expect(names(searchSongs(songs, query))).toEqual(['Other', 'Target']);
  });

  it('ranks an exact match in the lyrics above a fuzzy match in the name', () => {
    const list = [song('Graze'), song('Second', { Text: 'grace' })];
    expect(names(searchSongs(list, 'grace'))).toEqual(['Second', 'Graze']);
  });

  it('ranks the full phrase above separate words', () => {
    const list = [song('Grace so amazing'), song('Second', { Text: 'amazing grace' })];
    expect(names(searchSongs(list, 'amazing grace'))).toEqual(['Second', 'Grace so amazing']);
  });

  it('ranks the name above the lyrics when the rest is equal', () => {
    const list = [song('First', { Text: 'grace' }), song('Grace')];
    expect(names(searchSongs(list, 'grace'))).toEqual(['Grace', 'First']);
  });

  it('keeps the input order of equal matches', () => {
    const list = [song('Grace B'), song('Grace A')];
    expect(names(searchSongs(list, 'grace'))).toEqual(['Grace B', 'Grace A']);
  });
});

describe('queryWords', () => {
  it.each([
    ['Amazing  Grace', ['amazing', 'grace']],
    ['amazing g', ['amazing']],
    ['я там', ['я', 'там']],
    ['grace grace', ['grace']],
    ['', []],
  ])('splits "%s"', (query, expected) => {
    expect(queryWords(query)).toEqual(expected);
  });
});

describe('findWordSpan', () => {
  it('gives the position of the match', () => {
    expect(findWordSpan('grace', 'amazing grace')).toEqual({ start: 8, end: 13 });
  });
});

describe('findMatchingLine', () => {
  it('returns the most exact line, without outer spaces', () => {
    expect(findMatchingLine('amazng grace\n  amazing grace  ', 'amazing grace')).toBe(
      'amazing grace'
    );
  });

  it.each([
    ['no line has all the words', 'amazing\ngrace', 'amazing grace'],
    ['the query is empty', 'amazing', ''],
    ['there is no text', undefined, 'amazing'],
  ])('returns null when %s', (_, text, query) => {
    expect(findMatchingLine(text, query)).toBeNull();
  });
});
