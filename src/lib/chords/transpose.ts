import { CHORD_SUFFIX } from '@/lib/chords/chordSyntax';

export const CHORDS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const NORMALIZE_MAP: Record<string, string> = {
  Cb: 'B',
  Db: 'C#',
  Eb: 'D#',
  Fb: 'E',
  Gb: 'F#',
  Ab: 'G#',
  Bb: 'A#',
  'E#': 'F',
  'B#': 'C',
  H: 'B', // Support H as B
};

export const SHARP_TO_FLAT: Record<string, string> = {
  'C#': 'Db',
  'D#': 'Eb',
  'F#': 'Gb',
  'G#': 'Ab',
  'A#': 'Bb',
};

/** A whole chord symbol without a slash bass: root, then suffix. */
const CHORD_SYMBOL = new RegExp(`^([A-H][#b]?)(${CHORD_SUFFIX})$`);

/** 0 steps keeps the spelling of the sheet. Only German H becomes B. */
export function transposeChord(chord: string, steps: number, useFlats = false): string {
  if (!chord) return chord;

  // Slash chords: transpose each part separately, keeping the same sharp/flat choice.
  if (chord.includes('/')) {
    return chord
      .split('/')
      .map(part => transposeChord(part, steps, useFlats))
      .join('/');
  }

  const match = chord.match(CHORD_SYMBOL);
  if (!match) return chord;

  const [, root, suffix] = match;
  if (steps === 0) return (root === 'H' ? 'B' : root) + suffix;

  // Normalize flats to sharps for lookup.
  const normalizedRoot = NORMALIZE_MAP[root] || root;

  const index = CHORDS.indexOf(normalizedRoot);
  if (index === -1) return chord;

  let newIndex = (index + steps) % 12;
  if (newIndex < 0) newIndex += 12;

  let transposedRoot = CHORDS[newIndex];

  if (useFlats && SHARP_TO_FLAT[transposedRoot]) {
    transposedRoot = SHARP_TO_FLAT[transposedRoot];
  }

  return transposedRoot + suffix;
}

export const DISPLAY_SCALE = [
  'C',
  'C#',
  'Db',
  'D',
  'D#',
  'Eb',
  'E',
  'F',
  'F#',
  'Gb',
  'G',
  'G#',
  'Ab',
  'A',
  'A#',
  'Bb',
  'B',
  'H',
];

// Keys without a "b" in the name that use flats. A name with a "b" always does.
const MAJOR_FLAT_KEYS = new Set(['F']);
const MINOR_FLAT_KEYS = new Set(['C', 'D', 'F', 'G']);

/** Used when the sheet's tonality is empty or not a key. */
const DEFAULT_TONALITY = 'C';

/**
 * The root (as the dropdown lists it) and the suffix of the sheet's tonality.
 * "am" and " Am" are read as Am. Cb, Fb, E# and B# are not in the list, so
 * they become the enharmonic note that is.
 */
function parseTonality(tonality: string): { root: string; suffix: string } {
  const trimmed = tonality.trim();
  const match = (trimmed.charAt(0).toUpperCase() + trimmed.slice(1)).match(/^([A-H][#b]?)(.*)$/);
  if (!match) return { root: DEFAULT_TONALITY, suffix: '' };

  const [, root, suffix] = match;
  if (DISPLAY_SCALE.includes(root)) return { root, suffix };
  const enharmonic = NORMALIZE_MAP[root];
  return enharmonic ? { root: enharmonic, suffix } : { root: DEFAULT_TONALITY, suffix: '' };
}

export interface TransposeOption {
  /** Display label, e.g. "D#" or "C (Original)" */
  label: string;
  /** Tonality name without the "(Original)" suffix, e.g. "D#" */
  tonalityName: string;
  steps: number;
  useFlats: boolean;
  isOriginal: boolean;
}

/** Wraps a step offset into 0..11 — the only range a capo fret count can be. */
export function wrapCapoSteps(steps: number): number {
  return ((steps % 12) + 12) % 12;
}

/**
 * Finds the tonality option that's `steps` semitones above the original key
 * (wrapping into a single octave), so a capo fret count can drive the same
 * tonality dropdown that a key name does.
 */
export function getTransposeOptionForSteps(
  originalTonality: string,
  steps: number
): TransposeOption {
  const options = getTransposeOptions(originalTonality);
  const wrapped = wrapCapoSteps(steps);
  const candidates = options.filter(option => wrapCapoSteps(option.steps) === wrapped);
  // A 0-semitone offset ("No Capo") always has two enharmonic candidates
  // when the song's own key is flat-spelled (e.g. Eb has both D# and Eb in
  // the list) — prefer whichever one is flagged as the song's true original
  // spelling, or isOriginal never matches and "No Capo" never resets prefs.
  return (
    candidates.find(option => option.isOriginal) ??
    candidates[0] ??
    options.find(option => option.isOriginal)!
  );
}

/**
 * Builds the dropdown options for transposing relative to a song's original
 * tonality, mirroring the legacy renderTransposeControls option list.
 */
export function getTransposeOptions(originalTonality: string): TransposeOption[] {
  const { root: baseRoot, suffix: baseSuffix } = parseTonality(originalTonality);
  const isMinor = baseSuffix.startsWith('m') && !baseSuffix.startsWith('maj');
  const flatKeys = isMinor ? MINOR_FLAT_KEYS : MAJOR_FLAT_KEYS;

  const normalizedBaseRoot = NORMALIZE_MAP[baseRoot] || baseRoot;
  const baseIndex = CHORDS.indexOf(normalizedBaseRoot);

  return DISPLAY_SCALE.map(note => {
    const normalizedNote = NORMALIZE_MAP[note] || note;
    const noteIndex = CHORDS.indexOf(normalizedNote);
    let steps = noteIndex - baseIndex;

    if (steps > 6) steps -= 12;
    if (steps < -6) steps += 12;

    const isOriginal = steps === 0 && note === baseRoot;
    // The enharmonic twin of the original key (D# for Eb) is one octave up, not
    // 0 steps: the user selects it to get the other spelling.
    if (steps === 0 && !isOriginal) steps = 12;
    const useFlats = note.includes('b') || flatKeys.has(note);
    const tonalityName = `${note}${baseSuffix}`;

    return {
      label: isOriginal ? `${tonalityName} (Original)` : tonalityName,
      tonalityName,
      steps,
      useFlats,
      isOriginal,
    };
  });
}

/** American (B = B natural, Bb = B flat) or German (H = B natural, B = B flat) spelling of the note B. */
export type ChordNotation = 'american' | 'german';

/**
 * Rewrites a chord's note names for display. Chords stay in their canonical
 * (American) spelling everywhere else — transposition, diagram lookup — and
 * only get re-spelled at the very last step, as shown on screen.
 */
export function formatChordNotation(chord: string, notation: ChordNotation): string {
  if (notation === 'american') return chord;
  return chord
    .split('/')
    .map(part => {
      const match = part.match(/^([A-H][#b]?)(.*)$/);
      if (!match) return part;
      const [, root, suffix] = match;
      if (root === 'B' || root === 'H') return `H${suffix}`;
      if (root === 'Bb' || root === 'A#') return `B${suffix}`;
      return part;
    })
    .join('/');
}
