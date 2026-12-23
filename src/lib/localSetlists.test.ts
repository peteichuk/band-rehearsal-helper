// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

async function loadStore() {
  vi.resetModules();
  return import('./localSetlists');
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('storageScopeVersion', '1');
});

describe('removeSongsFromSetlist', () => {
  async function setup() {
    const store = await loadStore();
    const first = store.importSetlist('First', [
      { songName: 'Alpha', customIndex: 0 },
      { songName: 'Bravo', customIndex: 1 },
      { songName: 'Charlie', customIndex: 2 },
    ]);
    const other = store.importSetlist('Other', [{ songName: 'Alpha' }]);
    const songsOf = (id: string) => store.getLocalSetlistsSnapshot()[id].songs;
    return { store, first, other, songsOf };
  }

  it('removes only these songs and keeps the order of the others', async () => {
    const { store, first, other, songsOf } = await setup();
    const listener = vi.fn();
    store.subscribeLocalSetlists(listener);
    store.removeSongsFromSetlist(first.id, new Set(['Alpha', 'Charlie']));
    expect(songsOf(first.id)).toEqual([{ songName: 'Bravo', customIndex: 1 }]);
    expect(songsOf(other.id)).toEqual([{ songName: 'Alpha' }]);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('localSetlists::sheet:unassigned')).not.toContain('Charlie');
  });

  it('changes nothing for unknown names, an empty set or an unknown setlist', async () => {
    const { store, first, songsOf } = await setup();
    const before = songsOf(first.id);
    const listener = vi.fn();
    store.subscribeLocalSetlists(listener);
    store.removeSongsFromSetlist(first.id, new Set(['Gone']));
    store.removeSongsFromSetlist(first.id, new Set());
    store.removeSongsFromSetlist('nope', new Set(['Alpha']));
    expect(songsOf(first.id)).toEqual(before);
    expect(listener).not.toHaveBeenCalled();
  });
});
