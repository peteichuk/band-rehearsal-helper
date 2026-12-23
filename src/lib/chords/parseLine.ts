import { CHORD_SUFFIX } from '@/lib/chords/chordSyntax';

const CHORD = `[A-GH][#b]?${CHORD_SUFFIX}`;
// A chord stands between spaces or line ends. Parentheses around it are text.
const CHORD_SOURCE = `(^\\(?|\\s\\(?)(${CHORD}(?:\\/${CHORD})*)(?=\\)?(?:\\s|$))`;

const CHORD_PATTERN = new RegExp(CHORD_SOURCE, 'g');

export type LineSegment = { type: 'text'; value: string } | { type: 'chord'; value: string };

/** Splits a single lyrics/chords line into alternating text and chord segments. */
export function splitLineIntoSegments(line: string): LineSegment[] {
  const segments: LineSegment[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(CHORD_PATTERN)) {
    const [full, leading, chord] = match;
    const matchStart = match.index ?? 0;
    // "A)" is a list marker: a ")" counts only when a "(" is still open.
    const before = line.slice(0, matchStart + leading.length);
    const isOpen = before.split('(').length > before.split(')').length;
    if (line[matchStart + full.length] === ')' && !isOpen) continue;

    const textBefore = line.slice(lastIndex, matchStart) + leading;
    if (textBefore) segments.push({ type: 'text', value: textBefore });

    segments.push({ type: 'chord', value: chord });
    lastIndex = matchStart + full.length;
  }

  const rest = line.slice(lastIndex);
  if (rest) segments.push({ type: 'text', value: rest });

  return segments;
}

export function isChordLine(line: string): boolean {
  return splitLineIntoSegments(line).some(segment => segment.type === 'chord');
}

/** A line of chords: the rest is only spaces and parentheses. */
export function isPureChordLine(line: string): boolean {
  const segments = splitLineIntoSegments(line);
  return (
    segments.some(segment => segment.type === 'chord') &&
    segments.every(segment => segment.type === 'chord' || /^[\s()]*$/.test(segment.value))
  );
}

export interface PairAtom {
  /** The words of the chord line that start at this atom, in order. */
  chords: LineSegment[][];
  /** The part of the lyric line under them. */
  text: LineSegment[];
}

// A browser does not join the letters of these scripts across two boxes.
const JOINED_SCRIPT = /[\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Bengali}]/u;
// These scripts have no spaces: a line can wrap before each character.
const UNSPACED_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

/** The segments of a line between two string indexes. */
function sliceSegments(segments: LineSegment[], start: number, end: number): LineSegment[] {
  const slice: LineSegment[] = [];
  let offset = 0;
  for (const { type, value } of segments) {
    const part = value.slice(Math.max(0, start - offset), Math.max(0, end - offset));
    if (part) slice.push({ type, value: part });
    offset += value.length;
  }
  return slice;
}

/** The index of the lyric character that starts nearest to the position `x`. */
function nearestIndex(lyric: string, x: number, measure: (text: string) => number): number {
  let best = 0;
  let distance = x;
  for (let index = 1; index <= lyric.length; index++) {
    const next = Math.abs(measure(lyric.slice(0, index)) - x);
    if (next < distance) {
      best = index;
      distance = next;
    }
  }
  // A chord over a space would push the two words apart: it goes to the next word.
  const nextWord = lyric.slice(best).search(/\S/);
  if (nextWord > 0) return best + nextWord;
  // A combining mark stays with its letter.
  while (best > 0 && /\p{M}/u.test(lyric.charAt(best))) best--;
  // Inside a joined word, the chord goes to the start of the word.
  if (JOINED_SCRIPT.test(lyric.charAt(best))) {
    while (best > 0 && !/\s/.test(lyric[best - 1])) best--;
  }
  return best;
}

/**
 * Puts a chord line over its lyric line, so the two can wrap as one. The chords
 * are over the words only by the count of spaces, and the characters of the font
 * have different widths: so `measure` gives the position of each chord. A word is
 * the atoms between two spaces. Words wrap, the atoms of a word stay together.
 */
export function pairChordsWithLyric(
  chordLine: string,
  lyricLine: string,
  measure: (text: string) => number
): PairAtom[][] {
  const chordSegments = splitLineIntoSegments(chordLine);
  const lyricSegments = splitLineIntoSegments(lyricLine);

  // The lyric line can have chord words too: a cut does not go through one.
  const chordRanges: [number, number][] = [];
  let offset = 0;
  for (const { type, value } of lyricSegments) {
    if (type === 'chord') chordRanges.push([offset, offset + value.length]);
    offset += value.length;
  }
  const outsideChord = (index: number) =>
    chordRanges.find(([start, end]) => index > start && index < end)?.[0] ?? index;

  const chordsAt = new Map<number, LineSegment[][]>();
  for (const match of chordLine.matchAll(/\S+/g)) {
    const x = measure(chordLine.slice(0, match.index));
    const column = outsideChord(nearestIndex(lyricLine, x, measure));
    const word = sliceSegments(chordSegments, match.index, match.index + match[0].length);
    chordsAt.set(column, [...(chordsAt.get(column) ?? []), word]);
  }

  const cuts = new Set<number>([0, ...chordsAt.keys()]);
  for (let index = 1; index < lyricLine.length; index++) {
    if (/\s/.test(lyricLine[index - 1]) && !/\s/.test(lyricLine[index])) {
      cuts.add(outsideChord(index));
    }
    if (UNSPACED_SCRIPT.test(lyricLine[index])) cuts.add(outsideChord(index));
  }
  const starts = [...cuts].sort((a, b) => a - b);

  const words: PairAtom[][] = [];
  let endsWithSpace = true;
  starts.forEach((start, position) => {
    const end = starts[position + 1] ?? lyricLine.length;
    const chords = chordsAt.get(start) ?? [];
    // Each chord after the end of the lyric is a word, so the row can wrap.
    if (start === lyricLine.length) {
      for (const chord of chords) words.push([{ chords: [chord], text: [] }]);
      return;
    }
    const atom = { chords, text: sliceSegments(lyricSegments, start, end) };
    if (endsWithSpace || UNSPACED_SCRIPT.test(lyricLine[start])) words.push([atom]);
    else words[words.length - 1].push(atom);
    endsWithSpace = /\s$/.test(lyricLine.slice(start, end));
  });
  return words;
}

export interface SongSection {
  title: string | null;
  lines: string[];
}

/** Splits the raw Text field into sections, pulling a "[Verse]"/"Chorus:"-style title off each. */
export function splitIntoSections(text: string): SongSection[] {
  const rawSections = text.trim().split(/\n\s*\n/);

  return rawSections.map(sectionStr => {
    const lines = sectionStr.split('\n');
    let title: string | null = null;

    if (lines.length > 0 && (lines[0].includes(':') || /^\[/.test(lines[0]))) {
      title = lines.shift() ?? null;
    }

    return { title, lines };
  });
}
