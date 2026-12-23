// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

async function loadStore() {
  vi.resetModules();
  return import('./appPreferences');
}

beforeEach(() => localStorage.clear());

describe('navigation panel preferences', () => {
  it('gives defaults to a stored object without the new fields and keeps the other values', async () => {
    localStorage.setItem('appPreferences', JSON.stringify({ theme: 'dark' }));
    const store = await loadStore();
    const preferences = store.getAppPreferencesSnapshot();
    expect(preferences.sidebarCollapsed).toBeNull();
    expect(preferences.songInspectorCollapsed).toBe(false);
    expect(preferences.theme).toBe('dark');
  });

  it('saves the choices and tells the listeners', async () => {
    const store = await loadStore();
    const listener = vi.fn();
    store.subscribeAppPreferences(listener);
    store.setSidebarCollapsed(true);
    store.setSongInspectorCollapsed(true);
    expect(listener).toHaveBeenCalledTimes(2);
    const saved = JSON.parse(localStorage.getItem('appPreferences') ?? '{}');
    expect(saved.sidebarCollapsed).toBe(true);
    expect(saved.songInspectorCollapsed).toBe(true);
  });

  it('keeps the choices out of a backup file', async () => {
    const store = await loadStore();
    store.setSidebarCollapsed(true);
    const backup = store.getBackupAppPreferences();
    expect(backup).not.toHaveProperty('sidebarCollapsed');
    expect(backup).not.toHaveProperty('songInspectorCollapsed');
  });
});
