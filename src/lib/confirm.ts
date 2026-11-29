/**
 * In-app replacement for `window.confirm` — same one-line call shape, but
 * resolves a Promise and renders through <ConfirmDialogHost/> (mounted once
 * in App.tsx), so it matches the app's own dialogs and theme, and its
 * buttons are in the app's language instead of the browser's "OK/Cancel".
 *
 *   if (await confirmAction(t('Delete…?'), { confirmLabel: t('Delete') })) …
 *
 * Same module-level pub-sub shape as lib/toast.ts. A second request while
 * one is open cancels the first (resolves it `false`) rather than queueing.
 */
export interface ConfirmRequest {
  message: string;
  /** Text of the confirming button; ConfirmDialogHost falls back to "OK". */
  confirmLabel?: string;
  /** Red confirm button — for anything that deletes/resets data. Default true. */
  destructive?: boolean;
  resolve: (confirmed: boolean) => void;
}

type Listener = () => void;

let current: ConfirmRequest | null = null;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach(listener => listener());
}

export function confirmAction(
  message: string,
  options: { confirmLabel?: string; destructive?: boolean } = {}
): Promise<boolean> {
  current?.resolve(false);
  return new Promise(resolve => {
    current = { message, destructive: true, ...options, resolve };
    notify();
  });
}

/** Called by the host once the user picks (or dismisses: Esc/overlay/✕ = false). */
export function settleConfirm(confirmed: boolean) {
  const request = current;
  if (!request) return;
  current = null;
  request.resolve(confirmed);
  notify();
}

export function subscribeConfirm(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getConfirmSnapshot() {
  return current;
}
