import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSwipeToReveal } from '@/hooks/useSwipeToReveal';
import { useTextDirection } from '@/hooks/useTextDirection';
import type { ReactNode } from 'react';

interface SwipeToDeleteRowProps {
  children: ReactNode;
  onDelete: () => void;
  deleteLabel?: string;
}

/** Telegram-style swipe-to-reveal-delete (mirrored in RTL). First swipe reveals the button; tapping it deletes. */
export function SwipeToDeleteRow({ children, onDelete, deleteLabel }: SwipeToDeleteRowProps) {
  const { t } = useTranslation();
  const label = deleteLabel ?? t('Delete');
  const dir = useTextDirection();
  const swipe = useSwipeToReveal(dir);

  return (
    <div className="relative overflow-hidden">
      <button
        type="button"
        title={label}
        onClick={() => {
          swipe.close();
          onDelete();
        }}
        style={{ width: swipe.revealWidth }}
        className="absolute inset-y-0 inset-e-0 flex items-center justify-center gap-1 bg-red-600 text-white text-xs font-medium"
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
