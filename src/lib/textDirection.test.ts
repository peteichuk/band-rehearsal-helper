import { describe, expect, it } from 'vitest';
import { detectSongDirection, detectTextDirection, isolate } from '@/lib/textDirection';

describe('detectTextDirection', () => {
  it.each([
    ['Hebrew', 'שלום לכם', 'rtl'],
    ['Arabic', 'مرحبا بكم', 'rtl'],
    ['Latin', 'Amazing grace', 'ltr'],
    ['Cyrillic', 'Слава Тобі', 'ltr'],
    ['empty text', '', 'ltr'],
    ['digits only', '123 !?', 'ltr'],
    ['a tie', 'אב ab', 'ltr'],
    ['mostly Hebrew', 'שלום לכולם amen', 'rtl'],
    ['mostly Latin', 'amazing grace שלום', 'ltr'],
    ['Hebrew with vowel marks and more Latin', 'שָׁלוֹם abcdef', 'ltr'],
    ['Arabic digits and Latin', '١٢٣٤ abc', 'ltr'],
  ])('reads %s', (_, text, expected) => {
    expect(detectTextDirection(text)).toBe(expected);
  });
});

describe('detectSongDirection', () => {
  it('does not count chord lines', () => {
    expect(detectSongDirection('Am G F C Dm Em Am G\nשלום')).toBe('rtl');
  });

  it('gives ltr for a Latin song with chords', () => {
    expect(detectSongDirection('C G\nAmazing grace')).toBe('ltr');
  });
});

describe('isolate', () => {
  it.each([
    ['name', '\u2068name\u2069'],
    [null, '\u2068\u2069'],
    [undefined, '\u2068\u2069'],
  ])('wraps %s in isolate marks', (value, expected) => {
    expect(isolate(value)).toBe(expected);
  });
});
