import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tag } from 'lucide-react';
import { GROUP_CHIP_CLASS, LABEL_CHIP_CLASS } from '@/components/shared/chipStyles';
import { cn } from '@/lib/utils';
import { useLocalGroups } from '@/hooks/useLocalGroups';
import { GroupEditorDialog } from '@/components/shared/GroupEditorDialog';
import { SongActionsMenu } from '@/components/song-list/SongActionsMenu';
import { SongRowView } from '@/components/song-list/SongRowView';
import { WishlistButton } from '@/components/song-list/WishlistButton';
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
  const { getGroups } = useLocalGroups();
  const myGroups = getGroups(song.Name);
  const [isGroupEditorOpen, setIsGroupEditorOpen] = useState(false);
  // Only looked up while actively searching — shows *why* a result matched
  // when it came from the lyrics rather than the name, which the row
  // otherwise gives no clue about.
  const matchingLine = highlightQuery ? findMatchingLine(song.Text, highlightQuery) : null;

  return (
    <>
      <SongRowView
        song={song}
        active={isSelected}
        highlightQuery={highlightQuery}
        matchLine={matchingLine}
        onActivate={() => onSelect(song)}
        meta={
          <>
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
                  ? 'text-muted-foreground hover:text-teal-600 dark:hover:text-teal-400'
                  : 'hover:bg-muted'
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
          </>
        }
        trailing={
          <>
            {song.Language && (
              <span className="text-muted-foreground">
                <bdi>
                  <HighlightedText text={song.Language} query={highlightQuery ?? ''} />
                </bdi>
              </span>
            )}
            <WishlistButton songName={song.Name} row />
            <SongActionsMenu song={song} canEdit={canEdit} onEdit={() => onEdit(song)} />
          </>
        }
      />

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
