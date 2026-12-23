import { beforeAll, describe, expect, it } from 'vitest';
import {
  findFretboardPosition,
  findFretboardPositions,
  getPianoChord,
  loadFretboardDb,
  parseChordSymbol,
  type FretboardDb,
  type FretboardPosition,
} from '@/lib/chords/chordDiagrams';

/** Standard guitar tuning, low E first, as pitch classes. */
const TUNING = [4, 9, 2, 7, 11, 4];

/** The pitch classes that a fingering sounds, lowest string first. */
function sounded(position: FretboardPosition): number[] {
  return position.frets.flatMap((fret, string) => {
    if (fret < 0) return [];
    const absolute = fret === 0 ? 0 : fret + position.baseFret - 1;
    return [(TUNING[string] + absolute) % 12];
  });
}

const sorted = (values: Iterable<number>) => [...new Set(values)].sort((a, b) => a - b);

let guitar: FretboardDb;
beforeAll(async () => {
  guitar = await loadFretboardDb('guitar');
});

describe('parseChordSymbol', () => {
  it.each([
    ['C', 0, '', null],
    ['F#m7', 6, 'm7', null],
    ['Bbsus4', 10, 'sus4', null],
    ['Hm', 11, 'm', null],
    ['D/F#', 2, '', 6],
    ['G/H', 7, '', 11],
    ['Cb', 11, '', null],
    ['B#', 0, '', null],
  ])('reads %s', (symbol, rootChroma, quality, bassChroma) => {
    expect(parseChordSymbol(symbol)).toEqual({ rootChroma, quality, bassChroma });
  });

  it.each(['', 'N.C.', 'x2', '|'])('returns null for "%s"', symbol => {
    expect(parseChordSymbol(symbol)).toBeNull();
  });
});

describe('findFretboardPositions', () => {
  it.each([
    ['C', [0, 4, 7]],
    ['Am', [9, 0, 4]],
    ['F#m', [6, 9, 1]],
    ['Gbm', [6, 9, 1]],
    ['C#', [1, 5, 8]],
    ['A#', [10, 2, 5]],
    ['H', [11, 3, 6]],
    ['Csus', [0, 5, 7]],
    ['C2', [0, 2, 7]],
    ['C4', [0, 5, 7]],
  ])('gives fingerings of %s that sound its notes', (symbol, notes) => {
    const positions = findFretboardPositions(guitar, symbol);
    expect(positions.length).toBeGreaterThan(0);
    for (const position of positions) expect(sorted(sounded(position))).toEqual(sorted(notes));
  });

  it('gives a 6/9 chord for C6/9, not a 6 chord', () => {
    const positions = findFretboardPositions(guitar, 'C6/9');
    expect(positions.length).toBeGreaterThan(0);
    // The ninth (D) must sound.
    for (const position of positions) expect(sounded(position)).toContain(2);
  });

  it.each([
    ['D/F#', 6],
    ['C/G', 7],
    ['Am/G', 7],
  ])('puts the bass note of %s on the lowest string', (symbol, bass) => {
    const positions = findFretboardPositions(guitar, symbol);
    expect(positions.length).toBeGreaterThan(0);
    for (const position of positions) expect(sounded(position)[0]).toBe(bass);
  });

  it('uses the plain chord when there is no slash shape', () => {
    expect(findFretboardPositions(guitar, 'Dm7/C')).toEqual(findFretboardPositions(guitar, 'Dm7'));
  });

  it.each(['Cxyz', 'N.C.', ''])('returns no fingering for "%s"', symbol => {
    expect(findFretboardPositions(guitar, symbol)).toEqual([]);
    expect(findFretboardPosition(guitar, symbol)).toBeNull();
  });

  it('returns the first fingering for an index that does not exist', () => {
    const positions = findFretboardPositions(guitar, 'C');
    expect(findFretboardPosition(guitar, 'C', 1)).toEqual(positions[1]);
    expect(findFretboardPosition(guitar, 'C', 99)).toEqual(positions[0]);
  });
});

describe('getPianoChord', () => {
  it.each([
    ['C', 0, [0, 4, 7]],
    ['Am', 9, [9, 0, 4]],
    ['G7', 7, [7, 11, 2, 5]],
    ['Bbmaj7', 10, [10, 2, 5, 9]],
    ['F#m', 6, [6, 9, 1]],
    ['H', 11, [11, 3, 6]],
    ['Hm', 11, [11, 2, 6]],
    ['D/F#', 2, [2, 6, 9]],
    ['Csus', 0, [0, 5, 7]],
    ['Cadd9', 0, [0, 4, 7, 2]],
    ['C6/9', 0, [0, 4, 7, 9, 2]],
    ['C2', 0, [0, 2, 7]],
    ['C4', 0, [0, 5, 7]],
  ])('gives the notes of %s', (symbol, rootChroma, notes) => {
    const chord = getPianoChord(symbol);
    expect(chord?.rootChroma).toBe(rootChroma);
    expect(sorted(chord?.chromas ?? [])).toEqual(sorted(notes));
  });

  it.each(['Cxyz', 'N.C.', ''])('returns null for "%s"', symbol => {
    expect(getPianoChord(symbol)).toBeNull();
  });
});

describe('more chord spellings in diagrams', () => {
  // [new spelling, known spelling, notes, notes that a guitar shape must have]
  const SPELLINGS: [string, string, number[], number[]][] = [
    ['CM7', 'Cmaj7', [0, 4, 7, 11], [4, 11]],
    ['Cmin', 'Cm', [0, 3, 7], [0, 3]],
    ['Cmin7', 'Cm7', [0, 3, 7, 10], [3, 10]],
    ['C-7', 'Cm7', [0, 3, 7, 10], [3, 10]],
    ['C+', 'Caug', [0, 4, 8], [4, 8]],
    ['C°', 'Cdim', [0, 3, 6], [3, 6]],
    ['C(add9)', 'Cadd9', [0, 2, 4, 7], [2, 4]],
    ['C7(b9)', 'C7b9', [0, 1, 4, 7, 10], [1, 4, 10]],
  ];

  it.each(SPELLINGS)('gives %s the guitar shapes of %s', (symbol, known, notes, required) => {
    const positions = findFretboardPositions(guitar, symbol);
    expect(positions.length).toBeGreaterThan(0);
    expect(positions).toEqual(findFretboardPositions(guitar, known));
    for (const position of positions) {
      const heard = sounded(position);
      expect(notes).toEqual(expect.arrayContaining(heard));
      expect(heard).toEqual(expect.arrayContaining(required));
    }
  });

  it('gives Amin/E a guitar shape with E on the lowest string', () => {
    const positions = findFretboardPositions(guitar, 'Amin/E');
    expect(positions.length).toBeGreaterThan(0);
    expect(positions).toEqual(findFretboardPositions(guitar, 'Am/E'));
    for (const position of positions) expect(sounded(position)[0]).toBe(4);
  });

  it('gives Cmin/G the plain Cm shapes, because there is no slash shape', () => {
    const positions = findFretboardPositions(guitar, 'Cmin/G');
    expect(positions.length).toBeGreaterThan(0);
    expect(positions).toEqual(findFretboardPositions(guitar, 'Cm'));
  });

  it.each(SPELLINGS)('gives %s the piano notes of %s', (symbol, _, notes) => {
    expect(sorted(getPianoChord(symbol)?.chromas ?? [])).toEqual(sorted(notes));
  });
});
