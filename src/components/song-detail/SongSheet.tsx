import { useRef, type ReactNode, type TouchEvent } from 'react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';

const SWIPE_CLOSE_PX = 60;

/** The settings sheet of a song page. */
export function SongSheet({
  open,
  onOpenChange,
  title,
  side = 'bottom',
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** The end side of the screen (`left` in RTL). */
  side?: 'bottom' | 'left' | 'right';
  children: ReactNode;
}) {
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  // A swipe toward the screen edge the side panel sits on folds it away.
  const onTouchEnd = (event: TouchEvent) => {
    event.stopPropagation();
    const start = touchStart.current;
    touchStart.current = null;
    const end = event.changedTouches[0];
    if (!start || !end || side === 'bottom') return;
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    const towardEdge = side === 'right' ? dx : -dx;
    if (towardEdge > SWIPE_CLOSE_PX && Math.abs(dx) > Math.abs(dy) * 2) onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={side}
        className={cn('gap-3 px-4', side === 'bottom' ? 'pb-6' : 'overflow-y-auto py-4')}
        aria-describedby={undefined}
        // The sheet is a portal child of the song page, so React bubbles its
        // touches to the page's swipe handler: a drag on a control would flip the song.
        onTouchStart={event => {
          event.stopPropagation();
          const touch = event.touches[0];
          touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchMove={event => event.stopPropagation()}
        onTouchEnd={onTouchEnd}
      >
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <SheetDescription className="sr-only">{title}</SheetDescription>
        {children}
      </SheetContent>
    </Sheet>
  );
}
