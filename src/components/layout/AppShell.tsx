import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AddSheetDialog } from '@/components/song-list/AddSheetDialog';
import { ShareModal } from '@/components/modals/ShareModal';
import { ShellContext, type Shell, type ShellData } from '@/contexts/ShellActionsContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { renameSavedSheet, setPendingSheetName } from '@/lib/savedSheets';
import { cn } from '@/lib/utils';
import { BottomBar, useBottomBarVisible } from './BottomBar';
import { DESKTOP_NAV_QUERY } from './breakpoints';
import { MoreSheet } from './MoreSheet';
import { Sidebar } from './Sidebar';

/**
 * The frame of the app: the sidebar from 768 px, the bottom bar below, and
 * the content column. The dialogs that the navigation opens live here.
 */
export function AppShell({
  data,
  isPlayMode,
  shareTitle,
  children,
}: {
  data: ShellData;
  /** Play mode hides the navigation: the stage view gets the full width. */
  isPlayMode: boolean;
  shareTitle: string | null;
  children: ReactNode;
}) {
  const isDesktop = useMediaQuery(DESKTOP_NAV_QUERY);
  const barVisible = useBottomBarVisible(isPlayMode) && !isDesktop;
  // The room stays while the keyboard hides the bar, so the content does not jump.
  const barReserved = useBottomBarVisible(isPlayMode, false) && !isDesktop;
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  useEffect(() => {
    if (isDesktop) setIsMoreOpen(false);
  }, [isDesktop]);

  const shell = useMemo<Shell>(
    () => ({
      ...data,
      openShare: () => setIsShareOpen(true),
      openAddSheet: () => setIsAddSheetOpen(true),
    }),
    [data]
  );

  // "Add sheet": the dialog already loaded the sheet (it is in the query
  // cache), so it opens at once. The name is saved with it (savedSheets.ts).
  // The open sheet only gets its new name.
  const addSheet = (id: string, name: string) => {
    if (id === data.tableId) {
      if (name) renameSavedSheet(id, name);
      return;
    }
    setPendingSheetName(id, name);
    data.selectSheet(id);
  };

  return (
    <ShellContext.Provider value={shell}>
      <div className="flex min-h-screen">
        {isDesktop && !isPlayMode && <Sidebar />}
        <div
          className={cn(
            'flex min-w-0 flex-1 flex-col',
            barReserved && 'pb-[calc(4.5rem+env(safe-area-inset-bottom))]'
          )}
        >
          {children}
        </div>
      </div>
      {barVisible && <BottomBar moreOpen={isMoreOpen} onOpenMore={() => setIsMoreOpen(true)} />}
      {!isDesktop && <MoreSheet open={isMoreOpen} onOpenChange={setIsMoreOpen} />}
      <ShareModal open={isShareOpen} onOpenChange={setIsShareOpen} title={shareTitle} />
      <AddSheetDialog
        open={isAddSheetOpen}
        onOpenChange={setIsAddSheetOpen}
        currentTableId={data.tableId}
        onAdd={addSheet}
      />
    </ShellContext.Provider>
  );
}
