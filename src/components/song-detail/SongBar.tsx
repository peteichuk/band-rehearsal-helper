import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Theater } from 'lucide-react';
import { numberedTitle } from '@/lib/songs/songNumber';
import type { SongNavigation } from '@/hooks/useSongNavigation';
import type { Song } from '@/types/song';

const ICON_BUTTON =
  'flex h-12 w-24 shrink-0 items-center justify-center rounded-xl border border-border bg-card hover:bg-muted disabled:opacity-40 disabled:pointer-events-none';

/**
 * The bar of the song page: Previous, Play mode, Next. Previous and Next are
 * icons; Play mode always has its label.
 */
export function SongBar({
  navigation,
  onNavigate,
  prevNumber,
  nextNumber,
  total,
  onPlayMode,
}: {
  navigation: SongNavigation;
  onNavigate: (song: Song) => void;
  prevNumber: number | null;
  nextNumber: number | null;
  total: number;
  onPlayMode: () => void;
}) {
  const { t } = useTranslation();
  const { prev, next } = navigation;
  const prevTitle = prev
    ? `${t('Previous song')}: ${numberedTitle(prev.Name, prevNumber, total)}`
    : t('Previous song');
  const nextTitle = next
    ? `${t('Next song')}: ${numberedTitle(next.Name, nextNumber, total)}`
    : t('Next song');
  return (
    <div className="print:hidden sticky bottom-0 z-30 -mx-4 mt-auto border-t border-border-subtle bg-background px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={ICON_BUTTON}
          disabled={!prev}
          title={prevTitle}
          aria-label={prevTitle}
          onClick={() => prev && onNavigate(prev)}
        >
          <ChevronLeft className="size-6 rtl:-scale-x-100" />
        </button>
        <button
          type="button"
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
          title={t('Play mode')}
          aria-label={t('Play mode')}
          onClick={onPlayMode}
        >
          <Theater className="size-5" />
          <span>{t('Play mode')}</span>
        </button>
        <button
          type="button"
          className={ICON_BUTTON}
          disabled={!next}
          title={nextTitle}
          aria-label={nextTitle}
          onClick={() => next && onNavigate(next)}
        >
          <ChevronRight className="size-6 rtl:-scale-x-100" />
        </button>
      </div>
    </div>
  );
}
