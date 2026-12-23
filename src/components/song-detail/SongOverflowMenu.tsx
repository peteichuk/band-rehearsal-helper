import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Copy,
  Download,
  FolderPlus,
  MoreVertical,
  Pencil,
  Share2,
  Tag,
  Upload,
} from 'lucide-react';
import { useShell } from '@/contexts/ShellActionsContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SongLinks, hasSongLinks } from '@/components/song-detail/SongLinks';
import { GroupEditorDialog } from '@/components/shared/GroupEditorDialog';
import { SetlistPickerDialog } from '@/components/shared/SetlistPickerDialog';
import { SongImportConflictDialog } from '@/components/song-detail/SongImportConflictDialog';
import {
  applySongSettings,
  downloadSongSettingsAsFile,
  hasSongSettings,
  parseSongSettingsFile,
  songHasDataInFile,
  type ImportConflictChoice,
} from '@/lib/songSettingsTransfer';
import { showToast } from '@/lib/toast';
import type { Song } from '@/types/song';
import { NEUTRAL_ICON_BUTTON_CLASS } from '@/components/shared/iconButtonStyles';
import { cn } from '@/lib/utils';

interface SongOverflowMenuProps {
  song: Song;
  canEdit: boolean;
  onEdit: () => void;
}

/** The "⋮" menu for everything that doesn't need to stay on-screen while reading a song. */
export function SongOverflowMenu({ song, canEdit, onEdit }: SongOverflowMenuProps) {
  const { t } = useTranslation();
  const showLinks = hasSongLinks(song);
  const { openShare } = useShell();
  const [isLabelsOpen, setIsLabelsOpen] = useState(false);
  const [isSetlistPickerOpen, setIsSetlistPickerOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingChoice, setPendingChoice] = useState<{
    resolve: (choice: ImportConflictChoice) => void;
  } | null>(null);

  const resolveConflict = (): Promise<ImportConflictChoice> =>
    new Promise(resolve => setPendingChoice({ resolve }));

  const handleExportSettings = () => {
    if (!hasSongSettings(song.Name)) {
      showToast(t('Nothing saved locally for this song yet.'), 'info');
      return;
    }
    downloadSongSettingsAsFile(song.Name);
  };

  const handleCopySong = async () => {
    // The sheet's own text (original key) under the title — what you'd paste
    // into a chat or a doc.
    const content = `${song.Name}\n\n${song.Text ?? ''}`.trim();
    try {
      await navigator.clipboard.writeText(content);
      showToast(t('Song copied to clipboard.'), 'success');
    } catch {
      showToast(t("Couldn't copy the song."), 'error');
    }
  };

  const handleSettingsFileSelected = async (file: File) => {
    try {
      const parsed = await parseSongSettingsFile(file);
      // A file meant for a different song (or a bulk backup that just
      // doesn't mention this one) must never touch this song's local data
      // at all — checked before anything else, so Replace in particular
      // never gets a chance to clear this song's settings for nothing.
      if (!songHasDataInFile(parsed, song.Name)) {
        showToast(t('Nothing in that file for this song.'), 'info');
        return;
      }
      // Only asks when there's actually something to conflict with —
      // nothing saved yet for this song just imports straight through.
      let mode: 'merge' | 'replace' = 'merge';
      if (hasSongSettings(song.Name)) {
        const choice = await resolveConflict();
        if (choice === 'cancel') {
          showToast(t('Import cancelled.'), 'info');
          return;
        }
        mode = choice;
      }
      const imported = applySongSettings(song.Name, parsed, mode);
      showToast(t('Imported: {{list}}.', { list: imported.join(', ') }), 'success');
    } catch (err) {
      showToast(t('Import failed: {{message}}', { message: (err as Error).message }), 'error');
    }
  };

  return (
    <>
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
          {showLinks && (
            <>
              <SongLinks song={song} />
              <DropdownMenuSeparator />
            </>
          )}

          {song.Text && (
            <DropdownMenuItem onSelect={() => void handleCopySong()}>
              <Copy className="size-5" />
              {t('Copy song')}
            </DropdownMenuItem>
          )}

          <DropdownMenuItem onSelect={openShare}>
            <Share2 className="size-5" />
            {t('Share')}
          </DropdownMenuItem>

          <DropdownMenuItem onSelect={() => setIsLabelsOpen(true)}>
            <Tag className="size-5" />
            {t('Labels')}
          </DropdownMenuItem>

          <DropdownMenuItem onSelect={() => setIsSetlistPickerOpen(true)}>
            <FolderPlus className="size-5" />
            {t('Add to setlist')}
          </DropdownMenuItem>

          <DropdownMenuItem onSelect={() => fileInputRef.current?.click()}>
            <Download className="size-5" />
            {t('Import settings for this song')}
          </DropdownMenuItem>

          <DropdownMenuItem onSelect={handleExportSettings}>
            <Upload className="size-5" />
            {t("Export this song's settings")}
          </DropdownMenuItem>

          {canEdit && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onEdit}>
                <Pencil className="size-5" />
                {t('Edit song')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={event => {
          const file = event.target.files?.[0];
          if (file) void handleSettingsFileSelected(file);
          event.target.value = '';
        }}
      />

      <GroupEditorDialog open={isLabelsOpen} onOpenChange={setIsLabelsOpen} songName={song.Name} />
      <SetlistPickerDialog
        open={isSetlistPickerOpen}
        onOpenChange={setIsSetlistPickerOpen}
        songName={song.Name}
      />
      <SongImportConflictDialog
        songName={pendingChoice !== null ? song.Name : null}
        onChoice={choice => {
          pendingChoice?.resolve(choice);
          setPendingChoice(null);
        }}
      />
    </>
  );
}
