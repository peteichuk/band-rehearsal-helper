import { describe, expect, it } from 'vitest';
import { isChordLine, splitIntoSections, splitLineIntoSegments } from '@/lib/chords/parseLine';

const chordsOf = (line: string) =>
  splitLineIntoSegments(line)
    .filter(segment => segment.type === 'chord')
    .map(segment => segment.value);

describe('splitLineIntoSegments', () => {
  it.each([
    ['C G Am F', ['C', 'G', 'Am', 'F']],
    ['  Em7     Cmaj7   D  ', ['Em7', 'Cmaj7', 'D']],
    ['D/F# G/B Bbm7/Ab', ['D/F#', 'G/B', 'Bbm7/Ab']],
    ['E7sus4 Asus Cmaj9 Bdim Faug', ['E7sus4', 'Asus', 'Cmaj9', 'Bdim', 'Faug']],
    ['H Hm7', ['H', 'Hm7']],
    ['Intro: C G', ['C', 'G']],
    ['| C | G |', ['C', 'G']],
    ['C - G', ['C', 'G']],
    ['Cadd9 G', ['Cadd9', 'G']],
    ['Am7b5 D7b9 Gm', ['Am7b5', 'D7b9', 'Gm']],
    ['C7#9 F', ['C7#9', 'F']],
    ['(Am) F', ['Am', 'F']],
    ['(C G)', ['C', 'G']],
    ['C6/9 D6/9/A', ['C6/9', 'D6/9/A']],
  ])('finds the chords in "%s"', (line, expected) => {
    expect(chordsOf(line)).toEqual(expected);
    expect(isChordLine(line)).toBe(true);
  });

  it.each([
    '',
    'Hello world',
    'Bridge over troubled water',
    'Слава Тобі',
    'שלום לכם',
    'A) first verse',
    'B) second verse',
  ])('finds no chord in "%s"', line => {
    expect(chordsOf(line)).toEqual([]);
    expect(isChordLine(line)).toBe(false);
  });

  it.each(['C G Am F', '  Em7   D  ', '(Am) F | G', 'Intro: C', 'Hello world'])(
    'keeps every character of "%s"',
    line => {
      expect(
        splitLineIntoSegments(line)
          .map(segment => segment.value)
          .join('')
      ).toBe(line);
    }
  );

  it('gives the same answer when it reads a line twice', () => {
    expect(isChordLine('C G')).toBe(true);
    expect(isChordLine('C G')).toBe(true);
    expect(chordsOf('C G')).toEqual(chordsOf('C G'));
  });
});

describe('splitIntoSections', () => {
  it('splits on blank lines and reads the titles', () => {
    const text = '\n[Verse 1]\nC G\nfirst line\n\n  \nChorus:\nF C\n\nno title here\n';
    expect(splitIntoSections(text)).toEqual([
      { title: '[Verse 1]', lines: ['C G', 'first line'] },
      { title: 'Chorus:', lines: ['F C'] },
      { title: null, lines: ['no title here'] },
    ]);
  });
});

describe('more chord spellings in a line', () => {
  it.each(['CM7', 'Cmin', 'Cmin7', 'C-7', 'C+', 'C°', 'C(add9)', 'C7(b9)'])('finds %s', chord => {
    expect(chordsOf(`${chord} G`)).toEqual([chord, 'G']);
    expect(chordsOf(`G ${chord}`)).toEqual(['G', chord]);
    expect(isChordLine(chord)).toBe(true);
  });

  it.each(['F#min7', 'Ebmin', 'Bb-7', 'F#+', 'Bb°', 'HM7', 'H7(b9)'])(
    'finds %s with an accidental or German H',
    chord => {
      expect(chordsOf(`${chord} G`)).toEqual([chord, 'G']);
    }
  );

  it.each([
    ['Cmin7/Bb', ['Cmin7/Bb']],
    ['C-7/G', ['C-7/G']],
    ['C(add9)/E', ['C(add9)/E']],
    ['(Cmin)', ['Cmin']],
    ['(C+)', ['C+']],
    ['(C(add9))', ['C(add9)']],
    ['(C7(b9)) G', ['C7(b9)', 'G']],
    ['(Cmin C°)', ['Cmin', 'C°']],
    ['(C7(b9) G)', ['C7(b9)', 'G']],
  ])('finds the chords in the slash or bracket line "%s"', (line, expected) => {
    expect(chordsOf(line)).toEqual(expected);
    expect(
      splitLineIntoSegments(line)
        .map(segment => segment.value)
        .join('')
    ).toBe(line);
  });

  it.each([
    'CM',
    'AM',
    'PM',
    'Meet at 10 AM',
    'A- men',
    'E- ven',
    'C-',
    'Admin',
    'Amen',
    'E-mail',
    'C++',
    'C+1',
    '20 °C',
    'C(hello)',
    'C()',
    'A) куплет',
  ])('finds no chord in the text "%s"', line => {
    expect(chordsOf(line)).toEqual([]);
    expect(isChordLine(line)).toBe(false);
  });
});
