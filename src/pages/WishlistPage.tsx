import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { CloudOff, Heart, RotateCw } from 'lucide-react';
import type { RootOutletContext } from '@/App';
import { PageContainer } from '@/components/layout/PageContainer';
import { EmptyState } from '@/components/shared/EmptyState';
import { SongListItem } from '@/components/song-list/SongListItem';
import { SongListSkeleton } from '@/components/song-list/SongListSkeleton';
import { Button } from '@/components/ui/button';
import { useLocalWishlist } from '@/hooks/useLocalWishlist';
import { setCatalogViewMode } from '@/lib/appPreferences';
import { wishlistNewestFirst } from '@/lib/localWishlist';
import { applySongTonalityToParams } from '@/lib/songKeyPrefs';
import type { Song } from '@/types/song';

/** `/wishlist`: the songs of the open sheet that the user keeps with the heart. */
export function WishlistPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { allSongs, isLoading, isError, retry, tableId, setPageActions, canEdit, openEditSong } =
    useOutletContext<RootOutletContext>();
  const { wishlist, toggleWishlist } = useLocalWishlist();
  const names = wishlistNewestFirst(wishlist);
  const byName = useMemo(() => new Map(allSongs.map(song => [song.Name, song])), [allSongs]);
  // A song is "gone" only after the sheet has loaded.
  const isLoaded = !isLoading && !isError && Boolean(tableId);

  useEffect(() => {
    setPageActions({
      showBack: true,
      backTo: null,
      showPrint: false,
      shareTitle: null,
      title: t('Wishlist'),
    });
  }, [setPageActions, t]);

  const selectSong = (song: Song) => {
    const next = applySongTonalityToParams(searchParams, song.Name);
    navigate(`/song/${encodeURIComponent(song.Name)}?${next.toString()}`, {
      state: { fromAppNav: true, fromWishlist: true },
    });
  };

  const openSongList = () => {
    setCatalogViewMode('library');
    navigate(`/?${searchParams.toString()}`);
  };

  let body;
  if (names.length === 0) {
    body = (
      <EmptyState
        icon={Heart}
        title={t('Your wishlist is empty')}
        message={t('Tap the heart on a song to add it here.')}
      >
        <Button onClick={openSongList}>{t('Add songs')}</Button>
      </EmptyState>
    );
  } else if (tableId && isLoading) {
    body = <SongListSkeleton />;
  } else if (isError) {
    body = (
      <EmptyState icon={CloudOff} title={t("Couldn't load the songs")}>
        <Button variant="outline" onClick={retry}>
          <RotateCw />
          {t('Try again')}
        </Button>
      </EmptyState>
    );
  } else {
    body = (
      <>
        <p className="mb-2 text-sm text-muted-foreground">
          {t('{{count}} song(s)', { count: names.length })}
        </p>
        <div className="divide-y divide-border-subtle">
          {names.map(name => {
            const song = byName.get(name);
            if (song) {
              return (
                <SongListItem
                  key={name}
                  song={song}
                  isSelected={false}
                  onSelect={selectSong}
                  canEdit={canEdit}
                  onEdit={openEditSong}
                />
              );
            }
            if (!isLoaded) return null;
            return (
              <div key={name} className="flex items-center gap-3 px-2 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    <bdi>{name}</bdi>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t('This song is no longer in the sheet.')}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => toggleWishlist(name)}>
                  {t('Remove')}
                </Button>
              </div>
            );
          })}
        </div>
      </>
    );
  }

  return (
    <PageContainer>
      <h1 className="mb-4 text-2xl font-bold">{t('Wishlist')}</h1>
      {body}
    </PageContainer>
  );
}
