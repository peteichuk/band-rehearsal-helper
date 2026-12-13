import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pin, Star, Tag } from 'lucide-react';
import {
  BPM_TEXT_CLASS,
  FAVORITE_ON_CLASS,
  GROUP_CHIP_CLASS,
  LABEL_CHIP_CLASS,
  PIN_ON_CLASS,
  ROW_ICON_TOGGLE_CLASS,
  TOGGLE_OFF_CLASS,
  TONALITY_TEXT_CLASS,
} from '@/components/shared/chipStyles';
import { cn } from '@/lib/utils';
import { useLocalFavorites } from '@/hooks/useLocalFavorites';
import { usePinOverrides } from '@/hooks/useEffectivePins';
import { useLocalGroups } from '@/hooks/useLocalGroups';
import { togglePinOverride } from '@/lib/localPins';
import { isEffectivelyPinned } from '@/lib/songs/effectivePins';
import { GroupEditorDialog } from '@/components/shared/GroupEditorDialog';
import { SongActionsMenu } from '@/components/song-list/SongActionsMenu';
import { HighlightedText } from '@/components/song-list/HighlightedText';
import { findMatchingLine } from '@/lib/songs/search';
import type { Song } from '@/types/song';

interface SongListItemProps {
  song: Song;
  isSelected: boolean;
  onSelect: (song: Song) => void;
  canEdit: boolean;
  onEdit: (song: Song) => void;
  /** Active search query — when set, matching words in the name are highlighted. */
  highlightQuery?: string;
}

export function SongListItem({
  song,
  isSelected,
  onSelect,
  canEdit,
  onEdit,
  highlightQuery,
}: SongListItemProps) {
  const { t } = useTranslation();
  const hasText = Boolean(song.Text);
  const { isFavorite, toggleFavorite } = useLocalFavorites();
  const isLocalFavorite = isFavorite(song.Name);
  const pinOverrides = usePinOverrides();
  const isPinned = isEffectivelyPinned(song, pinOverrides);
  const { getGroups } = useLocalGroups();
  const myGroups = getGroups(song.Name);
  const [isGroupEditorOpen, setIsGroupEditorOpen] = useState(false);
  // Only looked up while actively searching — shows *why* a result matched
  // when it came from the lyrics rather than the name, which the row
  // otherwise gives no clue about.
  const matchingLine = highlightQuery ? findMatchingLine(song.Text, highlightQuery) : null;

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        title={hasText ? '' : t('Text not available for this song')}
        onClick={() => onSelect(song)}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onSelect(song);
          }
        }}
        className={cn(
          'w-full px-2 py-1 border-s-4 transition-colors cursor-pointer',
          isSelected
            ? 'border-blue-500 dark:border-blue-400 bg-blue-50 dark:bg-gray-700 text-blue-900 dark:text-blue-100'
            : 'border-transparent hover:bg-gray-50 dark:hover:bg-gray-800/60'
        )}
      >
        <div className="flex items-start gap-1">
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2 mb-1">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={event => {
                    event.stopPropagation();
                    togglePinOverride(song.Name, isPinned);
                  }}
                  title={isPinned ? t('Unpin') : t('Pin to top')}
                  aria-label={isPinned ? t('Unpin') : t('Pin to top')}
                  aria-pressed={isPinned}
                  className={cn(ROW_ICON_TOGGLE_CLASS, isPinned ? PIN_ON_CLASS : TOGGLE_OFF_CLASS)}
                >
                  <Pin className="w-4 h-4" fill={isPinned ? 'currentColor' : 'none'} />
                </button>

                <button
                  type="button"
                  onClick={event => {
                    event.stopPropagation();
                    toggleFavorite(song.Name);
                  }}
                  title={isLocalFavorite ? t('Remove from my favorites') : t('Add to my favorites')}
                  aria-label={
                    isLocalFavorite ? t('Remove from my favorites') : t('Add to my favorites')
                  }
                  aria-pressed={isLocalFavorite}
                  className={cn(
                    ROW_ICON_TOGGLE_CLASS,
                    isLocalFavorite ? FAVORITE_ON_CLASS : TOGGLE_OFF_CLASS
                  )}
                >
                  <Star className="w-5 h-5" fill={isLocalFavorite ? 'currentColor' : 'none'} />
                </button>
              </div>

              {/* Only the exception is flagged (no text yet: red wavy
                  underline) — a "has text" tick on every other row was
                  noise. Key + tempo sit together as one quiet meta run. */}
              <div className="flex-1 min-w-0 font-medium flex flex-wrap w-full gap-x-2 items-baseline">
                <span
                  className={cn(
                    'break-words',
                    !hasText && 'text-red-700 dark:text-red-300 underline decoration-wavy'
                  )}
                >
                  {song.Name ? (
                    <bdi>
                      <HighlightedText text={song.Name} query={highlightQuery ?? ''} />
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
                      <span className="text-gray-400 dark:text-gray-500"> · </span>
                    )}
                    {song.BPM != null && <span className={BPM_TEXT_CLASS}>{song.BPM}</span>}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={event => {
                  event.stopPropagation();
                  setIsGroupEditorOpen(true);
                }}
                title={myGroups.length > 0 ? t('Edit labels') : t('Add a label')}
                aria-label={myGroups.length > 0 ? t('Edit labels') : t('Add a label')}
                className={cn(
                  'inline-flex items-center gap-1 flex-wrap text-start text-xs p-1 -m-1 rounded-md',
                  myGroups.length === 0
                    ? 'text-gray-400 dark:text-gray-500 hover:text-teal-600 dark:hover:text-teal-400'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                )}
              >
                <Tag
                  className={cn(
                    'w-3.5 h-3.5 shrink-0',
                    myGroups.length > 0 && 'text-teal-600 dark:text-teal-400'
                  )}
                  fill={myGroups.length > 0 ? 'currentColor' : 'none'}
                />
                {myGroups.map(group => (
                  <span key={group} className={LABEL_CHIP_CLASS}>
                    <bdi>
                      <HighlightedText text={group} query={highlightQuery ?? ''} />
                    </bdi>
                  </span>
                ))}
              </button>
              {song.GroupBy && (
                <span className={cn('inline-block w-fit', GROUP_CHIP_CLASS)}>
                  <bdi>
                    <HighlightedText text={song.GroupBy} query={highlightQuery ?? ''} />
                  </bdi>
                </span>
              )}
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-1 text-xs mt-1">
            {song.Language && (
              <span className="text-gray-500 dark:text-gray-400">
                <bdi>
                  <HighlightedText text={song.Language} query={highlightQuery ?? ''} />
                </bdi>
              </span>
            )}
            <SongActionsMenu song={song} canEdit={canEdit} onEdit={() => onEdit(song)} />
          </div>
        </div>

        {matchingLine && (
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 break-words">
            <bdi>
              <HighlightedText text={matchingLine} query={highlightQuery ?? ''} />
            </bdi>
          </p>
        )}
      </div>

      {/*
        React bubbles synthetic events along the component tree, not the real
        DOM — so even though Radix portals the dialog's actual nodes out to
        document.body, a click inside it would still reach the card's onClick
        above unless we stop it here. Kept outside the card so it doesn't
        contribute an empty flex child to the card's own layout/spacing.
      */}
      <div onClick={event => event.stopPropagation()}>
        <GroupEditorDialog
          open={isGroupEditorOpen}
          onOpenChange={setIsGroupEditorOpen}
          songName={song.Name}
        />
      </div>
    </>
  );
}
