import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Heart } from 'lucide-react';
import { NEUTRAL_ICON_BUTTON_CLASS } from '@/components/shared/iconButtonStyles';
import { useLocalWishlist } from '@/hooks/useLocalWishlist';
import { showToast } from '@/lib/toast';
import { cn } from '@/lib/utils';

/** The heart of a song: keeps it in the wishlist of the open sheet. */
export function WishlistButton({
  songName,
  row = false,
  className,
}: {
  songName: string;
  /** In a song row: no border, like the "⋮" button. */
  row?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const { isWishlisted, toggleWishlist } = useLocalWishlist();
  // Set when the user adds the song: the heart pops once.
  const [popped, setPopped] = useState(false);
  useEffect(() => {
    if (!popped) return;
    const timer = window.setTimeout(() => setPopped(false), 450);
    return () => window.clearTimeout(timer);
  }, [popped]);

  const active = isWishlisted(songName);
  const label = active ? t('Remove from wishlist') : t('Add to wishlist');

  const onClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (!active) setPopped(true);
    toggleWishlist(songName);
    showToast(active ? t('Removed from wishlist') : t('Added to wishlist'), 'success');
  };

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        // In a row only the heart changes on hover: no square behind it.
        row
          ? 'group shrink-0 p-2.5 flex items-center justify-center rounded text-muted-foreground hover:text-destructive'
          : cn('group', NEUTRAL_ICON_BUTTON_CLASS, 'p-2.5'),
        className
      )}
    >
      <Heart
        // A kept song: red and filled; on hover the fill goes away (it
        // shows that a tap removes it). An empty heart turns red on hover.
        className={cn(
          'size-5 group-hover:text-destructive',
          active && 'fill-destructive text-destructive group-hover:fill-transparent',
          popped && 'animate-heart-pop group-hover:fill-destructive'
        )}
        aria-hidden
      />
    </button>
  );
}
