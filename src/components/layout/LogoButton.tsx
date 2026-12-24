import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import FaviconWhite from '@/assets/favicon-white.svg?react';
import { useMainNav } from '@/hooks/useMainNav';
import { cn } from '@/lib/utils';

/**
 * The app logo. It opens the song list, the same as "Songs" in the menu.
 * On the song list, it scrolls to the top.
 */
export function LogoButton({ className, children }: { className?: string; children?: ReactNode }) {
  const { pathname } = useLocation();
  const songs = useMainNav().find(item => item.key === 'songs')!;

  const onClick = () => {
    if (pathname === '/' && songs.active) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    songs.onSelect();
  };

  return (
    <button
      type="button"
      className={cn(
        // The pseudo-element makes the 36 px tile a 48 px touch target.
        "relative flex shrink-0 items-center after:absolute after:-inset-1.5 after:content-[''] gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
      title={songs.label}
      aria-label={songs.label}
      onClick={onClick}
    >
      {/* data-splash-target: where the launch splash's pick lands. */}
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary p-1"
        aria-hidden="true"
        data-splash-target
      >
        <FaviconWhite className="h-full w-full" />
      </span>
      {children}
    </button>
  );
}
