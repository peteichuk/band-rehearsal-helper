import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { ListChecks, MoreVertical, Pencil, Plus, Share2, Trash2 } from 'lucide-react';
import { FloatingAddButton } from '@/components/layout/FloatingAddButton';
import { PageContainer } from '@/components/layout/PageContainer';
import { SongListSkeleton } from '@/components/song-list/SongListSkeleton';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SetlistSongRow } from '@/components/setlists/SetlistSongRow';
import { SetlistFormDialog } from '@/components/setlists/SetlistFormDialog';
import { SetlistSongPickerDialog } from '@/components/setlists/SetlistSongPickerDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { ScrollToTopButton } from '@/components/shared/ScrollToTopButton';
import { useLocalSetlists } from '@/hooks/useLocalSetlists';
import { useDragReorder } from '@/hooks/useDragReorder';
import { sortSetlistSongs } from '@/lib/songs/sortAndFilter';
import { downloadSetlistAsFile } from '@/lib/setlistFileTransfer';
import { applySongTonalityToParams } from '@/lib/songKeyPrefs';
import { showToast } from '@/lib/toast';
import { getSetlistSongsScrollTop, saveSetlistSongsScrollTop } from '@/lib/scrollMemory';
import { DEFAULT_PAGE_ACTIONS } from '@/types/pageActions';
import type { RootOutletContext } from '@/App';
import {
  ACTIVE_ICON_BUTTON_CLASS,
  NEUTRAL_ICON_BUTTON_CLASS,
} from '@/components/shared/iconButtonStyles';
import { cn } from '@/lib/utils';
import { confirmAction } from '@/lib/confirm';
import { isolate } from '@/lib/textDirection';

export function SetlistDetailPage() {
  const { t } = useTranslation();
  const { allSongs, isLoading, setPageActions, canEdit, openEditSong } =
    useOutletContext<RootOutletContext>();
  const { setlistId: rawSetlistId } = useParams<{ setlistId: string }>();
  const setlistId = decodeURIComponent(rawSetlistId ?? '');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    getSetlist,
    renameSetlist,
    deleteSetlist,
    removeSongFromSetlist,
    removeSongsFromSetlist,
    reorderSetlistSongs,
  } = useLocalSetlists();
  const setlist = getSetlist(setlistId);

  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [isAddSongsOpen, setIsAddSongsOpen] = useState(false);
  // Bulk edit: the names of the selected songs, or null outside the mode.
  const [selected, setSelected] = useState<ReadonlySet<string> | null>(null);
  const toggleSelected = (songName: string) => {
    const next = new Set(selected);
    if (!next.delete(songName)) next.add(songName);
    setSelected(next);
  };

  useEffect(() => {
    setPageActions({ ...DEFAULT_PAGE_ACTIONS, showBack: true });
  }, [setPageActions]);

  // Restores wherever this setlist's song list was scrolled to before a song
  // was opened from it — but opening the setlist fresh (from the setlists
  // list) already resets that memory to 0 first (see SetlistsView's
  // openSetlist), so this still starts at the top in that case.
  useEffect(() => {
    window.scrollTo({ top: getSetlistSongsScrollTop() });
  }, []);

  const orderedSongs = setlist ? sortSetlistSongs(allSongs, setlist.songs) : [];
  const orderedNames = orderedSongs.map(song => song.Name);

  const dragReorder = useDragReorder({
    items: orderedNames,
    onReorder: nextOrder => reorderSetlistSongs(setlistId, nextOrder),
  });

  const songsByName = new Map(orderedSongs.map(song => [song.Name, song]));
  const displayedSongs = dragReorder.orderedNames
    .map(name => songsByName.get(name))
    .filter((song): song is NonNullable<typeof song> => Boolean(song));

  const movePosition = (songName: string, newPosition: number) => {
    const current = [...orderedNames];
    const from = current.indexOf(songName);
    if (from === -1) return;
    current.splice(from, 1);
    current.splice(Math.min(Math.max(0, newPosition - 1), current.length), 0, songName);
    reorderSetlistSongs(setlistId, current);
  };

  const handleDeleteSetlist = async () => {
    if (!setlist) return;
    if (
      await confirmAction(
        t('Delete "{{name}}"? This only removes it from this device.', {
          name: isolate(setlist.name),
        }),
        { confirmLabel: t('Delete') }
      )
    ) {
      deleteSetlist(setlistId);
      navigate(`/?${searchParams.toString()}`);
    }
  };

  // Swiping-to-reveal-then-tapping is already the confirmation step, same
  // as deleting a setlist from its list row — a toast afterward is enough.
  const handleRemoveSong = (songName: string) => {
    removeSongFromSetlist(setlistId, songName);
    showToast(
      t('Removed "{{songName}}" from "{{setlistName}}".', {
        songName: isolate(songName),
        setlistName: isolate(setlist?.name),
      }),
      'success'
    );
  };

  const handleRemoveSelected = async () => {
    if (!selected?.size) return;
    const confirmed = await confirmAction(
      t('Remove the selected songs ({{count}}) from this setlist?', { count: selected.size }),
      { confirmLabel: t('Remove'), destructive: true }
    );
    if (!confirmed) return;
    removeSongsFromSetlist(setlistId, selected);
    setSelected(null);
  };

  const selectSong = (song: (typeof orderedSongs)[number]) => {
    saveSetlistSongsScrollTop(window.scrollY);
    const next = applySongTonalityToParams(searchParams, song.Name);
    navigate(`/song/${encodeURIComponent(song.Name)}?${next.toString()}`, {
      state: { fromAppNav: true, setlistId },
    });
  };

  if (!setlist) {
    return (
      <PageContainer>
        <EmptyState
          title={t('Setlist not found')}
          message={t('This setlist no longer exists on this device.')}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="sticky top-14 z-20 -mx-4 px-4 bg-background pt-2 pb-2 mb-2">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xl font-bold min-w-0 flex-1">
            <bdi>{setlist.name}</bdi>
          </span>

          <Button className="hidden xl:inline-flex" onClick={() => setIsAddSongsOpen(true)}>
            <Plus />
            {t('Add songs')}
          </Button>
          <button
            type="button"
            title={t('Bulk edit')}
            aria-label={t('Bulk edit')}
            aria-pressed={Boolean(selected)}
            disabled={!selected && displayedSongs.length === 0}
            onClick={() => setSelected(selected ? null : new Set())}
            className={cn(
              'p-2.5 disabled:opacity-50',
              selected ? ACTIVE_ICON_BUTTON_CLASS : NEUTRAL_ICON_BUTTON_CLASS
            )}
          >
            <ListChecks className="w-5 h-5" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                title={t('More options')}
                aria-label={t('More options')}
                className={cn(NEUTRAL_ICON_BUTTON_CLASS, 'p-2.5 aria-expanded:bg-accent')}
              >
                <MoreVertical className="w-5 h-5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => downloadSetlistAsFile(setlist)}>
                <Share2 className="size-5" />
                {t('Share setlist')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setIsRenameOpen(true)}>
                <Pencil className="size-5" />
                {t('Rename setlist')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={handleDeleteSetlist} variant="destructive">
                <Trash2 className="size-5" />
                {t('Delete setlist')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {selected && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="me-auto font-medium">
              {t('Selected: {{count}}', { count: selected.size })}
            </span>
            <Button variant="outline" size="sm" onClick={() => setSelected(new Set(orderedNames))}>
              {t('Select all')}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={selected.size === 0}
              onClick={() => void handleRemoveSelected()}
            >
              {t('Remove from setlist')}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSelected(null)}>
              {t('Cancel')}
            </Button>
          </div>
        )}
      </div>

      {isLoading && <SongListSkeleton />}

      {!isLoading && displayedSongs.length === 0 && (
        <EmptyState
          title={t('No songs in this setlist yet')}
          message={t('Use "Add songs" to pick some from your catalog.')}
        >
          <Button onClick={() => setIsAddSongsOpen(true)}>
            <Plus />
            {t('Add songs')}
          </Button>
        </EmptyState>
      )}

      <div className="divide-y divide-border-subtle">
        {selected
          ? displayedSongs.map(song => (
              <label key={song.Name} className="flex cursor-pointer items-center gap-3 px-2 py-2">
                <input
                  type="checkbox"
                  className="size-4 shrink-0"
                  checked={selected.has(song.Name)}
                  onChange={() => toggleSelected(song.Name)}
                />
                <bdi className="min-w-0 flex-1 truncate font-medium">{song.Name}</bdi>
              </label>
            ))
          : displayedSongs.map((song, index) => (
              <SetlistSongRow
                key={song.Name}
                song={song}
                position={index + 1}
                totalCount={displayedSongs.length}
                isDragging={dragReorder.draggingName === song.Name}
                rowRef={dragReorder.setRowRef(song.Name)}
                handleProps={dragReorder.getHandleProps(song.Name)}
                onSelect={selectSong}
                onPositionCommit={newPosition => movePosition(song.Name, newPosition)}
                onRemoveFromSetlist={() => handleRemoveSong(song.Name)}
                canEdit={canEdit}
                onEdit={openEditSong}
              />
            ))}
      </div>

      <ScrollToTopButton />
      {!selected && (
        <FloatingAddButton label={t('Add songs')} onClick={() => setIsAddSongsOpen(true)} />
      )}

      <SetlistFormDialog
        open={isRenameOpen}
        onOpenChange={setIsRenameOpen}
        initialName={setlist.name}
        onSubmit={name => renameSetlist(setlistId, name)}
      />
      <SetlistSongPickerDialog
        open={isAddSongsOpen}
        onOpenChange={setIsAddSongsOpen}
        setlistId={setlistId}
        allSongs={allSongs}
      />
    </PageContainer>
  );
}
