// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

async function loadStore() {
  vi.resetModules();
  const scope = await import('./storageScope');
  const store = await import('./localWishlist');
  return { ...store, setActiveScope: scope.setActiveScope };
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('storageScopeVersion', '1');
});

describe('wishlist', () => {
  it('keeps the songs that the old version saved as favorites', async () => {
    localStorage.setItem('localFavorites::sheet:unassigned', JSON.stringify(['Alpha', 'Bravo']));
    const store = await loadStore();
    expect(store.getWishlist()).toEqual(['Alpha', 'Bravo']);
  });

  it('adds a song to the end of the saved list and shows it first', async () => {
    const store = await loadStore();
    store.toggleWishlist('Alpha');
    store.toggleWishlist('Bravo');
    expect(store.getWishlist()).toEqual(['Alpha', 'Bravo']);
    expect(store.wishlistNewestFirst(store.getWishlistSnapshot())).toEqual(['Bravo', 'Alpha']);
  });

  it('makes a song that comes back the newest one', async () => {
    const store = await loadStore();
    store.toggleWishlist('Alpha');
    store.toggleWishlist('Bravo');
    store.toggleWishlist('Alpha');
    store.toggleWishlist('Alpha');
    expect(store.wishlistNewestFirst(store.getWishlistSnapshot())).toEqual(['Alpha', 'Bravo']);
  });

  it('keeps one list for each sheet', async () => {
    const store = await loadStore();
    store.setActiveScope('sheet:one');
    store.toggleWishlist('Alpha');
    store.setActiveScope('sheet:two');
    expect(store.getWishlist()).toEqual([]);
    store.setActiveScope('sheet:one');
    expect(store.getWishlist()).toEqual(['Alpha']);
  });
});
