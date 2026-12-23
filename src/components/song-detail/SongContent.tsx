import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { isPureChordLine, splitIntoSections, splitLineIntoSegments } from '@/lib/chords/parseLine';
import { transposeChord, type ChordNotation } from '@/lib/chords/transpose';
import type { ChordDiagramSetting } from '@/lib/chords/chordDiagrams';
import { ChordPopover, type OpenChord } from '@/components/chords/ChordPopover';
import { ChordStrip } from '@/components/chords/ChordStrip';
import { ChordSongContext } from '@/hooks/useChordPositions';
import { ChordLine } from '@/components/song-detail/ChordLine';
import { ChordPair } from '@/components/song-detail/ChordPair';
import { InlineNote } from '@/components/song-detail/InlineNote';
import { selectionAwareClick } from '@/lib/selectionAwareClick';
import { useTextMeasure } from '@/hooks/useTextMeasure';
import { useSongLineNotes } from '@/hooks/useSongLineNotes';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { detectSongDirection } from '@/lib/textDirection';

interface SongContentProps {
  songName: string;
  text: string;
  steps: number;
  useFlats: boolean;
  columnClass?: string;
  hideTextLine?: boolean;
  hideChordLine?: boolean;
  fontSize?: number;
  chordInstrument?: ChordDiagramSetting;
  showChordStrip?: boolean;
  inlineChordDiagrams?: boolean;
  /** Percent of the default diagram size. */
  chordDiagramScale?: number;
  chordNotation?: ChordNotation;
  /** False (Play mode): existing notes still show, but tapping a line/title no longer opens the note editor. */
  notesEditable?: boolean;
  /** False (Play mode): tapping a chord no longer opens its diagram popover (a tap there just toggles the bar). */
  chordTapEnabled?: boolean;
}

const DEFAULT_FONT_SIZE = 16;

export function SongContent({
  songName,
  text,
  steps,
  useFlats,
  columnClass = 'col-auto',
  hideTextLine = false,
  hideChordLine = false,
  fontSize,
  chordInstrument = 'off',
  showChordStrip = false,
  inlineChordDiagrams = false,
  chordDiagramScale = 100,
  chordNotation = 'american',
  notesEditable = true,
  chordTapEnabled = true,
}: SongContentProps) {
  const { t } = useTranslation();
  const sections = useMemo(() => splitIntoSections(text), [text]);
  // The direction of the song comes from its text, not from the UI language.
  const songDirection = useMemo(() => detectSongDirection(text), [text]);
  const { notes, setNote, deleteNote } = useSongLineNotes(songName);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [openChord, setOpenChord] = useState<OpenChord | null>(null);
  const measure = useTextMeasure();
  const openChordPopover = (chord: string, anchor: HTMLElement) => setOpenChord({ chord, anchor });

  // Every distinct chord of the song as it's displayed (transposed), in
  // order of first appearance — what the bottom strip lists.
  const uniqueChords = useMemo(() => {
    const seen = new Set<string>();
    for (const section of sections) {
      for (const line of section.lines) {
        for (const segment of splitLineIntoSegments(line)) {
          if (segment.type === 'chord') seen.add(transposeChord(segment.value, steps, useFlats));
        }
      }
    }
    return [...seen];
  }, [sections, steps, useFlats]);

  const openEditor = (lineKey: string) => {
    setEditingKey(lineKey);
    setDraft(notes[lineKey] ?? '');
  };

  const closeEditor = () => setEditingKey(null);

  const saveNote = () => {
    if (!editingKey) return;
    const trimmed = draft.trim();
    if (trimmed) setNote(editingKey, trimmed);
    else deleteNote(editingKey);
    closeEditor();
  };

  const removeNote = () => {
    if (!editingKey) return;
    deleteNote(editingKey);
    closeEditor();
  };

  return (
    <ChordSongContext.Provider value={songName}>
      <div
        id="songContent"
        dir={songDirection}
        className={cn(
          'font-sans text-sm text-foreground bg-background overflow-y-visible',
          columnClass
        )}
        style={fontSize ? { fontSize: `${fontSize}px` } : undefined}
      >
        {sections.map((section, sectionIndex) => {
          const titleKey = `title:${sectionIndex}`;
          const pairedLyricIndexes = new Set<number>();
          return (
            <div key={sectionIndex} className="pt-4">
              <section className="song-section break-inside-avoid px-2 rounded border border-primary/30 relative overflow-y-visible">
                {section.title && (
                  <strong
                    dir="auto"
                    onClick={
                      notesEditable ? selectionAwareClick(() => openEditor(titleKey)) : undefined
                    }
                    className="font-semibold text-foreground relative bg-popover rounded border border-primary/30 py-1 px-2 -top-3 z-10 inline-block leading-none"
                  >
                    {section.title}
                  </strong>
                )}
                <div className="section-body relative -top-2">
                  {section.title && notes[titleKey] && (
                    <InlineNote
                      note={notes[titleKey]}
                      onClick={
                        notesEditable ? selectionAwareClick(() => openEditor(titleKey)) : undefined
                      }
                      fontSize={fontSize}
                    />
                  )}
                  {section.lines.map((line, lineIndex) => {
                    if (pairedLyricIndexes.has(lineIndex)) return null;
                    const lineKey = `${sectionIndex}:${lineIndex}`;
                    const openNote = (key: string) =>
                      notesEditable ? () => openEditor(key) : undefined;
                    const common = {
                      steps,
                      useFlats,
                      fontSize,
                      inlineDiagramInstrument:
                        inlineChordDiagrams && chordInstrument !== 'off'
                          ? chordInstrument
                          : undefined,
                      diagramScale: chordDiagramScale / 100,
                      chordNotation,
                      onChordClick:
                        chordInstrument === 'off' || !chordTapEnabled
                          ? undefined
                          : openChordPopover,
                    };
                    // A chord line and the lyric under it are one unit when both show.
                    const lyric = section.lines[lineIndex + 1];
                    if (
                      !hideTextLine &&
                      !hideChordLine &&
                      lyric?.trim() &&
                      isPureChordLine(line) &&
                      !isPureChordLine(lyric)
                    ) {
                      pairedLyricIndexes.add(lineIndex + 1);
                      const lyricKey = `${sectionIndex}:${lineIndex + 1}`;
                      return (
                        <ChordPair
                          key={lineIndex}
                          measure={measure}
                          chords={{ line, note: notes[lineKey], onClick: openNote(lineKey) }}
                          lyric={{
                            line: lyric,
                            note: notes[lyricKey],
                            onClick: openNote(lyricKey),
                          }}
                          {...common}
                        />
                      );
                    }
                    return (
                      <ChordLine
                        key={lineIndex}
                        line={line}
                        hideTextLine={hideTextLine}
                        hideChordLine={hideChordLine}
                        note={notes[lineKey]}
                        onLineClick={openNote(lineKey)}
                        {...common}
                      />
                    );
                  })}
                </div>
              </section>
            </div>
          );
        })}
      </div>

      {chordInstrument !== 'off' && (
        <>
          {showChordStrip && (
            <ChordStrip
              chords={uniqueChords}
              instrument={chordInstrument}
              scale={chordDiagramScale / 100}
              chordNotation={chordNotation}
              onChordClick={chordTapEnabled ? openChordPopover : undefined}
            />
          )}
          <ChordPopover
            open={openChord}
            onClose={() => setOpenChord(null)}
            instrument={chordInstrument}
            fontSize={fontSize ?? DEFAULT_FONT_SIZE}
            scale={chordDiagramScale / 100}
            chordNotation={chordNotation}
          />
        </>
      )}

      <Dialog open={editingKey !== null} onOpenChange={open => !open && closeEditor()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Note')}</DialogTitle>
          </DialogHeader>
          <textarea
            autoFocus
            dir={draft ? 'auto' : undefined}
            rows={3}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {
              // Enter saves (like a chat input); Shift+Enter still inserts a newline.
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                saveNote();
              }
            }}
            placeholder={t('e.g. I come in here')}
            // text-base (16px), not the dialog's inherited text-sm (14px) —
            // iOS/Android auto-zoom the viewport on focusing any input under
            // 16px, and that zoom can stay stuck after the dialog closes.
            className="w-full px-2 py-1 rounded border border-border bg-background text-base text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <DialogFooter>
            {editingKey && notes[editingKey] && (
              <Button variant="outline" onClick={removeNote}>
                {t('Delete')}
              </Button>
            )}
            <Button onClick={saveNote}>{t('Save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ChordSongContext.Provider>
  );
}
