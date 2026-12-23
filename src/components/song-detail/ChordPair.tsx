import { Fragment } from 'react';
import { cn } from '@/lib/utils';
import { selectionAwareClick } from '@/lib/selectionAwareClick';
import { pairChordsWithLyric, type LineSegment } from '@/lib/chords/parseLine';
import { transposeChord, type ChordNotation } from '@/lib/chords/transpose';
import type { ChordInstrument } from '@/lib/chords/chordDiagrams';
import { ChordToken } from '@/components/song-detail/ChordLine';
import { InlineNote } from '@/components/song-detail/InlineNote';

interface PairedLine {
  line: string;
  note?: string;
  onClick?: () => void;
}

interface ChordPairProps {
  chords: PairedLine;
  lyric: PairedLine;
  measure: (text: string) => number;
  steps: number;
  useFlats: boolean;
  fontSize?: number;
  onChordClick?: (chord: string, element: HTMLElement) => void;
  inlineDiagramInstrument?: ChordInstrument;
  diagramScale?: number;
  chordNotation?: ChordNotation;
}

/**
 * A chord line over its lyric line. Each chord sits on top of its syllable and
 * the two wrap as one, so a long line never separates the chords from the
 * words. Each line keeps its own note: a tap on the chord row or on the words
 * opens the note of that line.
 */
export function ChordPair({
  chords,
  lyric,
  measure,
  steps,
  useFlats,
  fontSize,
  onChordClick,
  inlineDiagramInstrument,
  diagramScale = 1,
  chordNotation = 'american',
}: ChordPairProps) {
  const words = pairChordsWithLyric(chords.line, lyric.line, measure);
  const openChordsNote = chords.onClick ? selectionAwareClick(chords.onClick) : undefined;
  const openLyricNote = lyric.onClick ? selectionAwareClick(lyric.onClick) : undefined;

  const renderSegments = (segments: LineSegment[]) =>
    segments.map((segment, index) =>
      segment.type === 'chord' ? (
        <ChordToken
          key={index}
          chord={transposeChord(segment.value, steps, useFlats)}
          onChordClick={onChordClick}
          inlineDiagramInstrument={inlineDiagramInstrument}
          fontSize={fontSize}
          diagramScale={diagramScale}
          chordNotation={chordNotation}
        />
      ) : (
        <Fragment key={index}>{segment.value}</Fragment>
      )
    );

  return (
    <>
      <div
        className={cn(
          'leading-none',
          lyric.onClick &&
            '-mx-1 cursor-pointer rounded px-1 active:bg-amber-100 dark:active:bg-amber-900/40',
          (chords.note || lyric.note) &&
            '-ms-1 border-s-2 border-amber-400 bg-amber-50 ps-1 dark:border-amber-500 dark:bg-amber-950/30'
        )}
      >
        {words.map((word, wordIndex) => (
          <span key={wordIndex} className="inline-block whitespace-pre align-top">
            {word.map((atom, atomIndex) => (
              <span key={atomIndex} className="inline-flex flex-col align-top">
                <span
                  onClick={openChordsNote}
                  className="chord-line min-h-[1em] pe-[0.4em] text-brand-ink"
                >
                  {atom.chords.map((chordWord, index) => (
                    <Fragment key={index}>
                      {index > 0 && ' '}
                      {renderSegments(chordWord)}
                    </Fragment>
                  ))}
                </span>
                <span onClick={openLyricNote} className="text-line">
                  {renderSegments(atom.text)}
                </span>
              </span>
            ))}
          </span>
        ))}
      </div>
      {chords.note && (
        <InlineNote note={chords.note} onClick={openChordsNote} fontSize={fontSize} />
      )}
      {lyric.note && <InlineNote note={lyric.note} onClick={openLyricNote} fontSize={fontSize} />}
    </>
  );
}
