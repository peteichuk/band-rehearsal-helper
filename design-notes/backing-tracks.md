# Backing tracks

> Maintainer notes with the research details: `.claude/notes/backing-tracks.md`
> (private, not in the repo).

**Status:** planned, not started.

## Goal

Let a band record a backing track right on a song's page — with the
metronome running — and save it as a regular `.mp3` file, without the
metronome click ending up in the recording.

## Phase 1

- Pick a specific audio **input** device (microphone / line in), mirroring the
  existing output-device picker (`src/lib/audioOutputDevice.ts`,
  `AudioOutputDialog.tsx`).
- Record while the metronome plays. The click stays out of the recording by
  routing: the metronome plays to a separate output (e.g. headphones) that the
  microphone doesn't pick up.
- Encode the recording to `.mp3` in the browser and download it locally — the
  same download pattern as setlist export (`src/lib/setlistFileTransfer.ts`).
  No new storage in this phase.

## Later

- Sharing recordings with the band — either by hand (the device's share
  sheet) or through the Google Sheet, as a link in a song column, like the
  existing link columns.
- Whether that column is a new `Playback` one or the existing `YouTube` one is
  still open.
