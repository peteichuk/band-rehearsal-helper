import { describe, expect, it } from 'vitest';
import { isEffectivelyPinned, resolveEffectivePins } from '@/lib/songs/effectivePins';
import type { Song } from '@/types/song';

describe('effective pins', () => {
  it.each([
    [true, undefined, true],
    [false, undefined, false],
    [undefined, undefined, false],
    [true, false, false],
    [false, true, true],
  ])('sheet %s and local %s give %s', (sheet, local, expected) => {
    const song: Song = { Name: 'Alpha', PinedByDefault: sheet, _rowIndex: 2 };
    const overrides: Record<string, boolean> = local === undefined ? {} : { Alpha: local };
    expect(isEffectivelyPinned(song, overrides)).toBe(expected);
    expect(resolveEffectivePins([song], overrides).has('Alpha')).toBe(expected);
  });
});
