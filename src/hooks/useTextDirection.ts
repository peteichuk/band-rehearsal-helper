import { Direction } from 'radix-ui';
import type { TextDirection } from '@/lib/locale';

/** The direction of the UI. The source is the Radix provider in App.tsx. */
export function useTextDirection(): TextDirection {
  return Direction.useDirection();
}
