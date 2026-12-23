import { cn } from '@/lib/utils';

export const BUTTON_CLASS =
  'text-sm py-2.5 px-4 flex items-center justify-center gap-2 rounded font-medium transition-colors shrink-0';
export const PRIMARY_BUTTON_CLASS = cn(
  BUTTON_CLASS,
  'bg-primary text-primary-foreground hover:bg-primary/90'
);
export const PLAY_MODE_BUTTON_CLASS = cn(
  BUTTON_CLASS,
  'bg-green-600 hover:bg-green-700 text-white'
);
export const METRONOME_BUTTON_CLASS = cn(
  BUTTON_CLASS,
  'bg-orange-600 hover:bg-orange-700 text-white'
);
// A round icon button of the header (metronome, Live).
export const HEADER_CHIP_CLASS =
  'flex size-11 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-card text-foreground transition-colors hover:bg-muted';
