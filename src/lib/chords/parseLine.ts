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
