import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSwipeToReveal } from '@/hooks/useSwipeToReveal';
import { useTextDirection } from '@/hooks/useTextDirection';
import type { ReactNode } from 'react';

interface SwipeToDeleteRowProps {
  children: ReactNode;
  onDelete: () => void;
  deleteLabel?: string;
  /** No swipe and no delete button: the row only shows its content. */
  disabled?: boolean;
}

/** Telegram-style swipe-to-reveal-delete (mirrored in RTL). First swipe reveals the button; tapping it deletes. */
export function SwipeToDeleteRow({
  children,
  onDelete,
  deleteLabel,
  disabled = false,
}: SwipeToDeleteRowProps) {
  const { t } = useTranslation();
  const label = deleteLabel ?? t('Delete');
  const dir = useTextDirection();
  const swipe = useSwipeToReveal(dir);

  if (disabled) return <>{children}</>;

  return (
    <div className="relative overflow-hidden">
      <button
        type="button"
        title={label}
        onClick={() => {
          swipe.close();
          onDelete();
        }}
        // Hidden while the row rests: a rounded or see-through row would show the
        // red button behind it. The delay keeps it until the row has slid back.
        style={{
          width: swipe.revealWidth,
          visibility: swipe.isMoved ? 'visible' : 'hidden',
          transition: swipe.isMoved ? 'none' : 'visibility 0s linear 180ms',
        }}
        className="absolute inset-y-0 inset-e-0 flex items-center justify-center gap-1 bg-destructive text-destructive-foreground text-xs font-medium"
      >
        <Trash2 className="w-4 h-4" />
        {label}
      </button>

      <div
        style={swipe.style}
        {...swipe.handlers}
        onClickCapture={event => {
          if (!swipe.isOpen) return;
          event.preventDefault();
          event.stopPropagation();
          swipe.close();
        }}
      >
        {children}
      </div>
    </div>
  );
}
