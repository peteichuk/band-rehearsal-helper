import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { CloudOff, Filter, Music, PlayCircle, Plus, RotateCw } from 'lucide-react';
import { FloatingAddButton } from '@/components/layout/FloatingAddButton';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { SongListSkeleton } from '@/components/song-list/SongListSkeleton';
import {
  ACTIVE_ICON_BUTTON_CLASS,
  NEUTRAL_ICON_BUTTON_CLASS,
} from '@/components/shared/iconButtonStyles';
import { TableIdPrompt } from '@/components/song-list/TableIdPrompt';
import { TableIdHelp } from '@/components/song-list/TableIdHelp';
import { SavedSheetPicker } from '@/components/song-list/SavedSheetPicker';
import { SearchBar } from '@/components/song-list/SearchBar';
import { GroupFilterSelect } from '@/components/song-list/GroupFilterSelect';
import { LanguageFilterSelect } from '@/components/song-list/LanguageFilterSelect';
import { SongList } from '@/components/song-list/SongList';
import { SetlistsView } from '@/components/setlists/SetlistsView';
import { EmptyState } from '@/components/shared/EmptyState';
import { CollapsiblePanel } from '@/components/shared/CollapsiblePanel';
import { ScrollToTopButton } from '@/components/shared/ScrollToTopButton';
import { useSongListContext } from '@/hooks/useSongListContext';
import { DEFAULT_PAGE_ACTIONS } from '@/types/pageActions';
import { getListScrollTop, getSetlistsScrollTop, saveListScrollTop } from '@/lib/scrollMemory';
import { applySongTonalityToParams } from '@/lib/songKeyPrefs';
import { cn } from '@/lib/utils';
import type { RootOutletContext } from '@/App';
import type { Song } from '@/types/song';

/** The public example sheet (also linked from README, the landing page and TableIdHelp). */
const DEMO_TABLE_ID = '1v3vPgo1TT92YsecQx-cXwYsEqV-uAmItvrdmZLZqVTQ';

export function SongListPage() {
  const { t } = useTranslation();
  const {
    allSongs,
    isLoading,
    isError,
    error,
    retry,
    tableId,
    setTableId,
    setPageActions,
    canEdit,
    openEditSong,
    openAddSong,
    catalogViewMode,
  } = useOutletContext<RootOutletContext>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // The header shows the name of the view when a sheet is open.
  const viewTitle = catalogViewMode === 'setlists' ? t('Setlists') : t('Songs');
  useEffect(() => {
    setPageActions({ ...DEFAULT_PAGE_ACTIONS, title: tableId ? viewTitle : null });
  }, [setPageActions, tableId, viewTitle]);

  // Restore wherever the list was scrolled to before leaving it — the song
  // library and the setlists tab each keep their own independent memory
  // (see scrollMemory.ts), picked by whichever tab is active on this mount.
  useEffect(() => {
    window.scrollTo({
      top: catalogViewMode === 'setlists' ? getSetlistsScrollTop() : getListScrollTop(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list = (searchParams.get('list') as 'search' | 'group' | null) ?? 'all';
  const q = searchParams.get('q') ?? '';
  const group = searchParams.get('group');
  const languagesParam = searchParams.get('languages') ?? '';
  const languages = languagesParam ? languagesParam.split(',') : [];
  const hasActiveFilters = Boolean(group || languages.length > 0);

  // Starts open when a shared link already carries a group/language filter,
  // collapsed otherwise — the whole point is to not take up space by default.
  const [isFiltersOpen, setIsFiltersOpen] = useState(hasActiveFilters);

  const visibleSongs = useSongListContext(allSongs, { list, q, group, languages });

  const selectSong = (song: Song) => {
    saveListScrollTop(window.scrollY);
    const next = applySongTonalityToParams(searchParams, song.Name);
    navigate(`/song/${encodeURIComponent(song.Name)}?${next.toString()}`, {
      state: { fromAppNav: true },
    });
  };

  // A cold load that failed with nothing cached to fall back on. Says what
  // most likely went wrong in plain words (the raw error is kept, small, for
  // bug reports) and offers the obvious next step.
  const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
  const loadError = (
    <EmptyState
      icon={CloudOff}
      title={t("Couldn't load the songs")}
      message={
        isOffline
          ? t("You're offline. Connect to the internet and try again.")
          : t(
              'Check that the link is right and the sheet is shared as "Anyone with the link can view".'
            )
      }
    >
      <Button variant="outline" onClick={retry}>
        <RotateCw />
        {t('Try again')}
      </Button>
      <p className="basis-full text-xs text-muted-foreground break-words">
        {t('Error: {{message}}', { message: String(error) })}
      </p>
    </EmptyState>
  );

  if (!tableId) {
    return (
      <>
        <h1 className="sr-only">Band Rehearsal Helper</h1>
        <PageContainer>
          <div className="mb-4 flex justify-center">
            <TableIdPrompt initialValue="" onLoad={setTableId} loading={isLoading} />
          </div>
          {/* A device that already has saved sheets: open one with one tap. */}
          <div className="mx-auto mb-4 max-w-md">
            <SavedSheetPicker currentId={null} onSelect={setTableId} disabled={isLoading} />
          </div>
          <EmptyState
            title={t('No table ID provided')}
            message={t('Please enter a Google Sheets ID or URL to load songs.')}
          >
            {/* First-run shortcut: see the app working before setting up a sheet. */}
            <Button variant="outline" onClick={() => setTableId(DEMO_TABLE_ID)}>
              <PlayCircle />
              {t('Open the demo songbook')}
            </Button>
          </EmptyState>
          <TableIdHelp />
        </PageContainer>
      </>
    );
  }

  return (
    <>
      <h1 className="sr-only">Band Rehearsal Helper</h1>
      <PageContainer className="space-y-2">
        {/*
        Keyed on the view mode so switching Songs/Setlists remounts this
        wrapper and replays the entrance animation — a lightweight "content
        switch" effect to match the navigation. Slide
        direction follows the order of the items (Songs first, Setlists second).
      */}
        <div
          key={catalogViewMode}
          className={cn(
            'animate-in fade-in duration-200',
            catalogViewMode === 'setlists' ? 'slide-in-from-end-4' : 'slide-in-from-start-4'
          )}
        >
          {catalogViewMode === 'setlists' ? (
            <>
              {isLoading && <SongListSkeleton />}
              {isError && loadError}
              {!isLoading && !isError && <SetlistsView allSongs={allSongs} />}
            </>
          ) : (
            <>
              <div className="sticky top-14 z-20 -mx-4 px-4 bg-background pt-2 pb-2 mb-2 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <SearchBar
                      value={q}
                      disabled={isLoading || allSongs.length === 0}
                      onChange={value => {
                        setSearchParams(prev => {
                          const next = new URLSearchParams(prev);
                          if (value) {
                            next.set('list', 'search');
                            next.set('q', value);
                            next.delete('group');
                            next.delete('languages');
                          } else {
                            next.delete('list');
                            next.delete('q');
                          }
                          return next;
                        });
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    title={isFiltersOpen ? t('Hide filters') : t('Show filters')}
                    onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                    aria-label={isFiltersOpen ? t('Hide filters') : t('Show filters')}
                    aria-expanded={isFiltersOpen}
                    className={cn(
                      'p-2.5',
                      isFiltersOpen || hasActiveFilters
                        ? ACTIVE_ICON_BUTTON_CLASS
                        : NEUTRAL_ICON_BUTTON_CLASS
                    )}
                  >
                    <Filter className="w-5 h-5" />
                  </button>
                  {/* From 1280 px: "Add Song" next to the search. Below, it is the round "+". */}
                  {canEdit && (
                    <Button className="hidden xl:inline-flex" onClick={openAddSong}>
                      <Plus />
                      {t('Add Song')}
                    </Button>
                  )}
                </div>

                <CollapsiblePanel open={isFiltersOpen}>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <GroupFilterSelect
                      songs={allSongs}
                      value={group}
                      onChange={value => {
                        setSearchParams(prev => {
                          const next = new URLSearchParams(prev);
                          if (value) {
                            next.set('list', 'group');
                            next.set('group', value);
                            next.delete('q');
                          } else {
                            next.delete('list');
                            next.delete('group');
                          }
                          return next;
                        });
                      }}
                    />
                    <LanguageFilterSelect
                      songs={allSongs}
                      value={languages}
                      onChange={next => {
                        setSearchParams(prev => {
                          const merged = new URLSearchParams(prev);
                          if (next.length > 0) merged.set('languages', next.join(','));
                          else merged.delete('languages');
                          return merged;
                        });
                      }}
                    />
                  </div>
                </CollapsiblePanel>
              </div>

              {isLoading && <SongListSkeleton />}
              {isError && loadError}

              {!isLoading && !isError && allSongs.length === 0 && (
                <EmptyState
                  icon={Music}
                  title={t('No songs yet')}
                  message={canEdit ? t('Add the first song to this sheet.') : undefined}
                >
                  {canEdit && (
                    <Button onClick={openAddSong}>
                      <Plus />
                      {t('Add Song')}
                    </Button>
                  )}
                </EmptyState>
              )}

              {!isLoading && !isError && allSongs.length > 0 && (
                <SongList
                  songs={visibleSongs}
                  selectedSong={null}
                  onSelect={selectSong}
                  canEdit={canEdit}
                  onEdit={openEditSong}
                  highlightQuery={list === 'search' ? q : ''}
                />
              )}

              <ScrollToTopButton />
            </>
          )}
        </div>
      </PageContainer>
      {canEdit && catalogViewMode === 'library' && (
        <FloatingAddButton label={t('Add Song')} onClick={openAddSong} />
      )}
    </>
  );
}
