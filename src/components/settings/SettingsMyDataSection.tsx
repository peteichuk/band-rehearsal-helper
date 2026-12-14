import { useMemo, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ChordPositionsDialog } from '@/components/modals/ChordPositionsDialog';
import { CachedSongListModal } from '@/components/modals/CachedSongListModal';
import { TonalityPresetDialog } from '@/components/modals/TonalityPresetDialog';
import { LineNotesPresetDialog } from '@/components/modals/LineNotesPresetDialog';
import { GroupEditorDialog } from '@/components/shared/GroupEditorDialog';
import { MetronomeModal } from '@/components/metronome/MetronomeModal';
import { showToast } from '@/lib/toast';
import { confirmAction } from '@/lib/confirm';
import {
  resetLocalFavorites,
  subscribeLocalFavorites,
  getLocalFavoritesSnapshot,
} from '@/lib/localFavorites';
import {
  deletePinOverride,
  resetPinOverrides,
  subscribePinOverrides,
  getPinOverridesSnapshot,
} from '@/lib/localPins';
import {
  deleteSongGroups,
  resetLocalGroups,
  subscribeLocalGroups,
  getLocalGroupsSnapshot,
} from '@/lib/localGroups';
import {
  applySongTonalityToParams,
  deleteSongTonalityPref,
  resetSongTonalityPrefs,
  subscribeSongTonalityPrefs,
  getSongTonalityPrefsSnapshot,
} from '@/lib/songKeyPrefs';
import {
  countChordPositionOverrides,
  getChordPositionsSnapshot,
  resetAllChordPositions,
  subscribeChordPositions,
} from '@/lib/chordPositions';
import {
  deleteSongLineNotes,
  resetSongLineNotes,
  subscribeSongLineNotes,
  getSongLineNotesSnapshot,
} from '@/lib/songLineNotes';
import {
  deleteMetronomePreset,
  resetMetronomePresets,
  subscribeMetronomePresets,
  getMetronomePresetsSnapshot,
} from '@/lib/metronomePresets';
import type { Song } from '@/types/song';
import { isolate } from '@/lib/textDirection';
import { getSavedSheet } from '@/lib/savedSheets';
import { useSavedSheets, useSheetDisplayName } from '@/hooks/useSavedSheets';

/** The per-song categories that get an edit list (name + edit + remove) — Favorites/Setlists/Appearance aren't per-song caches in the same shape. */
type SongListCategory = 'pins' | 'tags' | 'tonality' | 'lineNotes' | 'metronomePresets';

/** Next to a reset button — opens the list of exactly which songs it covers, for editing/removing individually. */
function EditListButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <Button
      type="button"
      variant="default"
      size="icon"
      onClick={onClick}
      title={t('Edit which songs')}
    >
      <Pencil className="size-5" />
    </Button>
  );
}

const SONG_LIST_TITLE_KEY: Record<SongListCategory, string> = {
  pins: 'Pinned overrides',
  tags: 'Labels',
  tonality: 'Tonality/Capo choices',
  lineNotes: 'Line/label notes',
  metronomePresets: 'Metronome presets',
};

/**
 * Settings → My data: every per-device cache category (favorites, pins,
 * labels, tonality, notes, metronome presets, chord positions), each with
 * its live count, a reset, and — where it's per-song — a list to review,
 * edit or remove songs individually. Nothing here touches the Google Sheet.
 */
export function SettingsMyDataSection({ allSongs }: { allSongs: Song[] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Re-render on rename; the data below is the data of the open sheet only.
  useSavedSheets();
  const sheetName = useSheetDisplayName()(getSavedSheet(searchParams.get('tableId')));
  const songByName = useMemo(() => new Map(allSongs.map(song => [song.Name, song])), [allSongs]);
  const [chordPositionsOpen, setChordPositionsOpen] = useState(false);
  const [listCategory, setListCategory] = useState<SongListCategory | null>(null);
  const [editing, setEditing] = useState<{ category: SongListCategory; songName: string } | null>(
    null
  );
  const favorites = useSyncExternalStore(subscribeLocalFavorites, getLocalFavoritesSnapshot);
  const pinOverrides = useSyncExternalStore(subscribePinOverrides, getPinOverridesSnapshot);
  const pinOverrideCount = Object.keys(pinOverrides).length;
  const customGroups = useSyncExternalStore(subscribeLocalGroups, getLocalGroupsSnapshot);
  const customGroupedSongsCount = Object.keys(customGroups).length;
  const tonalityPrefs = useSyncExternalStore(
    subscribeSongTonalityPrefs,
    getSongTonalityPrefsSnapshot
  );
  const tonalityPrefCount = Object.keys(tonalityPrefs).length;
  const lineNotes = useSyncExternalStore(subscribeSongLineNotes, getSongLineNotesSnapshot);
  const lineNotesSongCount = Object.keys(lineNotes).length;
  useSyncExternalStore(subscribeChordPositions, getChordPositionsSnapshot);
  const chordPositionsCount = countChordPositionOverrides();
  const metronomePresets = useSyncExternalStore(
    subscribeMetronomePresets,
    getMetronomePresetsSnapshot
  );
  const metronomePresetsCount = Object.keys(metronomePresets).length;

  const handleResetFavorites = async () => {
    if (
      await confirmAction(t('Reset all local favorites? This cannot be undone.'), {
        confirmLabel: t('Reset'),
      })
    ) {
      resetLocalFavorites();
      showToast(t('Local favorites reset.'), 'success');
    }
  };

  const handleResetPins = async () => {
    if (
      await confirmAction(
        t('Reset pinned songs back to what the sheet says? This cannot be undone.'),
        { confirmLabel: t('Reset') }
      )
    ) {
      resetPinOverrides();
      showToast(t("Pin overrides reset — back to the sheet's own PinedByDefault."), 'success');
    }
  };

  const handleResetGroups = async () => {
    if (
      await confirmAction(t('Remove all your labels? This cannot be undone.'), {
        confirmLabel: t('Remove'),
      })
    ) {
      resetLocalGroups();
      showToast(t('Labels reset.'), 'success');
    }
  };

  const handleResetTonalityPrefs = async () => {
    if (
      await confirmAction(t('Reset your saved tonality/capo choices for every song?'), {
        confirmLabel: t('Reset'),
      })
    ) {
      resetSongTonalityPrefs();
      showToast(t('Tonality/capo choices reset.'), 'success');
    }
  };

  const handleResetLineNotes = async () => {
    if (
      await confirmAction(
        t('Delete all your line/label notes, for every song? This cannot be undone.'),
        { confirmLabel: t('Delete') }
      )
    ) {
      resetSongLineNotes();
      showToast(t('Line notes cleared.'), 'success');
    }
  };

  const handleResetChordPositions = async () => {
    if (
      await confirmAction(t('Reset all your chosen chord positions? This cannot be undone.'), {
        confirmLabel: t('Reset'),
      })
    ) {
      resetAllChordPositions();
      showToast(t('Chord positions reset.'), 'success');
    }
  };

  const handleResetMetronomePresets = async () => {
    if (
      await confirmAction(
        t('Delete all saved metronome presets, for every song? This cannot be undone.'),
        { confirmLabel: t('Delete') }
      )
    ) {
      resetMetronomePresets();
      showToast(t('Metronome presets cleared.'), 'success');
    }
  };

  const songNamesForList = (category: SongListCategory): string[] => {
    switch (category) {
      case 'pins':
        return Object.keys(pinOverrides);
      case 'tags':
        return Object.keys(customGroups);
      case 'tonality':
        return Object.keys(tonalityPrefs);
      case 'lineNotes':
        return Object.keys(lineNotes);
      case 'metronomePresets':
        return Object.keys(metronomePresets);
    }
  };

  const removeConfirmTextFor = (category: SongListCategory) => (songName: string) => {
    switch (category) {
      case 'pins':
        return t(
          'Remove the pin override for "{{songName}}"? It\'ll go back to the sheet\'s own PinedByDefault.',
          { songName: isolate(songName) }
        );
      case 'tags':
        return t('Remove all labels from "{{songName}}"?', { songName: isolate(songName) });
      case 'tonality':
        return t(
          'Reset the tonality/capo choice for "{{songName}}"? It\'ll go back to the song\'s original key.',
          { songName: isolate(songName) }
        );
      case 'lineNotes':
        return t('Delete all line notes for "{{songName}}"? This cannot be undone.', {
          songName: isolate(songName),
        });
      case 'metronomePresets':
        return t('Delete the saved metronome preset for "{{songName}}"?', {
          songName: isolate(songName),
        });
    }
  };

  const handleRemoveFromList = (category: SongListCategory, songName: string) => {
    switch (category) {
      case 'pins':
        deletePinOverride(songName);
        break;
      case 'tags':
        deleteSongGroups(songName);
        break;
      case 'tonality':
        deleteSongTonalityPref(songName);
        break;
      case 'lineNotes':
        deleteSongLineNotes(songName);
        break;
      case 'metronomePresets':
        deleteMetronomePreset(songName);
        break;
    }
  };

  // Pinned overrides has no edit action — its list has no pencil at all,
  // since the "same control as the song page" would just be a single
  // instant toggle, not a real editor.
  const handleEditFromList = (category: Exclude<SongListCategory, 'pins'>, songName: string) => {
    setEditing({ category, songName });
  };

  const handleSongClick = (songName: string) => {
    setListCategory(null);
    setEditing(null);
    // Keep the current query string (tableId above all) and only touch
    // ?tonality=, same as every other in-app "go to this song" navigation.
    const next = applySongTonalityToParams(searchParams, songName);
    navigate(`/song/${encodeURIComponent(songName)}?${next.toString()}`, {
      state: { fromAppNav: true },
    });
  };

  return (
    <div className="space-y-5">
      {searchParams.get('tableId') && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {t('The data of the open sheet:')} <bdi className="font-medium">{sheetName}</bdi>
        </p>
      )}
      <div>
        <h3 className="text-sm font-semibold mb-1">
          {t('My favorites ({{count}})', { count: favorites.size })}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
          {favorites.size > 0
            ? t("Songs you've starred locally — this is what prev/next navigates within.")
            : t(
                "You haven't starred anything yet, so prev/next currently falls back to the sheet's pinned songs. Starring any song switches navigation over to your own list."
              )}
        </p>
        <Button
          type="button"
          variant="destructive"
          onClick={handleResetFavorites}
          disabled={favorites.size === 0}
        >
          {t('Reset Favorites')}
        </Button>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-1">
          {t('Pinned overrides ({{count}})', { count: pinOverrideCount })}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
          {t("Songs where you've locally overridden the sheet's own PinedByDefault column.")}
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={handleResetPins}
            disabled={pinOverrideCount === 0}
          >
            {t('Reset Pinned by Default')}
          </Button>
          <EditListButton onClick={() => setListCategory('pins')} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-1">
          {t('Labels ({{count}} songs tagged)', { count: customGroupedSongsCount })}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
          {t("Your own local labels (tag icon), on top of the sheet's GroupBy column.")}
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={handleResetGroups}
            disabled={customGroupedSongsCount === 0}
          >
            {t('Reset Labels')}
          </Button>
          <EditListButton onClick={() => setListCategory('tags')} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-1">
          {t('Tonality/capo choices ({{count}} songs)', { count: tonalityPrefCount })}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
          {t(
            'The key (and matching capo) you last picked per song, remembered locally so the song reopens the way you left it.'
          )}
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={handleResetTonalityPrefs}
            disabled={tonalityPrefCount === 0}
          >
            {t('Reset Tonality/Capo Choices')}
          </Button>
          <EditListButton onClick={() => setListCategory('tonality')} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-1">
          {t('Line/label notes ({{count}} songs)', { count: lineNotesSongCount })}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
          {t('Personal cues on lyric/chord lines or section labels, kept purely local.')}
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={handleResetLineNotes}
            disabled={lineNotesSongCount === 0}
          >
            {t('Clear Line Notes')}
          </Button>
          <EditListButton onClick={() => setListCategory('lineNotes')} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-1">
          {t('Metronome presets ({{count}} songs)', { count: metronomePresetsCount })}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
          {t(
            'Tempo, time signature, and accent pattern, remembered per song so its metronome reopens the way you left it.'
          )}
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={handleResetMetronomePresets}
            disabled={metronomePresetsCount === 0}
          >
            {t('Reset Metronome Presets')}
          </Button>
          <EditListButton onClick={() => setListCategory('metronomePresets')} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-1">{t('Chord positions')}</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
          {t('Which fingering of a chord diagram you picked — for all songs or for a single song.')}
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={handleResetChordPositions}
            disabled={chordPositionsCount === 0}
          >
            {t('Reset Chord Positions')}
          </Button>
          <EditListButton onClick={() => setChordPositionsOpen(true)} />
        </div>
      </div>

      <ChordPositionsDialog
        open={chordPositionsOpen}
        onClose={() => setChordPositionsOpen(false)}
      />

      {listCategory && (
        <CachedSongListModal
          open
          onClose={() => setListCategory(null)}
          title={t(SONG_LIST_TITLE_KEY[listCategory])}
          songNames={songNamesForList(listCategory)}
          onSongClick={handleSongClick}
          onEdit={
            listCategory === 'pins'
              ? undefined
              : songName => handleEditFromList(listCategory, songName)
          }
          onRemove={songName => handleRemoveFromList(listCategory, songName)}
          removeConfirmText={removeConfirmTextFor(listCategory)}
        />
      )}

      {editing?.category === 'tags' && (
        <GroupEditorDialog
          open
          onOpenChange={next => !next && setEditing(null)}
          songName={editing.songName}
        />
      )}

      {editing?.category === 'tonality' &&
        (() => {
          const song = songByName.get(editing.songName);
          return song ? (
            <TonalityPresetDialog open onClose={() => setEditing(null)} song={song} />
          ) : null;
        })()}

      {editing?.category === 'lineNotes' && (
        <LineNotesPresetDialog open onClose={() => setEditing(null)} songName={editing.songName} />
      )}

      {editing?.category === 'metronomePresets' && (
        <MetronomeModal
          open
          onClose={() => setEditing(null)}
          hasOpenedOnce
          resetKey={editing.songName}
          bpm={songByName.get(editing.songName)?.BPM ?? null}
          timeSignature={songByName.get(editing.songName)?.TimeSignature ?? null}
          songName={editing.songName}
        />
      )}
    </div>
  );
}
