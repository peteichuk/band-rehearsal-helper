import type { KeyboardEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BPM_TEXT_CLASS, TONALITY_TEXT_CLASS } from '@/components/shared/chipStyles';
import { HighlightedText } from '@/components/song-list/HighlightedText';
import { cn } from '@/lib/utils';
import type { Song } from '@/types/song';

/**
 * The look of one song in a list: title, key and BPM, the matching line. The
 * song list and the wishlist both use it. Each list adds its own controls
 * through `meta` (a line under the title) and `trailing` (buttons at the end).
 */
export function SongRowView({
  song,
  active,
  highlightQuery,
  matchLine,
  meta,
  trailing,
  onActivate,
}: {
  song: Song;
  /** The open song. */
  active: boolean;
  highlightQuery?: string;
  /** The matching line of the text, shown under the row. */
  matchLine?: string | null;
  meta?: ReactNode;
  trailing?: ReactNode;
  onActivate: () => void;
}) {
  const { t } = useTranslation();
  const hasText = Boolean(song.Text);
  const query = highlightQuery ?? '';

  const onKeyDown = (event: KeyboardEvent) => {
    // Enter or Space on a button inside the row must not open the song.
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onActivate();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      title={hasText ? '' : t('Text not available for this song')}
      onClick={onActivate}
      onKeyDown={onKeyDown}
      className={cn(
        'w-full px-2 py-1 border-s-4 transition-colors cursor-pointer',
        active
          ? 'border-s-brand-ink bg-primary/10 text-foreground'
          : 'border-s-transparent hover:bg-muted'
      )}
    >
      <div className="flex items-start gap-1">
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2 mb-1">
            {/* Only the exception is flagged (no text yet: red wavy underline).
                Key and tempo sit together as one quiet meta run. */}
            <div className="flex-1 min-w-0 font-medium flex flex-wrap w-full gap-x-2 items-baseline">
              <span
                className={cn(
                  'break-words',
                  !hasText && 'text-destructive underline decoration-wavy'
                )}
              >
                {song.Name ? (
                  <bdi>
                    <HighlightedText text={song.Name} query={query} />
                  </bdi>
                ) : (
                  t('Untitled')
                )}
              </span>
              {(song.Tonality || song.BPM != null) && (
                <span className="text-xs font-normal whitespace-nowrap">
                  {song.Tonality && (
                    <span dir="ltr" className={TONALITY_TEXT_CLASS}>
                      {song.Tonality}
                    </span>
                  )}
                  {song.Tonality && song.BPM != null && (
                    <span className="text-muted-foreground"> · </span>
                  )}
                  {song.BPM != null && <span className={BPM_TEXT_CLASS}>{song.BPM}</span>}
                </span>
              )}
            </div>
          </div>
          {meta && <div className="mt-1 flex flex-wrap items-center gap-2">{meta}</div>}
        </div>
        {trailing && (
          <div className="shrink-0 flex items-center gap-1 text-xs mt-1">{trailing}</div>
        )}
      </div>

      {matchLine && (
        <p className="mt-1 text-xs text-muted-foreground break-words">
          <bdi>
            <HighlightedText text={matchLine} query={query} />
          </bdi>
        </p>
      )}
    </div>
  );
}
