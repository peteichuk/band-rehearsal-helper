import { registerScopedStore, scopedKey } from '@/lib/storageScope';

// The wishlist was "favorites" before. The key stays, so no data is lost.
const STORAGE_KEY = 'localFavorites' as const;

type Listener = () => void;

function loadWishlist(): Set<string> {
  try {
    const raw = localStorage.getItem(scopedKey(STORAGE_KEY));
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

let wishlist = loadWishlist();
const listeners = new Set<Listener>();

// Another sheet is open: show its wishlist.
registerScopedStore(() => {
  wishlist = loadWishlist();
  listeners.forEach(listener => listener());
});

function persist() {
  try {
    localStorage.setItem(scopedKey(STORAGE_KEY), JSON.stringify(Array.from(wishlist)));
  } catch {
    // ignore (e.g. storage disabled/full)
  }
  listeners.forEach(listener => listener());
}

export function toggleWishlist(name: string) {
  // Build a new Set rather than mutating in place — useSyncExternalStore
  // compares snapshots by reference, so an in-place mutation wouldn't be
  // seen as a change and the UI would silently fail to re-render.
  const next = new Set(wishlist);
  if (next.has(name)) next.delete(name);
  else next.add(name);
  wishlist = next;
  persist();
}

export function getWishlist(): string[] {
  return Array.from(wishlist);
}

export function setWishlist(names: string[]) {
  wishlist = new Set(names);
  persist();
}

export function resetWishlist() {
  wishlist = new Set();
  persist();
}

export function subscribeWishlist(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getWishlistSnapshot(): Set<string> {
  return wishlist;
}

/** The songs keep the order in which the user added them. */
export function wishlistNewestFirst(names: Set<string>): string[] {
  return Array.from(names).reverse();
}
