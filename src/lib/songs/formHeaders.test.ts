import { describe, expect, it } from 'vitest';
import { visibleHeaders } from '@/lib/songs/formHeaders';

describe('visibleHeaders', () => {
  it('leaves out the old pin columns and keeps all others, also unknown ones', () => {
    expect(
      visibleHeaders(['Name', 'PinedByDefault', 'Text', 'SortingPriority', 'My column'])
    ).toEqual(['Name', 'Text', 'My column']);
  });
});
