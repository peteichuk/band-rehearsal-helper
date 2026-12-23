import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getTransposeOptions, type TransposeOption } from '@/lib/chords/transpose';
import { isolate } from '@/lib/textDirection';

interface TransposeControlsProps {
  /** Changes when the song changes: the key of the URL is restored again. */
  resetKey?: string;
  originalTonality: string;
  /** Tonality name to pre-select (e.g. from a shared URL), or null for the original key. */
  targetTonality?: string | null;
  onTransposeChange: (option: TransposeOption) => void;
}

/**
 * The selected key of a song. It restores the key of the URL when the song
 * changes, so it must stay mounted while the song is open (the sheet that
 * shows `TransposeView` is not).
 */
export function useTransposeSelection({
  originalTonality,
  targetTonality,
  onTransposeChange,
  resetKey,
}: TransposeControlsProps) {
  const options = useMemo(() => getTransposeOptions(originalTonality), [originalTonality]);

  const initialIndex = useMemo(() => {
    if (targetTonality) {
      const index = options.findIndex(option => option.tonalityName === targetTonality);
      if (index !== -1) return index;
    }
    return Math.max(
      options.findIndex(option => option.isOriginal),
      0
    );
  }, [options, targetTonality]);

  const [selectedIndex, setSelectedIndex] = useState(initialIndex);

  // Reads off initialIndex, never off the old `selectedIndex`: that state
  // still belongs to the previous song for one tick, and notifying from it
  // saved a leftover key against the wrong song.
  useEffect(() => {
    setSelectedIndex(initialIndex);
    const option = options[initialIndex];
    if (option) onTransposeChange(option);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialIndex, options, resetKey]);

  // A real pick notifies from the event handler, not from an effect on
  // `selectedIndex`, which let a stale index through.
  const select = (index: number) => {
    setSelectedIndex(index);
    const option = options[index];
    if (option) onTransposeChange(option);
  };

  const step = (delta: 1 | -1) => {
    let next = selectedIndex + delta;
    if (next < 0) next = options.length - 1;
    if (next >= options.length) next = 0;
    select(next);
  };

  return { options, selectedIndex, select, step };
}

export function TransposeView({
  options,
  selectedIndex,
  select,
  step,
}: ReturnType<typeof useTransposeSelection>) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center gap-2">
      <Button type="button" size="icon" className="min-w-10 text-white" onClick={() => step(-1)}>
        -
      </Button>
      <Select value={String(selectedIndex)} onValueChange={value => select(Number(value))}>
        <SelectTrigger className="min-w-24 bg-primary text-white border-transparent hover:bg-primary/80 dark:bg-primary dark:hover:bg-primary/80 [&_svg]:text-white">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option, index) => (
            <SelectItem key={option.tonalityName + index} value={String(index)}>
              {option.isOriginal ? (
                t('{{tonality}} (Original)', { tonality: isolate(option.tonalityName) })
              ) : (
                <bdi dir="ltr">{option.tonalityName}</bdi>
              )}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="button" size="icon" className="min-w-10 text-white" onClick={() => step(1)}>
        +
      </Button>
    </div>
  );
}

export function TransposeControls(props: TransposeControlsProps) {
  return <TransposeView {...useTransposeSelection(props)} />;
}
