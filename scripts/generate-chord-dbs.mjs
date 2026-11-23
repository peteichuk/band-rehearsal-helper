// Generates the chords-db-shaped fingering databases chords-db doesn't ship:
//   src/lib/chords/mandolinChords.json, banjoChords.json, bassChords.json, bass5Chords.json,
//   guitarDropDChords.json, guitarDadgadChords.json
// Each is built from a chord formula plus ergonomic rules (4-fret window,
// ≤4 fingers, barre on the lowest fret). Re-run after changing the rules:
//   npm run generate:chords
import { writeFileSync } from 'node:fs';

const FRETS_ON_CHORD = 4; // the window the diagram draws
const MAX_FRET = 12;
const MAX_POSITIONS = 4;

/**
 * tuning: MIDI note per string, in diagram order (left → right).
 * minStrings: fewest sounding strings; idealStrings/missingPenalty: how much shapes using fewer are demoted.
 * requireAll: every `req` tone must sound (false for bass — it plays root-led partial shapes).
 * openOnly: strings that can only be open or muted (the banjo's short 5th-string drone).
 */
const INSTRUMENTS = {
  guitarDropD: {
    file: 'guitarDropDChords.json',
    tuning: [38, 45, 50, 55, 59, 64], // D2 A2 D3 G3 B3 E4
    tuningNames: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'],
    minStrings: 4,
    idealStrings: 6,
    missingPenalty: 1,
    requireAll: true,
    openOnly: [],
  },
  guitarDadgad: {
    file: 'guitarDadgadChords.json',
    tuning: [38, 45, 50, 55, 57, 62], // D2 A2 D3 G3 A3 D4
    tuningNames: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'],
    minStrings: 4,
    idealStrings: 6,
    missingPenalty: 1,
    requireAll: true,
    openOnly: [],
  },
  mandolin: {
    file: 'mandolinChords.json',
    tuning: [55, 62, 69, 76], // G3 D4 A4 E5
    tuningNames: ['G3', 'D4', 'A4', 'E5'],
    minStrings: 3,
    idealStrings: 4,
    missingPenalty: 6,
    requireAll: true,
    openOnly: [],
  },
  banjo: {
    file: 'banjoChords.json',
    tuning: [67, 50, 55, 59, 62], // open G: g4 (5th, drone) D3 G3 B3 D4
    tuningNames: ['G4', 'D3', 'G3', 'B3', 'D4'],
    minStrings: 4,
    idealStrings: 5,
    missingPenalty: 1,
    requireAll: true,
    openOnly: [0],
  },
  bass: {
    file: 'bassChords.json',
    tuning: [28, 33, 38, 43], // E1 A1 D2 G2
    tuningNames: ['E1', 'A1', 'D2', 'G2'],
    minStrings: 2,
    idealStrings: 3,
    missingPenalty: 3,
    requireAll: false,
    openOnly: [],
  },
  bass5: {
    file: 'bass5Chords.json',
    tuning: [23, 28, 33, 38, 43], // B0 E1 A1 D2 G2
    tuningNames: ['B0', 'E1', 'A1', 'D2', 'G2'],
    minStrings: 2,
    idealStrings: 3,
    missingPenalty: 3,
    requireAll: false,
    openOnly: [],
  },
};

// db key (same spelling chords-db uses) → root pitch class
const KEYS = [
  ['C', 0],
  ['Csharp', 1],
  ['D', 2],
  ['Eb', 3],
  ['E', 4],
  ['F', 5],
  ['Fsharp', 6],
  ['G', 7],
  ['Ab', 8],
  ['A', 9],
  ['Bb', 10],
  ['B', 11],
];

// suffix → chord intervals, and the ones that must sound (root/fifth may be dropped)
const SUFFIXES = {
  major: { iv: [0, 4, 7], req: [0, 4] },
  minor: { iv: [0, 3, 7], req: [0, 3] },
  7: { iv: [0, 4, 7, 10], req: [4, 10] },
  m7: { iv: [0, 3, 7, 10], req: [3, 10] },
  maj7: { iv: [0, 4, 7, 11], req: [4, 11] },
  dim: { iv: [0, 3, 6], req: [0, 3, 6] },
  aug: { iv: [0, 4, 8], req: [0, 4, 8] },
  sus4: { iv: [0, 5, 7], req: [0, 5] },
  sus2: { iv: [0, 2, 7], req: [0, 2] },
  6: { iv: [0, 4, 7, 9], req: [4, 9] },
};

/** Lowest fret is a barre (finger 1) when nothing open/muted sits between its strings;
 *  the rest take 1–4 by ascending fret, then ascending string. */
function assignFingers(frets) {
  const fingers = frets.map(() => 0);
  const fretted = frets.map((f, i) => ({ f, i })).filter(s => s.f > 0);
  if (!fretted.length) return { fingers, barre: null, count: 0 };
  const low = Math.min(...fretted.map(s => s.f));
  const lowStrings = fretted.filter(s => s.f === low).map(s => s.i);
  const lo = Math.min(...lowStrings);
  const hi = Math.max(...lowStrings);
  const isBarre = lowStrings.length > 1 && frets.slice(lo, hi + 1).every(f => f >= low);
  const order = [...fretted].sort((a, b) => a.f - b.f || a.i - b.i);
  let n = 0;
  for (const s of order) {
    if (isBarre && s.f === low) fingers[s.i] = 1;
    else fingers[s.i] = ++n + (isBarre ? 1 : 0);
  }
  return { fingers, barre: isBarre ? low : null, count: Math.max(...fingers) };
}

function generate(inst, root, { iv, req }) {
  const { tuning, minStrings, idealStrings, missingPenalty, requireAll, openOnly } = inst;
  const tones = new Set(iv.map(i => (root + i) % 12));
  const required = (requireAll ? req : [0]).map(i => (root + (requireAll ? i : 0)) % 12);
  const options = [-1, ...Array.from({ length: MAX_FRET + 1 }, (_, i) => i)];
  const found = [];

  const consider = frets => {
    const sounding = frets.map((f, i) => (f < 0 ? -1 : i)).filter(i => i >= 0);
    // enough strings, and no muted string in the middle
    if (
      sounding.length < minStrings ||
      sounding[sounding.length - 1] - sounding[0] + 1 !== sounding.length
    )
      return;
    const fretted = frets.filter(f => f > 0);
    const minF = fretted.length ? Math.min(...fretted) : 0;
    const maxF = fretted.length ? Math.max(...fretted) : 0;
    const pcs = frets.map((f, i) => (f < 0 ? null : (tuning[i] + f) % 12)).filter(p => p !== null);
    if (!pcs.every(p => tones.has(p)) || !required.every(r => pcs.includes(r))) return;
    const { fingers, barre, count } = assignFingers(frets);
    if (count > 4) return;
    const lowest = Math.min(...frets.map((f, i) => (f < 0 ? Infinity : tuning[i] + f)));
    let score = new Set(pcs).size * 4;
    score += lowest % 12 === root ? (requireAll ? 2 : 8) : 0; // root in the bass
    score -= count;
    score -= Math.max(0, idealStrings - sounding.length) * missingPenalty;
    score += frets.filter(f => f === 0).length * 1.5;
    score -= minF * 0.9;
    const baseFret = maxF <= FRETS_ON_CHORD ? 1 : minF;
    const rel = f => (f > 0 && baseFret > 1 ? f - baseFret + 1 : f);
    found.push({
      score,
      zone: minF <= 4 ? 0 : minF <= 8 ? 1 : 2,
      position: {
        frets: frets.map(rel),
        fingers,
        baseFret,
        barres: barre ? [rel(barre)] : [],
      },
    });
  };

  // Depth-first over strings, pruning as soon as the fretted notes can't fit one window.
  const walk = (i, frets, lo, hi, hasOpen) => {
    if (i === tuning.length) return consider(frets);
    for (const f of options) {
      if (openOnly.includes(i) && f > 0) continue;
      let nlo = lo;
      let nhi = hi;
      if (f > 0) {
        nlo = Math.min(lo, f);
        nhi = Math.max(hi, f);
        if (nhi - nlo > FRETS_ON_CHORD - 1) continue;
      }
      const open = hasOpen || f === 0;
      if (open && nhi !== -Infinity && nhi > FRETS_ON_CHORD + 1) continue; // open strings only near the nut
      walk(i + 1, [...frets, f], nlo, nhi, open);
    }
  };
  walk(0, [], Infinity, -Infinity, false);

  found.sort((x, y) => y.score - x.score);
  // variety: at most 2 per neck zone (near the nut / middle / high)
  const out = [];
  const zones = {};
  for (const c of found) {
    if ((zones[c.zone] ?? 0) >= 2) continue;
    zones[c.zone] = (zones[c.zone] ?? 0) + 1;
    out.push(c.position);
    if (out.length >= MAX_POSITIONS) break;
  }
  return out;
}

for (const [name, inst] of Object.entries(INSTRUMENTS)) {
  const chords = {};
  for (const [key, root] of KEYS) {
    chords[key] = Object.entries(SUFFIXES)
      .map(([suffix, formula]) => ({ key, suffix, positions: generate(inst, root, formula) }))
      .filter(entry => entry.positions.length > 0);
  }
  const db = {
    main: { strings: inst.tuning.length, fretsOnChord: FRETS_ON_CHORD, name },
    tunings: { standard: inst.tuningNames },
    keys: KEYS.map(([key]) => key),
    suffixes: Object.keys(SUFFIXES),
    chords,
  };
  writeFileSync(
    new URL(`../src/lib/chords/${inst.file}`, import.meta.url),
    JSON.stringify(db) + '\n'
  );
  const entries = Object.values(chords).flat();
  const positions = entries.reduce((n, c) => n + c.positions.length, 0);
  console.log(`${inst.file}: ${entries.length} chords, ${positions} positions`);
}
