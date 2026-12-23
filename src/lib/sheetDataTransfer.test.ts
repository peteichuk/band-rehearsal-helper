// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import {
  applySheetData,
  presentSheetDataOf,
  readActiveSheetData,
  sheetDataSelectionOf,
} from './sheetDataTransfer';
import { getWishlist, resetWishlist, setWishlist } from './localWishlist';
import type { ExportedSheetData } from './settingsBackupFormat';

const t = ((key: string) => key) as unknown as TFunction;
const all = sheetDataSelectionOf(true);
const oldFile = { favorites: ['Alpha'], pinOverrides: { Bravo: true } } as ExportedSheetData;

beforeEach(() => {
  localStorage.clear();
  resetWishlist();
});

describe('wishlist in a backup', () => {
  it('reads an old file with pins: hearts come back, pin data is ignored', () => {
    applySheetData(oldFile, all, 'merge', t);
    expect(getWishlist()).toEqual(['Alpha']);
    expect(Object.keys(localStorage).some(key => key.startsWith('localPinOverrides'))).toBe(false);
  });

  it('adds to the wishlist and keeps the songs that are there', () => {
    setWishlist(['Charlie']);
    applySheetData(oldFile, all, 'merge', t);
    expect(getWishlist()).toEqual(['Charlie', 'Alpha']);
  });

  it('writes favorites and no pins', () => {
    setWishlist(['Alpha']);
    const data = readActiveSheetData(all);
    expect(data.favorites).toEqual(['Alpha']);
    expect(data).not.toHaveProperty('pinOverrides');
  });

  it('finds no data in a file that has only pins', () => {
    const present = presentSheetDataOf({ pinOverrides: { Bravo: true } } as ExportedSheetData);
    expect(Object.values(present).some(Boolean)).toBe(false);
  });
});
