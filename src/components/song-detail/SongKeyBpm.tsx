import { BPM_TEXT_CLASS, TONALITY_TEXT_CLASS } from '@/components/shared/chipStyles';
import type { TransposeOption } from '@/lib/chords/transpose';

/**
 * Key and BPM after the song title, on the same line, with the colors of the song list row.
 * After a transpose the original key is struck out and the new key follows.
 */
export function SongKeyBpm({
  tonality,
  bpm,
  transpose,
}: {
  tonality: string | null | undefined;
  bpm: number | null | undefined;
  transpose: TransposeOption | null;
}) {
  const hasBpm = bpm != null;
  if (!tonality && !hasBpm) return null;
  const changed = Boolean(tonality) && transpose && !transpose.isOriginal;
  return (
    <span className="text-sm font-medium whitespace-nowrap">
      {tonality && (
        <span dir="ltr" className={TONALITY_TEXT_CLASS}>
          {changed && transpose ? (
            <>
              <span className="text-muted-foreground line-through">{tonality}</span>{' '}
              {transpose.tonalityName}
            </>
          ) : (
            tonality
          )}
        </span>
      )}
      {tonality && hasBpm && <span className="text-muted-foreground"> · </span>}
      {hasBpm && <span className={BPM_TEXT_CLASS}>{bpm}</span>}
    </span>
  );
}
