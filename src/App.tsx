import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  HashRouter,
  Outlet,
  Route,
  Routes,
  matchPath,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Direction } from 'radix-ui';
import { SongListPage } from '@/pages/SongListPage';
import { SongDetailPage } from '@/pages/SongDetailPage';
import { SetlistDetailPage } from '@/pages/SetlistDetailPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { Header } from '@/components/layout/Header';
import { BottomTabBar } from '@/components/layout/BottomTabBar';
import { Loader } from '@/components/layout/Loader';
import { PullToRefreshIndicator } from '@/components/layout/PullToRefreshIndicator';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { MetronomeModal } from '@/components/metronome/MetronomeModal';
import { ShareModal } from '@/components/modals/ShareModal';
import { LocalePromptModal } from '@/components/modals/LocalePromptModal';
import { SongFormDialog } from '@/components/song-form/SongFormDialog';
import { Toaster } from '@/components/shared/Toaster';
import { ConfirmDialogHost } from '@/components/shared/ConfirmDialogHost';
import { useSongsQuery } from '@/hooks/useSongsQuery';
import { useMetronome } from '@/hooks/useMetronome';
import { stopMetronome } from '@/lib/metronomeControl';
import { useDarkMode } from '@/hooks/useDarkMode';
import { useLocale } from '@/hooks/useLocale';
import { isAmbiguousSystemLocale, localeDirection } from '@/lib/locale';
import { useWakeLock } from '@/hooks/useWakeLock';
import { useGoogleAuth } from '@/hooks/useGoogleAuth';
import { useEditAccess } from '@/hooks/useEditAccess';
import { extractSheetId } from '@/lib/google/sheetId';
import { useSheetTitle } from '@/hooks/useSheetTitle';
import { appendSong, updateSong } from '@/lib/google/sheetsWrite';
import { useEffectivePinsSet } from '@/hooks/useEffectivePins';
import { setCatalogViewMode, useAppPreferences } from '@/lib/appPreferences';
import { MenuProvider, useSetMenuOpen } from '@/contexts/MenuContext';
import { sortForDisplay } from '@/lib/songs/sortAndFilter';
import { showToast } from '@/lib/toast';
import { markSplashReady } from '@/lib/splash';
import { setActiveScope, sheetScope } from '@/lib/storageScope';
import { markSheetOpened } from '@/lib/savedSheets';
import { DEFAULT_PAGE_ACTIONS, type CatalogViewMode, type PageActions } from '@/types/pageActions';
import type { Song } from '@/types/song';

export interface RootOutletContext {
  allSongs: Song[];
  isLoading: boolean;
  /** True only when loading failed with no songs at all to show (see isBlockingError). */
  isError: boolean;
  error: unknown;
  /** Re-runs the songs fetch (the error state's "Try again"). */
  retry: () => void;
  tableId: string | null;
  setTableId: (tableId: string) => void;
  setPageActions: (actions: PageActions) => void;
  canEdit: boolean;
  openAddSong: () => void;
  openEditSong: (song: Song) => void;
  onOpenMetronome: () => void;
  isMetronomePlaying: boolean;
  /** Play mode (stage UI: hidden header, big prev/next + metronome buttons) — only ever on while a song is open. */
  isPlayMode: boolean;
  exitPlayMode: () => void;
  catalogViewMode: CatalogViewMode;
  setCatalogViewMode: (mode: CatalogViewMode) => void;
}

function RootLayout() {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const tableId = searchParams.get('tableId');
  const queryClient = useQueryClient();

  // Each sheet has its own favorites, setlists, notes and other per-song data
  // (storageScope.ts). A layout effect switches the stores before the paint,
  // so the old sheet's data never shows with the new sheet's songs.
  useLayoutEffect(() => {
    setActiveScope(sheetScope(tableId));
  }, [tableId]);

  const { data, isLoading, isFetching, isSuccess, isError, error, errorUpdatedAt, refetch } =
    useSongsQuery(tableId);
  const rawSongs = data?.songs ?? [];
  // Only a failure with nothing to show is a page-level error. A failed
  // background refresh (cached/previous songs still on screen) stays out of
  // the way — the list keeps working, and a toast says it's not fresh.
  const hasData = data !== undefined;
  const isBlockingError = isError && !hasData;
  const effectivePinnedNames = useEffectivePinsSet(rawSongs);
  const allSongs = useMemo(
    () => sortForDisplay(rawSongs, effectivePinnedNames),
    [rawSongs, effectivePinnedNames]
  );
  const headers = data?.headers ?? [];

  // Derived straight from the route + allSongs (not from SongDetailPage's
  // pageActions, which lags a render behind on navigation) so the metronome
  // always gets the right song's BPM/TimeSignature the instant resetKey
  // changes on prev/next/swipe — no stale-then-corrected two-render race.
  const songRouteMatch = matchPath('/song/:songName', location.pathname);
  const currentSong = songRouteMatch
    ? (allSongs.find(
        candidate => candidate.Name === decodeURIComponent(songRouteMatch.params.songName ?? '')
      ) ?? null)
    : null;

  const auth = useGoogleAuth();
  const canEdit = useEditAccess(tableId, auth.accessToken);
  const { data: sheetTitle } = useSheetTitle(tableId, auth.accessToken, canEdit);

  const [pageActions, setPageActions] = useState<PageActions>(DEFAULT_PAGE_ACTIONS);
  const { catalogViewMode, localePromptSeen } = useAppPreferences();
  const metronome = useMetronome(location.pathname);
  const [isMetronomePlaying, setIsMetronomePlaying] = useState(false);
  const [isPlayModeOn, setIsPlayModeOn] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | 'new' | null>(null);
  const setMenuOpen = useSetMenuOpen();

  // Play mode only makes sense on a song page — derived from the route (not
  // `currentSong`, which is briefly null while the songs refetch) so leaving
  // the song, by any means, switches it off.
  const isPlayMode = isPlayModeOn && songRouteMatch !== null;
  useEffect(() => {
    if (isPlayModeOn && songRouteMatch === null) setIsPlayModeOn(false);
  }, [isPlayModeOn, songRouteMatch]);
  // Leaving Play mode (the exit button, or navigating away) stops a running
  // metronome — it was started for the performance, and shouldn't keep
  // clicking on into the normal browsing UI.
  const wasPlayModeRef = useRef(false);
  useEffect(() => {
    if (wasPlayModeRef.current && !isPlayMode) stopMetronome();
    wasPlayModeRef.current = isPlayMode;
  }, [isPlayMode]);
  const enterPlayMode = () => {
    // The engine lives in the metronome panel, which mounts lazily (on first
    // open) — Play mode needs it running without showing the dialog.
    metronome.mount();
    setIsPlayModeOn(true);
  };

  useDarkMode();
  useLocale();
  useWakeLock();

  // Any refresh that fails while songs are already on screen (pull-to-refresh,
  // the header's refresh button, or React Query's own background refetch of
  // a cached list on launch) would otherwise fail silently — the page's
  // inline error state is only for a cold load with no data at all.
  useEffect(() => {
    if (isError && hasData) {
      showToast(t("Couldn't refresh — check your connection."), 'error');
    }
    // Keyed on errorUpdatedAt so each new failure toasts exactly once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorUpdatedAt]);

  // Ends the launch splash (src/lib/splash.ts) once there's something real to
  // show: the songs are in (from the local cache or the network), there's no
  // sheet to load yet, or loading failed and the page shows its error state.
  // Effects run after the frame is committed, so the app is already painted
  // under the splash by then.
  // Saved only after the sheet loads, so a typo or a broken link does not
  // add a junk entry to the saved sheets.
  useEffect(() => {
    if (tableId && isSuccess) markSheetOpened(tableId);
  }, [tableId, isSuccess]);

  const isContentReady = !tableId || isSuccess || isError;
  useEffect(() => {
    if (isContentReady) markSplashReady();
  }, [isContentReady]);

  const handlePullToRefresh = useCallback(() => refetch().then(() => undefined), [refetch]);
  // Drag-reorder/swipe-to-delete suppression lives inside usePullToRefresh
  // itself (a synchronous check against the interaction lock on every touch
  // event) rather than as a `disabled` prop here — see its comment for why.
  const pullToRefresh = usePullToRefresh<HTMLElement>({
    onRefresh: handlePullToRefresh,
    // Pulling down mid-song (e.g. auto-scroll paused at the top) must never reload the sheet.
    disabled: !tableId || isPlayMode,
  });

  const setTableId = (next: string) => {
    const newId = extractSheetId(next);
    // Loading a new sheet while on a song/setlist detail page would otherwise
    // leave the URL pointing at content that no longer exists once the new
    // sheet's songs load — send the user back to the catalog instead.
    if (location.pathname !== '/') {
      const merged = new URLSearchParams(searchParams);
      merged.set('tableId', newId);
      setMenuOpen(false);
      setTimeout(() => {
        navigate(`/?${merged.toString()}`);
      }, 400);
      return;
    }
    setSearchParams(prev => {
      const merged = new URLSearchParams(prev);
      merged.set('tableId', newId);
      return merged;
    });
  };

  const handleFormSubmit = async (values: Record<string, unknown>) => {
    if (!tableId || !auth.accessToken || !sheetTitle) {
      throw new Error(t('Not ready to save yet — try again in a moment.'));
    }
    if (editingSong === 'new') {
      await appendSong(tableId, auth.accessToken, sheetTitle, headers, values);
    } else if (editingSong) {
      await updateSong(
        tableId,
        auth.accessToken,
        sheetTitle,
        headers,
        editingSong._rowIndex,
        values
      );

      // Renaming the song currently open on its detail page would otherwise
      // leave the URL pointing at a name that no longer exists once the
      // list below refetches, so the page loses its song.
      const newName = String(values.Name ?? '');
      const oldPath = `/song/${encodeURIComponent(editingSong.Name)}`;
      if (newName && newName !== editingSong.Name && location.pathname === oldPath) {
        navigate(`/song/${encodeURIComponent(newName)}${location.search}`, { replace: true });
      }
    }
    await queryClient.invalidateQueries({ queryKey: ['songs', tableId] });
  };

  const context: RootOutletContext = {
    allSongs,
    isLoading,
    isError: isBlockingError,
    error,
    retry: () => void refetch(),
    tableId,
    setTableId,
    setPageActions,
    canEdit,
    openAddSong: () => setEditingSong('new'),
    openEditSong: song => setEditingSong(song),
    onOpenMetronome: metronome.open,
    isMetronomePlaying,
    isPlayMode,
    exitPlayMode: () => setIsPlayModeOn(false),
    catalogViewMode,
    setCatalogViewMode,
  };

  // Radix primitives (Select, Dialog, menus) read the direction from this
  // provider, not from <html>. `i18n.language` changes together with the
  // strings and with `<html dir>` (see useLocale).
  return (
    <Direction.Provider dir={localeDirection(i18n.language)}>
      <div className="flex flex-col min-h-screen">
        {!isPlayMode && (
          <Header
            pageActions={pageActions}
            tableId={tableId}
            onTableIdChange={setTableId}
            onOpenShare={() => setIsShareOpen(true)}
            // While it's running, the header button doubles as a Stop button; once
            // stopped, the next press opens the dialog as usual.
            onOpenMetronome={() => (isMetronomePlaying ? stopMetronome() : metronome.open())}
            isMetronomePlaying={isMetronomePlaying}
            onRefresh={() => void refetch()}
            canPlayMode={songRouteMatch !== null}
            onEnterPlayMode={enterPlayMode}
            isTableFetching={isFetching}
            isTableLoaded={isSuccess}
            auth={auth}
            canEdit={canEdit}
            onAddSong={() => setEditingSong('new')}
          />
        )}

        <main
          ref={pullToRefresh.containerRef}
          // No overflow-y-auto here: per usePullToRefresh's own comment, this
          // element never actually scrolls — the min-h-screen wrapper just
          // grows past the viewport and it's the document/window that
          // scrolls instead. overflow-y-auto did nothing useful but *did*
          // make this the containing block for any position:sticky
          // descendant's offsets (e.g. the library page's sticky search bar),
          // which broke them — they'd stick relative to this (stationary)
          // box instead of the viewport.
          className="flex-1 overflow-x-clip relative"
        >
          <PullToRefreshIndicator
            pullDistance={pullToRefresh.pullDistance}
            isDragging={pullToRefresh.isDragging}
            isRefreshing={pullToRefresh.isRefreshing}
            threshold={pullToRefresh.threshold}
          />
          <div
            style={{
              transform: pullToRefresh.pullDistance
                ? `translateY(${pullToRefresh.pullDistance}px)`
                : undefined,
              transition: pullToRefresh.isDragging ? 'none' : 'transform 200ms ease-out',
            }}
          >
            {/* A new sheet remounts the page, so no page keeps state of the old sheet. */}
            <Outlet key={tableId ?? ''} context={context} />
          </div>
        </main>

        <BottomTabBar
          value={catalogViewMode}
          onChange={setCatalogViewMode}
          visible={!pageActions.showBack}
        />

        {/* The catalog shows its own skeleton list while loading; the blocking
            overlay is only for the detail pages, which have nothing to show
            until their song arrives. */}
        <Loader visible={isLoading && location.pathname !== '/'} />
        <MetronomeModal
          open={metronome.isOpen}
          onClose={metronome.close}
          hasOpenedOnce={metronome.hasOpenedOnce}
          resetKey={location.pathname}
          bpm={currentSong?.BPM ?? null}
          timeSignature={currentSong?.TimeSignature ?? null}
          songName={currentSong?.Name ?? null}
          onPlayingChange={setIsMetronomePlaying}
        />
        <ShareModal
          open={isShareOpen}
          onOpenChange={setIsShareOpen}
          title={pageActions.shareTitle}
        />
        <SongFormDialog
          open={editingSong !== null}
          onOpenChange={open => !open && setEditingSong(null)}
          headers={headers}
          initialSong={editingSong === 'new' ? null : editingSong}
          onSubmit={handleFormSubmit}
        />
        {/* After every other dialog, so a confirm opened from one stacks on top of it. */}
        <ConfirmDialogHost />
        <Toaster raised={isPlayMode} />
        <LocalePromptModal open={!localePromptSeen && isAmbiguousSystemLocale()} />
      </div>
    </Direction.Provider>
  );
}

function App() {
  return (
    <MenuProvider>
      <HashRouter>
        <Routes>
          <Route element={<RootLayout />}>
            <Route path="/" element={<SongListPage />} />
            <Route path="/song/:songName" element={<SongDetailPage />} />
            <Route path="/setlists/:setlistId" element={<SetlistDetailPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/settings/:section" element={<SettingsPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </MenuProvider>
  );
}

export default App;
