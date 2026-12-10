# Metronome

Our own Web Audio engine.

- `useMetronomeEngine.ts`: lookahead scheduler ("A Tale of Two Clocks"). A
  `setTimeout` tick schedules clicks on the `AudioContext` clock; `rAF` syncs
  the visual `currentBeat` to audio time. Keep the active beat free of CSS
  transitions, or it lags.
- `sounds.ts`: click sounds (default `tick`). `timeSignatures.ts`: meters,
  `beatUnitScale` (1 for /4, 2 for /8), accent patterns and `Custom`.
- `MetronomePanel.tsx`: edits stay in React state until **Save**.
  `useSyncedMetronomePreset`'s `save()`/`reset()` are the only paths to
  `src/lib/metronomePresets.ts`. Save/Reset show only when a song is open.
- `MetronomeModal.tsx`: global modal, `w-auto` (shrinks to content).
- `TempoControl.tsx`: SVG dial, BPM number and ±1 buttons in one flex row
  (absolute positioning conflicts with the button's active transform).
- Audio output device (Chromium-only `setSinkId`):
  `src/lib/audioOutputDevice.ts`, `useAudioOutputDevice`,
  `AudioOutputButton`/`AudioOutputDialog`.
