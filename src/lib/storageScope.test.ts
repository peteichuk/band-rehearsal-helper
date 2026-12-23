// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { deleteScopeData, scopeHasData } from './storageScope';

beforeEach(() => localStorage.clear());

describe('old pin data', () => {
  const key = 'localPinOverrides::sheet:one';

  it('goes away with the data of its sheet', () => {
    localStorage.setItem(key, JSON.stringify({ Alpha: true }));
    deleteScopeData('sheet:one');
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('does not count as data of a sheet', () => {
    localStorage.setItem(key, JSON.stringify({ Alpha: true }));
    expect(scopeHasData('sheet:one')).toBe(false);
  });
});
