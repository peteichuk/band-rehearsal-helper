// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { applySongSettings, songHasDataInFile } from './songSettingsTransfer';
import { getWishlist, resetWishlist, setWishlist } from './localWishlist';

beforeEach(() => {
  localStorage.clear();
  resetWishlist();
});

describe('the heart in the file of one song', () => {
  it('comes back from an old file that also has a pin', () => {
    applySongSettings('Alpha', { favorites: ['Alpha'] }, 'merge');
    expect(getWishlist()).toEqual(['Alpha']);
  });

  it('goes away in the mode "replace" when the file has none', () => {
    setWishlist(['Alpha']);
    applySongSettings('Alpha', { tonalityPrefs: { Alpha: 'D' } }, 'replace');
    expect(getWishlist()).toEqual([]);
  });

  it('does not count a pin as data of the song', () => {
    expect(songHasDataInFile({ pinOverrides: { Alpha: true } } as object, 'Alpha')).toBe(false);
  });
});
