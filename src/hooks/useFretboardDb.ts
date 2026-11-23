import { useEffect, useState } from 'react';
import {
  loadFretboardDb,
  type ChordInstrument,
  type FretboardDb,
} from '@/lib/chords/chordDiagrams';

/** The chord database for a fretted instrument (null while loading, or for piano). */
export function useFretboardDb(instrument: ChordInstrument): FretboardDb | null {
  const [db, setDb] = useState<{ instrument: string; value: FretboardDb } | null>(null);
  useEffect(() => {
    if (instrument === 'piano') return;
    let cancelled = false;
    loadFretboardDb(instrument).then(value => {
      if (!cancelled) setDb({ instrument, value });
    });
    return () => {
      cancelled = true;
    };
  }, [instrument]);
  return db && db.instrument === instrument ? db.value : null;
}
