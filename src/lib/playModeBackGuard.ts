// Browser Back and Forward do nothing in Play mode: the user must exit it
// with the button (a live host then confirms the stop). The listener is
// added when this module loads, before the router mounts, so it runs first
// and keeps the router from seeing the move.
let active = false;
// The index that React Router keeps in `history.state` for the open page.
let pageIndex: number | null = null;
let restoring = false;
let onBlocked: (() => void) | null = null;

const currentIndex = () => (window.history.state as { idx?: number } | null)?.idx ?? null;

window.addEventListener('popstate', event => {
  if (restoring) {
    restoring = false;
    event.stopImmediatePropagation();
    return;
  }
  if (!active) return;
  event.stopImmediatePropagation();
  const now = currentIndex();
  const delta = pageIndex !== null && now !== null ? pageIndex - now : 1;
  if (delta === 0) return;
  restoring = true;
  // A missing popstate must not leave the flag set.
  window.setTimeout(() => (restoring = false), 1000);
  window.history.go(delta);
  onBlocked?.();
});

/** Turn the guard on or off. Call it again after each navigation inside Play mode. */
export function setPlayModeBackGuard(on: boolean, blocked?: () => void) {
  active = on;
  pageIndex = on ? currentIndex() : null;
  onBlocked = on ? (blocked ?? null) : null;
}
