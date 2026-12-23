import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import {
  useOutletContext,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { SlidersHorizontal, Tag } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { SongSettings } from '@/components/song-detail/SongSettings';
import { SongKeyBpm } from '@/components/song-detail/SongKeyBpm';
import { SongBar } from '@/components/song-detail/SongBar';
import { SongSheet } from '@/components/song-detail/SongSheet';
import { useTransposeSelection } from '@/components/song-detail/TransposeControls';
import { WishlistButton } from '@/components/song-list/WishlistButton';
import { Skeleton } from '@/components/ui/skeleton';
import { SongOverflowMenu } from '@/components/song-detail/SongOverflowMenu';
import { SongContent } from '@/components/song-detail/SongContent';
import { PlayModeBar } from '@/components/play-mode/PlayModeBar';
import { PlayModeSongBanner } from '@/components/play-mode/PlayModeSongBanner';
import { useAutoScrollState } from '@/hooks/useAutoScroll';
import { numberedTitle } from '@/lib/songs/songNumber';
import { EmptyState } from '@/components/shared/EmptyState';
import { useSongNavigation } from '@/hooks/useSongNavigation';
import { useSwipeNavigation } from '@/hooks/useSwipeNavigation';
import { useTextDirection } from '@/hooks/useTextDirection';
import { useSongDisplayConfig } from '@/hooks/useSongDisplayConfig';
import { useGlobalDisplayDefaults } from '@/hooks/useGlobalDisplayDefaults';
import { songsInOrder, sortSetlistSongs } from '@/lib/songs/sortAndFilter';
import { getWishlistSnapshot, wishlistNewestFirst } from '@/lib/localWishlist';
import { useLocalGroups } from '@/hooks/useLocalGroups';
import { useLocalSetlists } from '@/hooks/useLocalSetlists';
import { GroupEditorDialog } from '@/components/shared/GroupEditorDialog';
import {
  applySongTonalityToParams,
  deleteSongTonalityPref,
  getSongTonalityPref,
  setSongTonalityPref,
} from '@/lib/songKeyPrefs';
import {
  setChordDiagramInline,
  setChordDiagramInstrument,
  setChordDiagramScale,
  setHideChordLine,
  setHideTextLine,
  setChordStripVisible,
  setSongInspectorCollapsed,
  useAppPreferences,
} from '@/lib/appPreferences';
import { getTransposeOptionForSteps, wrapCapoSteps } from '@/lib/chords/transpose';
import { cn } from '@/lib/utils';
import { NEUTRAL_ICON_BUTTON_CLASS } from '@/components/shared/iconButtonStyles';
import { GROUP_CHIP_CLASS, LABEL_CHIP_CLASS } from '@/components/shared/chipStyles';
import type { RootOutletContext } from '@/App';
import type { TransposeOption } from '@/lib/chords/transpose';
import type { Song } from '@/types/song';

export function SongDetailPage() {
  const { t } = useTranslation();
  const {
    allSongs,
    isLoading,
    setPageActions,
    canEdit,
    openEditSong,
    isPlayMode,
    exitPlayMode,
    enterPlayMode,
  } = useOutletContext<RootOutletContext>();
  const { songName } = useParams<{ songName: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Set by selectSong/goToSong (list, prev/next, swipe) — anything that's
  // genuinely navigating within the app, as opposed to a cold landing on
  // this song's bare URL (fresh load, refresh, bookmark, external link).
  const navState = location.state as {
    fromAppNav?: boolean;
    setlistId?: string;
    fromWishlist?: boolean;
  } | null;
  const cameFromInAppNav = Boolean(navState?.fromAppNav);
  // Only trusted while we actually navigated here in-app — a cold landing
  // (back button from the setlist's own back arrow, external link) has no
  // state at all, so this naturally falls back to all songs.
  const setlistId = cameFromInAppNav ? navState?.setlistId : undefined;
  const fromWishlist = cameFromInAppNav && Boolean(navState?.fromWishlist);

  // Prev/next walks all songs, A to Z. Opened from a setlist, it walks the
  // setlist; opened from the wishlist, it walks the wishlist as it was then,
  // so a song that leaves the wishlist does not move the other songs.
  const { getSetlist } = useLocalSetlists();
  const activeSetlist = setlistId ? getSetlist(setlistId) : undefined;
  const [wishlistAtOpen] = useState(() => wishlistNewestFirst(getWishlistSnapshot()));
  const navigationList = activeSetlist
    ? sortSetlistSongs(allSongs, activeSetlist.songs)
    : fromWishlist
      ? songsInOrder(allSongs, wishlistAtOpen)
      : allSongs;
  const song = allSongs.find(candidate => candidate.Name === decodeURIComponent(songName ?? ''));
  const navigation = useSongNavigation(song ?? null, navigationList);

  const [transpose, setTranspose] = useState<TransposeOption | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const panelAtSide = !useAppPreferences().songInspectorCollapsed;
  // Per-song, per-orientation override on top of the Settings → Appearance
  // global default — adjusting either here only ever touches this one song.
  const { fontSize, setFontSize, columnClass, setColumnClass } = useSongDisplayConfig(
    decodeURIComponent(songName ?? '')
  );
  const globalDisplayDefaults = useGlobalDisplayDefaults();
  const {
    chordDiagramInstrument,
    chordStripVisible,
    chordDiagramInline,
    chordDiagramScale,
    hideTextLine,
    hideChordLine,
    chordNotation,
  } = useAppPreferences();
  const [isGroupEditorOpen, setIsGroupEditorOpen] = useState(false);
  const { getGroups } = useLocalGroups();

  const text = song?.Text || '';

  // A link's own ?tonality= wins (it's an explicit share). Otherwise, a
  // saved pref only applies when we actually navigated here in-app (list,
  // prev/next, swipe) — a cold landing on the bare URL always shows the
  // original key, even if this song has a forgotten pref from a past visit.
  const songTonalityPref = song ? getSongTonalityPref(song.Name) : null;
  const targetTonality =
    searchParams.get('tonality') ?? (cameFromInAppNav ? songTonalityPref : null);

  // The key of the URL is restored here, so it works while the settings are closed.
  const transposeHandlerRef = useRef<(option: TransposeOption) => void>(() => {});
  const transposeSelection = useTransposeSelection({
    originalTonality: song?.Tonality || 'C',
    targetTonality,
    onTransposeChange: option => transposeHandlerRef.current(option),
    resetKey: song?.Name,
  });

  useEffect(() => {
    // Reached via a setlist — however many songs we've swiped/prev-nexted
    // through since, "back" should jump straight to that setlist, not step
    // back through each one or fall all the way out to the catalog root.
    let backTo: string | null = null;
    const next = new URLSearchParams(searchParams);
    next.delete('tonality');
    if (activeSetlist) {
      backTo = `/setlists/${encodeURIComponent(activeSetlist.id)}?${next.toString()}`;
    } else if (fromWishlist) {
      backTo = `/wishlist?${next.toString()}`;
    }

    setPageActions({
      showBack: true,
      backTo,
      showPrint: Boolean(text),
      shareTitle: song?.Name ?? null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setPageActions, text, song?.Name, activeSetlist, fromWishlist]);

  // Jump to the top of the song on open, and again every time prev/next swaps
  // to a different song (the route param changes but this page doesn't
  // remount, so a mount-only effect wouldn't catch those).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [song?.Name]);

  useEffect(() => {
    if (!song) return;
    const urlTonality = searchParams.get('tonality');

    if (!cameFromInAppNav) {
      // A true cold landing on this song with no explicit ?tonality= — reset:
      // drop any stale saved pref so this (and every future cold visit) shows
      // the original key until the user explicitly picks something again.
      if (urlTonality === null) deleteSongTonalityPref(song.Name);
      return;
    }

    // Safety net for flipping through songs fast enough that goToSong's own
    // URL rewrite (applySongTonalityToParams) loses the race against the next
    // swipe's deferred navigation: whenever the song we're actually looking
    // at changes, re-check ?tonality= against *this* song's own saved pref
    // and correct it — never adopt a stray value as if it were deliberate.
    const pref = getSongTonalityPref(song.Name);
    if (urlTonality === (pref ?? null)) return;

    setSearchParams(
      prev => {
        const next = new URLSearchParams(prev);
        if (pref) next.set('tonality', pref);
        else next.delete('tonality');
        return next;
      },
      { replace: true }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song?.Name]);

  const goToSong = (nextSong: Song) => {
    // Each song has its own saved tonality (see songKeyPrefs) — always wipe
    // ?tonality= first, then re-add it only if the song we're headed to
    // actually has one saved. Never carry the song we're leaving's choice.
    const next = applySongTonalityToParams(searchParams, nextSong.Name);
    navigate(`/song/${encodeURIComponent(nextSong.Name)}?${next.toString()}`, {
      state: { fromAppNav: true, setlistId, fromWishlist },
      // Router updates run as a transition and can commit after the slide-in
      // starts, so the old song would slide in first.
      flushSync: true,
    });
  };

  const dir = useTextDirection();
  // Play mode switches songs only through the hold-to-confirm buttons — a
  // stray swipe mid-song must never flip the page.
  const swipeHandlers = useSwipeNavigation({
    dir,
    onNext: () => !isPlayMode && navigation.next && goToSong(navigation.next),
    onPrev: () => !isPlayMode && navigation.prev && goToSong(navigation.prev),
    hasNext: !isPlayMode && Boolean(navigation.next),
    hasPrev: !isPlayMode && Boolean(navigation.prev),
  });

  const autoScroll = useAutoScrollState();
  // A fresh song opens at the top and shouldn't start scrolling by itself —
  // auto-scroll switches off on every song change (and on leaving Play mode).
  const { stop: stopAutoScroll } = autoScroll;
  useEffect(() => {
    stopAutoScroll();
  }, [song?.Name, isPlayMode]);

  if (!song) {
    return (
      <PageContainer>
        {isLoading ? (
          <div aria-hidden="true" className="space-y-3 py-2">
            {Array.from({ length: 10 }, (_, index) => (
              <Skeleton
                key={index}
                className="h-5"
                style={{ width: `${45 + ((index * 29) % 50)}%` }}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={t('Song not found')}
            message={t('This song is no longer in the loaded list.')}
          />
        )}
      </PageContainer>
    );
  }

  // Opened from a setlist: number the songs by their place in it (1-based
  // index in the same ordered list prev/next walks), "№3/12 Title" — but not
  // for a one-song setlist, where "№1/1" says nothing.
  const setlistLength = navigationList.length;
  const songNumber =
    activeSetlist && navigation.currentIndex >= 0 && setlistLength > 1
      ? navigation.currentIndex + 1
      : null;
  const prevNumber = songNumber === null ? null : songNumber - 1;
  const nextNumber = songNumber === null ? null : songNumber + 1;

  const prevLabel =
    navigation.prev && numberedTitle(navigation.prev.Name, prevNumber, setlistLength);
  const nextLabel =
    navigation.next && numberedTitle(navigation.next.Name, nextNumber, setlistLength);

  const originalTonality = song.Tonality || 'C';
  const myGroups = getGroups(song.Name);

  const handleTransposeChange = (option: TransposeOption) => {
    setTranspose(option);

    // TransposeControls fires this both for a real pick and for the
    // automatic restore it does whenever the song changes — but goToSong
    // already seeds the URL correctly for a restore (see
    // applySongTonalityToParams), so the restore's own option always
    // matches what's already there. Only act when it doesn't, i.e. only for
    // a genuine pick: a restore must never touch storage either, or it can
    // shift targetTonality out from under TransposeControls and loop.
    const currentUrlTonality = searchParams.get('tonality');
    const nextUrlTonality = option.isOriginal ? null : option.tonalityName;
    if (nextUrlTonality === currentUrlTonality) return;

    // Picking the original key (or "No Capo", which maps to it) means there's
    // no override to remember — drop it so Settings' reset count stays accurate.
    if (option.isOriginal) deleteSongTonalityPref(song.Name);
    else setSongTonalityPref(song.Name, option.tonalityName);

    setSearchParams(
      prev => {
        const next = new URLSearchParams(prev);
        if (nextUrlTonality) next.set('tonality', nextUrlTonality);
        else next.delete('tonality');
        return next;
      },
      { replace: true }
    );
  };

  // Capo is just another way to dial in the same tonality — but a capo
  // raises the pitch, so playing shapes for a LOWER key with a capo on
  // sounds like the original: "Capo (+2)" means the displayed/played
  // tonality is 2 semitones *down* from the original, not up. Both controls
  // stay in sync by always deriving one from the other via this inverse.
  const capo = wrapCapoSteps(-(transpose?.steps ?? 0));
  const handleCapoChange = (nextCapo: number) => {
    handleTransposeChange(getTransposeOptionForSteps(originalTonality, -nextCapo));
  };

  const settings = (extra: { onCollapse?: () => void; onDock?: () => void }) => (
    <SongSettings
      transpose={transposeSelection}
      capo={capo}
      onCapoChange={handleCapoChange}
      fontSize={fontSize}
      onFontSizeChange={setFontSize}
      resetFontSize={globalDisplayDefaults.fontSize}
      columnClass={columnClass}
      onColumnClassChange={setColumnClass}
      hideTextLine={hideTextLine}
      hideChordLine={hideChordLine}
      onToggleTextLine={() => setHideTextLine(!hideTextLine)}
      onToggleChordLine={() => setHideChordLine(!hideChordLine)}
      chordInstrument={chordDiagramInstrument}
      onChordInstrumentChange={setChordDiagramInstrument}
      showChordStrip={chordStripVisible}
      onToggleChordStrip={() => setChordStripVisible(!chordStripVisible)}
      showChordInline={chordDiagramInline}
      onToggleChordInline={() => setChordDiagramInline(!chordDiagramInline)}
      chordDiagramScale={chordDiagramScale}
      onChordDiagramScaleChange={setChordDiagramScale}
      {...extra}
    />
  );

  transposeHandlerRef.current = handleTransposeChange;

  return (
    <PageContainer
      // Extra room at the bottom in Play mode, so the last lines can scroll
      // clear of the (fixed) control bar.
      className={cn(
        'flex min-h-[calc(100dvh-3.5rem)] flex-col will-change-transform',
        isPlayMode && 'pb-44'
      )}
      {...swipeHandlers}
    >
      <div
        className={cn(
          'flex-1',
          // Room above the song bar, so the song does not touch it.
          !isPlayMode && 'pb-6',
          panelAtSide && 'xl:grid xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start xl:gap-6'
        )}
      >
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h2 className="text-2xl font-bold">
                  {numberedTitle(song.Name || t('Untitled'), songNumber, setlistLength)}
                </h2>
                {!isPlayMode && (
                  <SongKeyBpm tonality={song.Tonality} bpm={song.BPM} transpose={transpose} />
                )}
              </div>

              <div className="print:hidden flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-1">
                {!isPlayMode && (
                  <>
                    <button
                      type="button"
                      title={myGroups.length > 0 ? t('Edit labels') : t('Add a label')}
                      aria-label={myGroups.length > 0 ? t('Edit labels') : t('Add a label')}
                      onClick={() => setIsGroupEditorOpen(true)}
                      className={cn(
                        'inline-flex items-center flex-wrap gap-1 p-1.5 rounded-md transition-colors',
                        myGroups.length === 0
                          ? 'text-muted-foreground hover:text-teal-600 dark:hover:text-teal-400'
                          : 'hover:bg-muted'
                      )}
                    >
                      <Tag
                        className={cn(
                          'w-4 h-4',
                          myGroups.length > 0 && 'text-teal-600 dark:text-teal-400'
                        )}
                        fill={myGroups.length > 0 ? 'currentColor' : 'none'}
                      />
                      {myGroups.map(group => (
                        <span key={group} className={LABEL_CHIP_CLASS}>
                          <bdi>{group}</bdi>
                        </span>
                      ))}
                    </button>
                  </>
                )}

                {!isPlayMode && song.GroupBy && (
                  <span className={GROUP_CHIP_CLASS}>
                    <bdi>{song.GroupBy}</bdi>
                  </span>
                )}
              </div>
            </div>

            {!isPlayMode && (
              <div className="print:hidden flex items-center gap-2 shrink-0">
                {text && (
                  <button
                    type="button"
                    title={t('Settings')}
                    aria-label={t('Settings')}
                    onClick={() => setSettingsOpen(true)}
                    className={cn(NEUTRAL_ICON_BUTTON_CLASS, 'p-2.5', panelAtSide && 'xl:hidden')}
                  >
                    <SlidersHorizontal className="size-5" />
                  </button>
                )}
                <WishlistButton songName={song.Name} />
                <SongOverflowMenu song={song} canEdit={canEdit} onEdit={() => openEditSong(song)} />
              </div>
            )}
          </div>

          {text ? (
            <SongContent
              songName={song.Name}
              text={text}
              steps={transpose?.steps ?? 0}
              useFlats={transpose?.useFlats ?? false}
              columnClass={columnClass}
              hideTextLine={hideTextLine}
              // Chords always show in Play mode — its bar has no toggle to bring them back.
              hideChordLine={hideChordLine && !isPlayMode}
              fontSize={fontSize}
              chordInstrument={chordDiagramInstrument}
              showChordStrip={chordStripVisible && !isPlayMode}
              inlineChordDiagrams={chordDiagramInline}
              chordDiagramScale={chordDiagramScale}
              chordNotation={chordNotation}
              notesEditable={!isPlayMode}
              chordTapEnabled={!isPlayMode}
            />
          ) : (
            <EmptyState
              title={t('Text not found for this song')}
              message={t('The selected song does not have any text available.')}
            />
          )}
        </div>
        {!isPlayMode && text && panelAtSide && (
          <aside className="print:hidden sticky top-16 hidden rounded-2xl border border-border-subtle bg-card p-4 xl:block">
            {settings({ onCollapse: () => setSongInspectorCollapsed(true) })}
          </aside>
        )}
      </div>

      {/* Play mode has its own (hold-to-confirm) bar. */}
      {!isPlayMode && (
        <SongBar
          navigation={navigation}
          onNavigate={goToSong}
          prevNumber={prevNumber}
          nextNumber={nextNumber}
          total={setlistLength}
          onPlayMode={enterPlayMode}
        />
      )}
      {!isPlayMode && text && (
        <SongSheet
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          title={t('Settings')}
          side={dir === 'rtl' ? 'left' : 'right'}
        >
          {settings({
            onDock: () => {
              setSongInspectorCollapsed(false);
              setSettingsOpen(false);
            },
          })}
        </SongSheet>
      )}

      <GroupEditorDialog
        open={isGroupEditorOpen}
        onOpenChange={setIsGroupEditorOpen}
        songName={song.Name}
      />

      {/* Portalled out: this wrapper has will-change-transform, which would
          otherwise make it (not the viewport) the containing block of the
          fixed-position bar. */}
      {isPlayMode &&
        createPortal(
          <>
            <PlayModeBar
              songName={numberedTitle(song.Name, songNumber, setlistLength)}
              prevLabel={prevLabel}
              nextLabel={nextLabel}
              position={
                navigation.currentIndex >= 0 && setlistLength > 1
                  ? { index: navigation.currentIndex + 1, total: setlistLength }
                  : null
              }
              prev={navigation.prev}
              next={navigation.next}
              onNavigate={goToSong}
              autoScroll={autoScroll}
              onExit={exitPlayMode}
            />
            <PlayModeSongBanner songName={numberedTitle(song.Name, songNumber, setlistLength)} />
          </>,
          document.body
        )}
    </PageContainer>
  );
}
