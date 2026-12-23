# Splash and logo

- `index.html` inlines the theme script (no white flash in dark mode) and the
  `#splash` animation — a band on stage, pure CSS/SVG, playing before JS
  loads. `src/lib/splash.ts` decides when it ends: at least 3 s (5 beats at
  100 BPM), then until `App.tsx` calls `markSplashReady()`, snapped to a
  beat, 12 s cap. The guitarist throws a pick into the header logo
  (`[data-splash-target]` in `Header.tsx` or `AppNav.tsx`, hidden via `splash-active` on
  `<html>` meanwhile); with no logo or "reduce motion" it just fades. The
  scene's styles hang on `.splash-scene` because Settings → About reuses it
  (`getSplashSceneMarkup()`).
- **Logo:** a white pick with an eighth note cut out, on a `#2563eb` tile; one
  path with `fill-rule="evenodd"` (no masks). Copies: `public/images/`
  (`favicon.svg`, `favicon-white.svg`, `icon-512.png`,
  `icon-maskable-512.png`, `apple-touch-icon.png`),
  `src/assets/favicon-white.svg` (header), the splash, and the `.brand` SVG in
  `landing.html`/`faq.html`, and the link-preview image
  `public/images/og-image.jpg` (1200×630) — change them all together.
