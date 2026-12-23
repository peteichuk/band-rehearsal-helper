import { describe, expect, it } from 'vitest';
import { numberedTitle } from '@/lib/songs/songNumber';

describe('numberedTitle', () => {
  it('adds the position and the total', () => {
    expect(numberedTitle('Alpha', 3, 12)).toBe('\u2068№3/12\u2069 \u2068Alpha\u2069');
  });

  it('keeps the title alone outside a setlist', () => {
    expect(numberedTitle('Alpha', null, 0)).toBe('\u2068Alpha\u2069');
  });
});
