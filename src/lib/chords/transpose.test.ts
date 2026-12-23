import { describe, expect, it } from 'vitest';
import {
  formatChordNotation,
  getTransposeOptionForSteps,
  getTransposeOptions,
  transposeChord,
  wrapCapoSteps,
} from '@/lib/chords/transpose';

// Pitch classes from music theory. The tests do not use the tables of the source.
const PITCH: Record<string, number> = {
  C: 0,
  'B#': 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  F: 5,
  'E#': 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
  H: 11,
  Cb: 11,
};

describe('transposeChord', () => {
  it.each([
    ['C', 1, 'C#'],
    ['C', 2, 'D'],
    ['C', 7, 'G'],
    ['E', 1, 'F'],
    ['B', 1, 'C'],
    ['B', 2, 'C#'],
    ['C', -1, 'B'],
    ['C#', -2, 'B'],
    ['F', -1, 'E'],
    ['C', 14, 'D'],
    ['C', -13, 'B'],
    ['C', -25, 'B'],
  ])('moves %s by %i to %s', (chord, steps, expected) => {
    expect(transposeChord(chord, steps)).toBe(expected);
  });

  it.each([
    [1, 'C#', 'Db'],
    [3, 'D#', 'Eb'],
    [6, 'F#', 'Gb'],
    [8, 'G#', 'Ab'],
    [10, 'A#', 'Bb'],
  ])('spells C plus %i as %s or %s', (steps, sharp, flat) => {
    expect(transposeChord('C', steps, false)).toBe(sharp);
    expect(transposeChord('C', steps, true)).toBe(flat);
  });

  it.each([
    ['Cb', 'C'],
    ['Fb', 'F'],
    ['E#', 'F#'],
    ['B#', 'C#'],
    ['H', 'C'],
  ])('reads the enharmonic %s correctly (one step up gives %s)', (chord, expected) => {
    expect(transposeChord(chord, 1)).toBe(expected);
  });

  it.each([
    ['H', 'B'],
    ['Hm7', 'Bm7'],
    ['G/H', 'G/B'],
  ])('reads German %s as %s', (chord, expected) => {
    expect(transposeChord(chord, 0)).toBe(expected);
  });

  it.each(['C', 'C#', 'Db', 'Eb', 'A#', 'Bb', 'Bbm7', 'Cb', 'E#', 'Bb/D', 'F/A'])(
    'keeps the spelling of %s at 0 steps',
    chord => {
      expect(transposeChord(chord, 0, false)).toBe(chord);
      expect(transposeChord(chord, 0, true)).toBe(chord);
    }
  );

  it.each(Object.keys(PITCH))('keeps the pitch of %s at 12 steps', note => {
    expect(PITCH[transposeChord(note, 12)]).toBe(PITCH[note]);
    expect(PITCH[transposeChord(note, -12, true)]).toBe(PITCH[note]);
  });

  it.each([
    ['D/F#', 2, false, 'E/G#'],
    ['C/B', -1, false, 'B/A#'],
    ['C/E', 1, true, 'Db/F'],
    ['Am7/G', 3, false, 'Cm7/A#'],
  ])('moves both parts of the slash chord %s by %i', (chord, steps, useFlats, expected) => {
    expect(transposeChord(chord, steps, useFlats)).toBe(expected);
  });

  it.each(['m', 'm7', 'maj7', 'sus4', '7sus4', 'dim', 'aug', 'add9', 'm7b5', '7b9', '7#9', '6/9'])(
    'keeps the suffix %s',
    suffix => {
      expect(transposeChord(`C${suffix}`, 2)).toBe(`D${suffix}`);
    }
  );

  it.each(['', 'N.C.', 'x2', '|', 'intro', 'Hello', 'Amen', 'Bridge', 'Chorus', 'Dust'])(
    'returns the non-chord "%s" unchanged',
    text => {
      expect(transposeChord(text, 2)).toBe(text);
    }
  );

  it.each(Object.keys(PITCH))('returns %s to the same pitch after n and then -n steps', note => {
    for (let n = -24; n <= 24; n++) {
      for (const useFlats of [false, true]) {
        const back = transposeChord(transposeChord(note, n, useFlats), -n, useFlats);
        expect(PITCH[back], `${note} by ${n}`).toBe(PITCH[note]);
      }
    }
  });
});

describe('getTransposeOptions', () => {
  const originals = (tonality: string) =>
    getTransposeOptions(tonality).filter(option => option.isOriginal);

  it.each(['C', 'C#', 'Db', 'D', 'Eb', 'F', 'F#', 'Gb', 'Ab', 'Bb', 'B', 'H', 'Am', 'Ebm'])(
    'flags the original key %s once',
    tonality => {
      expect(originals(tonality)).toEqual([
        expect.objectContaining({ tonalityName: tonality, steps: 0 }),
      ]);
    }
  );

  it.each([
    ['Cb', 11],
    ['Fb', 4],
    ['E#', 5],
    ['B#', 0],
  ])('flags an enharmonic option for the original key %s', (tonality, pitch) => {
    const found = originals(tonality);
    expect(found).toHaveLength(1);
    expect(found[0].steps).toBe(0);
    expect(PITCH[found[0].tonalityName]).toBe(pitch);
  });

  it.each(['', 'xyz', 'am', ' Am'])('does not transpose for the tonality "%s"', tonality => {
    // TransposeControls selects the original option, or else the first one.
    const options = getTransposeOptions(tonality);
    const selected = options.find(option => option.isOriginal) ?? options[0];
    expect(selected.steps).toBe(0);
  });

  it.each(['am', ' Am'])('reads the tonality "%s" as Am', tonality => {
    expect(getTransposeOptions(tonality).find(option => option.isOriginal)?.tonalityName).toBe(
      'Am'
    );
  });

  it.each(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm'])(
    'uses flats in the key %s',
    tonality => {
      expect(originals(tonality)[0].useFlats).toBe(true);
    }
  );

  it.each(['G', 'D', 'A', 'E', 'B', 'F#', 'Em', 'Bm', 'F#m', 'C#m'])(
    'uses sharps in the key %s',
    tonality => {
      expect(originals(tonality)[0].useFlats).toBe(false);
    }
  );

  it.each(getTransposeOptions('G'))(
    'gives steps that lead from G to $tonalityName',
    ({ tonalityName, steps }) => {
      expect(wrapCapoSteps(PITCH.G + steps)).toBe(PITCH[tonalityName]);
    }
  );
});

describe('getTransposeOptionForSteps', () => {
  it.each(['C', 'Eb', 'Db', 'H', 'Am'])('returns the original key %s for capo 0', tonality => {
    expect(getTransposeOptionForSteps(tonality, 0)).toMatchObject({
      tonalityName: tonality,
      isOriginal: true,
    });
  });

  it.each([
    ['C', 2, 2],
    ['C', -2, 10],
    ['Eb', 14, 2],
    ['G', -12, 0],
  ])('from %s, %i steps gives an option %i semitones up', (tonality, steps, expected) => {
    expect(wrapCapoSteps(getTransposeOptionForSteps(tonality, steps).steps)).toBe(expected);
  });
});

describe('formatChordNotation', () => {
  it.each(['B', 'Bb', 'Bm7', 'G/B', 'C#'])('leaves %s unchanged in american notation', chord => {
    expect(formatChordNotation(chord, 'american')).toBe(chord);
  });

  it.each([
    ['B', 'H'],
    ['Bb', 'B'],
    ['A#', 'B'],
    ['Bm7', 'Hm7'],
    ['Bbmaj7', 'Bmaj7'],
    ['G/B', 'G/H'],
    ['Bb/D', 'B/D'],
    ['C', 'C'],
    ['N.C.', 'N.C.'],
  ])('writes %s as %s in german notation', (chord, expected) => {
    expect(formatChordNotation(chord, 'german')).toBe(expected);
  });
});

describe('the enharmonic twin of the original key', () => {
  it.each([
    ['Eb', 'D#', 'Eb', 'D#'],
    ['C#', 'Db', 'C#', 'Db'],
    ['F#m', 'Gbm', 'F#m', 'Gbm'],
  ])('respells the chords when %s is shown as %s', (original, twin, chord, expected) => {
    const option = getTransposeOptions(original).find(o => o.tonalityName === twin)!;
    expect(transposeChord(chord, option.steps, option.useFlats)).toBe(expected);
  });
});

describe('more chord spellings in transposition', () => {
  it.each([
    ['CM7', 2, false, 'DM7'],
    ['Cmin', 2, false, 'Dmin'],
    ['Cmin7', 1, true, 'Dbmin7'],
    ['C-7', 2, false, 'D-7'],
    ['C+', 2, false, 'D+'],
    ['C°', 2, false, 'D°'],
    ['C(add9)', 2, false, 'D(add9)'],
    ['C7(b9)', 2, false, 'D7(b9)'],
    ['Cmin7/Bb', 2, false, 'Dmin7/C'],
    ['HM7', 1, false, 'CM7'],
  ])('moves %s by %i and keeps the suffix', (chord, steps, useFlats, expected) => {
    expect(transposeChord(chord, steps, useFlats)).toBe(expected);
  });

  it.each([
    ['Bbmin7', 'Bbmin7'],
    ['A#°', 'A#°'],
    ['Db(add9)', 'Db(add9)'],
    ['C-7/Bb', 'C-7/Bb'],
    ['HM7', 'BM7'],
    ['Hmin', 'Bmin'],
  ])('at 0 steps writes %s as %s', (chord, expected) => {
    expect(transposeChord(chord, 0)).toBe(expected);
  });

  it.each(['CM', 'C-', 'C++', 'C(hello)', 'Admin'])('returns the text "%s" unchanged', text => {
    expect(transposeChord(text, 2)).toBe(text);
  });

  it.each([
    ['Bmin7', 'Hmin7'],
    ['Bb-7', 'B-7'],
    ['BM7', 'HM7'],
    ['B(add9)', 'H(add9)'],
    ['Bb7(b9)', 'B7(b9)'],
  ])('writes %s as %s in german notation', (chord, expected) => {
    expect(formatChordNotation(chord, 'german')).toBe(expected);
  });
});
