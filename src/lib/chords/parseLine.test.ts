import { describe, expect, it } from 'vitest';
import {
  isChordLine,
  isPureChordLine,
  pairChordsWithLyric,
  splitIntoSections,
  splitLineIntoSegments,
} from '@/lib/chords/parseLine';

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

describe('isPureChordLine', () => {
  it.each(['Am  G/B  (C7(b9)  G)', '   E', '( Am )'])('is true for "%s"', line => {
    expect(isPureChordLine(line)).toBe(true);
  });

  it.each(['A hard day', 'Am you', '', '   ', '()'])('is false for "%s"', line => {
    expect(isPureChordLine(line)).toBe(false);
  });
});

describe('pairChordsWithLyric', () => {
  const equal = (text: string) => text.length * 8;
  const narrowSpaces = (text: string) =>
    [...text].reduce((width, char) => width + (char === ' ' ? 4 : 8), 0);

  const pair = (chords: string, lyric: string, measure = equal) =>
    pairChordsWithLyric(chords, lyric, measure);
  const atoms = (chords: string, lyric: string, measure = equal) =>
    pair(chords, lyric, measure).flatMap(word =>
      word.map(atom => ({
        chords: atom.chords.map(token => token.map(part => part.value).join('')),
        text: atom.text.map(part => part.value).join(''),
      }))
    );
  const under = (chord: string, list: ReturnType<typeof atoms>) =>
    list.find(atom => atom.chords.includes(chord))?.text;

  it('puts a chord at its column when all characters have one width', () => {
    expect(atoms('C     G', 'Hello world')).toEqual([
      { chords: ['C'], text: 'Hello ' },
      { chords: ['G'], text: 'world' },
    ]);
  });

  it('follows the width of the text, not the count of characters', () => {
    const list = atoms(`E${' '.repeat(31)}B`, 'Happy birthday to you', narrowSpaces);
    expect(under('B', list)).toBe('you');
  });

  it('keeps chords after the end of the lyric apart and in order', () => {
    const list = atoms('C          F   G', 'Hi');
    expect(list.map(atom => atom.chords)).toEqual([['C'], ['F'], ['G']]);
    expect(list.map(atom => atom.text)).toEqual(['Hi', '', '']);
    // Each one is a word of its own, so the row can wrap between them.
    expect(pair('C          F   G', 'Hi')).toHaveLength(3);
  });

  it('returns all the lyric and all the chords in order', () => {
    const list = atoms('Am   F  C    G', 'one two three');
    expect(list.map(atom => atom.text).join('')).toBe('one two three');
    expect(list.flatMap(atom => atom.chords)).toEqual(['Am', 'F', 'C', 'G']);
  });

  it('keeps parentheses as text around the chord', () => {
    const [word] = pair('(C7(b9)  G)', 'la la la la');
    expect(word[0].chords[0]).toEqual([
      { type: 'text', value: '(' },
      { type: 'chord', value: 'C7(b9)' },
    ]);
  });

  it('keeps the parts of one word together', () => {
    const words = pair('C   G', 'sunshine day');
    expect(words.map(word => word.map(atom => atom.text.map(p => p.value).join('')))).toEqual([
      ['suns', 'hine '],
      ['day'],
    ]);
  });

  it('does not cut a chord word of the lyric line', () => {
    const list = atoms('C  G', 'Em7 go');
    expect(list.map(atom => atom.text).join('|')).toContain('Em7');
  });

  it('moves a chord from a space to the next word, so it does not push words apart', () => {
    const list = atoms('  C', 'my dear');
    expect(under('C', list)).toBe('dear');
  });

  it('lets a line without spaces wrap between its Japanese characters', () => {
    const words = pair('C', 'さくらさく');
    expect(words).toHaveLength(5);
  });

  it.each(['مرحبا', 'क्षमा', 'আমার'])('does not cut the word "%s"', word => {
    const list = atoms('  C', word);
    expect(list).toEqual([{ chords: ['C'], text: word }]);
  });
});
