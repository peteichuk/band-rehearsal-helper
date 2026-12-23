import { isChordLine } from '@/lib/chords/parseLine';
import type { TextDirection } from '@/lib/locale';

// Letters only: vowel marks and Arabic digits do not count.
const RTL_LETTER = /(?=\p{L})[\p{Script=Hebrew}\p{Script=Arabic}]/gu;
const ANY_LETTER = /\p{L}/gu;

/** 'rtl' when the text has more Hebrew and Arabic letters than other letters. */
export function detectTextDirection(text: string): TextDirection {
  const rtl = text.match(RTL_LETTER)?.length ?? 0;
  const all = text.match(ANY_LETTER)?.length ?? 0;
  return rtl > all - rtl ? 'rtl' : 'ltr';
}

/**
 * Direction of a song text. Chord lines do not count: their letters are Latin
 * in every language. The whole song has one direction, because a chord line and
 * the lyric line below it must have the same one to stay aligned.
 */
export function detectSongDirection(text: string): TextDirection {
  return detectTextDirection(
    text
      .split('\n')
      .filter(line => !isChordLine(line))
      .join('\n')
  );
}

/**
 * Isolates a user value inside a translated string (FSI … PDI), so its own
 * direction does not reorder the text around it. For strings only: in JSX,
 * use `<bdi>`.
 */
export function isolate(value: string | null | undefined): string {
  return `\u2068${value ?? ''}\u2069`;
}
