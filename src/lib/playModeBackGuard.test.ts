// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setPlayModeBackGuard } from './playModeBackGuard';

// The router: it must not see a move that the guard blocks.
const router = vi.fn();
window.addEventListener('popstate', router);

const go = vi.spyOn(window.history, 'go').mockImplementation(() => {});
const moveTo = (idx: number) => {
  window.history.replaceState({ idx }, '');
  window.dispatchEvent(new PopStateEvent('popstate'));
};

beforeEach(() => {
  setPlayModeBackGuard(false);
  router.mockClear();
  go.mockClear();
  window.history.replaceState({ idx: 3 }, '');
});

describe('setPlayModeBackGuard', () => {
  it('lets Back pass while the guard is off', () => {
    moveTo(2);
    expect(router).toHaveBeenCalledTimes(1);
    expect(go).not.toHaveBeenCalled();
  });

  it('returns to the open page after Back and tells the caller', () => {
    const blocked = vi.fn();
    setPlayModeBackGuard(true, blocked);
    moveTo(2);
    expect(go).toHaveBeenCalledWith(1);
    moveTo(3); // the move that go() makes
    expect(router).not.toHaveBeenCalled();
    expect(blocked).toHaveBeenCalledTimes(1);
  });

  it('returns after Forward too', () => {
    setPlayModeBackGuard(true);
    moveTo(5);
    expect(go).toHaveBeenCalledWith(-2);
    moveTo(3);
    expect(router).not.toHaveBeenCalled();
  });
});
