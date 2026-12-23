import { createContext, useContext } from 'react';
import type { GoogleAuthState } from '@/hooks/useGoogleAuth';

/** What the navigation (header, sidebar, More sheet) needs from the app. */
export interface Shell {
  /** The open sheet, or null. */
  tableId: string | null;
  /** The number of songs of the open sheet. Null while the sheet is not loaded. */
  songCount: number | null;
  isFetching: boolean;
  selectSheet: (tableId: string) => void;
  auth: GoogleAuthState;
  canEdit: boolean;
  openShare: () => void;
  openAddSheet: () => void;
  refreshSongs: () => void;
}

export type ShellData = Omit<Shell, 'openShare' | 'openAddSheet'>;

export const ShellContext = createContext<Shell | null>(null);

export function useShell(): Shell {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error('useShell must be used within AppShell');
  return shell;
}
