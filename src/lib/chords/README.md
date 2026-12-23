# Chords

Code here and in `src/components/chords/`.

- `parseLine.ts` finds chords in a line (the `Text` column needs spaces between
  chord symbols). `transpose.ts` transposes. Both take the chord suffixes (m7b5,
  add9) from `chordSyntax.ts`: add a new suffix there.
- `chordDiagrams.ts`: instruments, lazy per-instrument databases. Diagram
  settings live in `src/lib/appPreferences.ts`, controls in
  `ChordDiagramControls.tsx`.
- Sources: guitar and ukulele from `@tombatossals/chords-db`, piano computed by
  `@tonaljs/chord`. Mandolin, banjo, bass (4/5 strings), Drop D and DADGAD are
  generated and **experimental**: keep that label in README and `faq.html`
  until the generator matches chords-db quality.
- Generator: `npm run generate:chords` (`scripts/generate-chord-dbs.mjs` writes
  the committed `*Chords.json`; not part of the build). Its fingering rules are
  in the script. Bass shows chord tones, not full chords.
- Saved fingerings (`src/lib/chordPositions.ts`, key `instrument|chord`) store
  an **index**, so reordering positions silently changes users' choices. Safe
  for experimental instruments; keep guitar/ukulele order as is.

## Adding an instrument

1. Generator `INSTRUMENTS` config, then `npm run generate:chords`. `main.name`
   in the JSON must equal the instrument key: it tells ukulele and mandolin
   (both 4 strings) apart.
2. `ChordInstrument`, `CHORD_INSTRUMENTS`, `sources` in `chordDiagrams.ts`.
3. `OPTIONS` in `ChordDiagramControls.tsx` (icon in `InstrumentIcons`).
4. Label in `ChordPositionsDialog.tsx`.
5. The literal `diagramSettings` list in `appPreferences.ts`. It stays a
   literal: importing `CHORD_INSTRUMENTS` would pull `tonal` into the main
   bundle.
6. Label in all locales.
7. README and `faq.html`.
