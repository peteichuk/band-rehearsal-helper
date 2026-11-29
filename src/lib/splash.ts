/**
 * Ending of the launch splash in index.html (the band on stage).
 *
 * The band itself is pure CSS and starts playing before any JS loads; this
 * module only decides WHEN it ends and plays the ending:
 *
 * - at least MIN_SHOW_MS after launch, on every launch — five beats at
 *   100 BPM, so the animation is always actually seen;
 * - otherwise as soon as the app says its content is ready
 *   (`markSplashReady`), however long that takes, up to MAX_WAIT_MS;
 * - the throw starts on the next beat of the band's 100 BPM groove, so a
 *   stroke is never cut off mid-hit (adds at most BEAT_MS);
 * - the guitarist throws the pick, which flies into the header logo
 *   (`[data-splash-target]`) while the scene fades out under it. With no
 *   logo on screen (e.g. the app opened straight on a song), or with
 *   reduced motion asked for, the splash just fades — and reduced motion
 *   also skips the minimum, since there's nothing moving to watch.
 *
 * Times are measured from navigation start (performance.now()), i.e. from
 * the moment the user launched the app, not from when this bundle loaded.
 */

const BEAT_MS = 600; // 100 BPM — the tempo the CSS band plays at
const MIN_SHOW_MS = 3000; // from launch, on every launch: five beats
const MAX_WAIT_MS = 12000; // safety cap: never hold the app back longer
const WIND_UP_MS = 260; // throw animation: release at the top of the swing
const FLIGHT_MS = 950;
const BOUNCE_MS = 220;
const FADE_MS = 600; // splash opacity transition (0.12s delay + 0.45s) + slack

/** Visible pick width inside the 40px flier box (the pick spans 352 of 512 units). */
const FLIER_PICK_WIDTH = (40 * 352) / 512;
const BLUE: [number, number, number] = [37, 99, 235];
const WHITE: [number, number, number] = [255, 255, 255];

let ready = false;
let finished = false;
/** Pristine copy of the band scene, taken before the splash plays its outro and is removed. */
let sceneMarkup: string | null = null;

/**
 * The band scene's SVG markup (index.html is its only source), for showing
 * it again, looping, in Settings → About. Its look and motion come from the
 * `.splash-scene` rules in index.html's <style>, which stay after the splash
 * is gone. `null` if the page had no splash.
 */
export function getSplashSceneMarkup() {
  return sceneMarkup;
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Tells the splash the app has something to show. Safe to call any number
 * of times; only the first call counts. Without a call the splash still
 * ends at MAX_WAIT_MS.
 */
export function markSplashReady() {
  if (ready || finished) return;
  ready = true;
  if (!document.getElementById('splash')) return;

  if (prefersReducedMotion()) {
    fadeOut();
    return;
  }
  // The band started with the page (CSS), so its beats count from launch.
  const now = performance.now();
  const earliest = Math.max(now, MIN_SHOW_MS);
  const onBeat = Math.ceil(earliest / BEAT_MS) * BEAT_MS;
  window.setTimeout(endWithThrow, onBeat - now);
}

/** Starts the safety cap. Called once, from main.tsx. */
export function initSplash() {
  sceneMarkup = document.querySelector('#splash .splash-scene')?.outerHTML ?? null;
  if (!document.getElementById('splash')) return;
  window.setTimeout(markSplashReady, Math.max(0, MAX_WAIT_MS - performance.now()));
}

function cleanUp() {
  finished = true;
  document.getElementById('splash')?.remove();
  document.getElementById('splash-flier')?.remove();
  document.documentElement.classList.remove('splash-active');
}

function fadeOut() {
  if (finished) return;
  finished = true;
  const splash = document.getElementById('splash');
  splash?.classList.add('splash-fade');
  // The header logo only shows again once the splash is gone.
  window.setTimeout(cleanUp, FADE_MS);
}

/** The header logo, if one is actually on screen right now. */
function findTarget(): DOMRect | null {
  const target = document.querySelector('[data-splash-target]');
  if (!target) return null;
  const rect = target.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 ? rect : null;
}

function mix(a: number[], b: number[], k: number) {
  return `rgb(${a.map((value, i) => Math.round(value + (b[i] - value) * k)).join(',')})`;
}

function endWithThrow() {
  if (finished) return;
  const splash = document.getElementById('splash');
  const flier = document.getElementById('splash-flier');
  const scene = splash?.querySelector('.splash-scene');
  const handPick = scene?.querySelector('.sp-hand-pick');
  if (!splash || !flier || !scene || !handPick || !findTarget()) {
    fadeOut();
    return;
  }

  scene.classList.add('outro');
  window.setTimeout(() => {
    // Re-measured at release: the layout may have changed during the wind-up.
    const target = findTarget();
    if (!target) {
      fadeOut();
      return;
    }
    const hand = handPick.getBoundingClientRect();
    (handPick as SVGElement).style.visibility = 'hidden';

    const x0 = hand.left + hand.width / 2;
    const y0 = hand.top + hand.height / 2;
    const x2 = target.left + target.width / 2;
    const y2 = target.top + target.height / 2;
    // Quadratic arc: up and over, toward the top-left logo.
    const x1 = (x0 + x2) / 2 + 30;
    const y1 = Math.min(y0, y2) - 150;
    const startScale = Math.max(hand.width, hand.height) / FLIER_PICK_WIDTH;
    const endScale = target.width / 40;

    // In the dark theme the pick in the hand is white, so it flies white all the way.
    const startColor = document.documentElement.classList.contains('dark') ? WHITE : BLUE;
    const frames: Keyframe[] = [];
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const x = u * u * x0 + 2 * u * t * x1 + t * t * x2;
      const y = u * u * y0 + 2 * u * t * y1 + t * t * y2;
      // grows toward the viewer mid-flight, then settles at logo size
      const scale = startScale + (endScale - startScale) * t + 0.55 * Math.sin(Math.PI * t);
      // turns white over the blue header
      const whiten = Math.min(1, Math.max(0, (t - 0.72) / 0.22));
      frames.push({
        transform: `translate(${x - 20}px, ${y - 20}px) rotate(${-40 + 760 * t}deg) scale(${scale})`,
        color: mix(startColor, WHITE, whiten),
      });
    }

    flier.style.display = 'block';
    splash.classList.add('splash-fade');
    const flight = flier.animate(frames, {
      duration: FLIGHT_MS,
      easing: 'cubic-bezier(.25, .1, .25, 1)',
      fill: 'forwards',
    });
    flight.onfinish = () => {
      const end = `translate(${x2 - 20}px, ${y2 - 20}px) rotate(720deg)`;
      const bounce = flier.animate(
        [
          { transform: `${end} scale(${endScale})`, color: '#fff' },
          { transform: `${end} scale(${endScale * 1.18})`, color: '#fff' },
          { transform: `${end} scale(${endScale})`, color: '#fff' },
        ],
        { duration: BOUNCE_MS, easing: 'ease-out', fill: 'forwards' }
      );
      bounce.onfinish = cleanUp;
    };
  }, WIND_UP_MS);
}
