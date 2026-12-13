# Right-to-left (RTL)

Arabic (`ar`) and Hebrew (`he`) are RTL UI languages. All other languages are
LTR. For the landing and FAQ pages, see the `static-i18n` skill.

There are two directions, and they are independent:

- **UI direction** comes from the UI language.
- **Text direction** comes from the text of a song or of a user value. A Hebrew
  song can show in an English UI.

## UI direction

- `RTL_LOCALES` and `localeDirection()` are in `locale.ts`.
- `<html dir>` is set by the early script in `index.html` (before the first
  paint; it repeats the list of codes), then by `main.tsx` and `useLocale`.
- `Direction.Provider` in `App.tsx` gives the direction to Radix. Read it with
  `useTextDirection()`, not from the DOM.

## Layout rules

- Use logical Tailwind classes: `ms-`, `me-`, `ps-`, `pe-`, `text-start`,
  `inset-s-`, `inset-e-`, `border-s-`.
- Keep a class physical when the value is physical: the Radix `side` value,
  centering with `left-1/2`, measured coordinates.
- Mirror a directional icon or arrow with `rtl:-scale-x-100`.
- A `Sheet` side does not mirror. Select it at the call site (`Header.tsx`).
- A gesture mirrors: pass `dir` to `useSwipeNavigation` and
  `useSwipeToReveal`.
- These stay LTR in all languages (`dir="ltr"`): the tempo slider, chord names,
  tonalities and other musical notation. Chord diagrams must not mirror.

## Mixed-direction text

A value from the sheet or from the user must not change the order of the text
around it.

- In JSX, put the value in `<bdi>`.
- Inside a `t(...)` string, use `isolate()` from `textDirection.ts`.
- In an input, set `dir="auto"` only when it has a value, so that the
  placeholder follows the UI direction.
- Song text: `detectSongDirection()` gives one direction for the whole song.
  Chord lines do not count. A chord line and its lyric line must have the same
  direction to stay aligned.
