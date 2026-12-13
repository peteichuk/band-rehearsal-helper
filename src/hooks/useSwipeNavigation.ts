import { useRef, type TouchEvent } from 'react';
import type { TextDirection } from '@/lib/locale';

const MIN_SWIPE_DISTANCE_PX = 60;
const AXIS_LOCK_PX = 10;
const RESISTANCE = 0.3;
/**
 * True while any text is selected on the page. Selecting a word (double-tap /
 * long-press) and then dragging its handles fires the same touch events a
 * swipe does — but that's the user adjusting a selection, never a request to
 * flip to another song.
 */
function hasTextSelection() {
  return Boolean(window.getSelection()?.toString());
}

const SLIDE_TRANSITION = 'transform 180ms ease-out, opacity 180ms ease-out';

interface UseSwipeNavigationOptions {
  onNext?: () => void;
  onPrev?: () => void;
  /** UI direction. LTR: a swipe to the left opens the next song. RTL: to the right. */
  dir: TextDirection;
  /** Whether there's a next/prev song to navigate to — drives rubber-band resistance. */
  hasNext?: boolean;
  hasPrev?: boolean;
}

/**
 * Horizontal swipe detector with a card-style drag/slide visual: the content
 * follows the finger while dragging, slides fully off-screen on a committed
 * swipe, then slides in from the other side once the new song is in place.
 * Mutates the attached element's style directly (not via React state) so the
 * drag stays smooth regardless of how heavy the song content is to render.
 */
export function useSwipeNavigation({
  onNext,
  onPrev,
  dir,
  hasNext = true,
  hasPrev = true,
}: UseSwipeNavigationOptions) {
  const elementRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const axisLocked = useRef<'horizontal' | 'vertical' | null>(null);
  // Sign of the horizontal movement that goes to the next song.
  const nextSign = dir === 'rtl' ? 1 : -1;

  const applyStyle = (x: number, opacity: number, withTransition: boolean) => {
    const el = elementRef.current;
    if (!el) return;
    el.style.transition = withTransition ? SLIDE_TRANSITION : 'none';
    el.style.transform = x === 0 ? '' : `translateX(${x}px)`;
    el.style.opacity = opacity === 1 ? '' : String(opacity);
  };

  const slideOutThenIn = (direction: 'left' | 'right', navigate: () => void) => {
    const el = elementRef.current;
    const width = el?.offsetWidth || window.innerWidth;
    const exitX = direction === 'left' ? -width : width;
    applyStyle(exitX, 0, true);

    window.setTimeout(() => {
      navigate();
      // Jump to the entry position (new song content is already in place),
      // then let it slide in on the next frame once it's painted.
      applyStyle(-exitX, 0, false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => applyStyle(0, 1, true));
      });
    }, 180);
  };

  // Any time a second finger is on screen it's a pinch-zoom (or some other
  // multi-touch gesture), never a swipe — drop whatever drag is in progress
  // and snap back, rather than letting it resolve from the first finger alone.
  const cancelGesture = () => {
    touchStartX.current = null;
    touchStartY.current = null;
    axisLocked.current = null;
    applyStyle(0, 1, true);
  };

  // Once the user has pinch-zoomed the page itself, a one-finger drag pans
  // that zoomed view — it's a scroll, not a swipe, even though it still
  // fires the same touch events. Bail out entirely so native panning works.
  const isPageZoomed = () => {
    const scale = window.visualViewport?.scale;
    return typeof scale === 'number' && scale > 1.01;
  };

  const onTouchStart = (event: TouchEvent) => {
    if (event.touches.length > 1 || isPageZoomed() || hasTextSelection()) {
      cancelGesture();
      return;
    }
    touchStartX.current = event.touches[0]?.clientX ?? null;
    touchStartY.current = event.touches[0]?.clientY ?? null;
    axisLocked.current = null;
  };

  const onTouchMove = (event: TouchEvent) => {
    // Re-checked on every move, not just at the start: the selection can
    // appear mid-gesture (the double-tap's second touch turns into a word
    // selection), and from then on the drag belongs to the selection.
    if (event.touches.length > 1 || isPageZoomed() || hasTextSelection()) {
      cancelGesture();
      return;
    }
    if (touchStartX.current == null || touchStartY.current == null) return;
    if (axisLocked.current === 'vertical') return;

    const x = event.touches[0]?.clientX ?? touchStartX.current;
    const y = event.touches[0]?.clientY ?? touchStartY.current;
    const dx = x - touchStartX.current;
    const dy = y - touchStartY.current;

    if (axisLocked.current === null) {
      if (Math.abs(dx) < AXIS_LOCK_PX && Math.abs(dy) < AXIS_LOCK_PX) return;
      axisLocked.current = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
      if (axisLocked.current === 'vertical') return;
    }

    const movingToNext = Math.sign(dx) === nextSign;
    const canMove = movingToNext ? hasNext : hasPrev;
    const dragX = canMove ? dx : dx * RESISTANCE;
    const opacity = Math.max(1 - Math.abs(dragX) / 500, 0.7);
    applyStyle(dragX, opacity, false);
  };

  const onTouchEnd = (event: TouchEvent) => {
    const wasHorizontal = axisLocked.current === 'horizontal';
    axisLocked.current = null;

    if (hasTextSelection()) {
      cancelGesture();
      return;
    }

    if (touchStartX.current == null || !wasHorizontal) {
      touchStartX.current = null;
      touchStartY.current = null;
      return;
    }

    const touchEndX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = touchEndX - touchStartX.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(delta) < MIN_SWIPE_DISTANCE_PX) {
      applyStyle(0, 1, true);
      return;
    }

    // The slide direction is physical: the content leaves where the finger went.
    const exitSide = delta < 0 ? 'left' : 'right';
    const toNext = Math.sign(delta) === nextSign;

    if (toNext && hasNext && onNext) {
      slideOutThenIn(exitSide, onNext);
      return;
    }

    if (!toNext && hasPrev && onPrev) {
      slideOutThenIn(exitSide, onPrev);
      return;
    }

    applyStyle(0, 1, true);
  };

  return { ref: elementRef, onTouchStart, onTouchMove, onTouchEnd };
}
