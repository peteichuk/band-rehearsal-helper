import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { MetronomeIcon } from '@/components/metronome/MetronomeIcon';
import { NEUTRAL_ICON_BUTTON_CLASS } from '@/components/shared/iconButtonStyles';
import { HEADER_CHIP_CLASS } from '@/components/layout/headerButtonStyles';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import FaviconWhite from '@/assets/favicon-white.svg?react';
import { cn } from '@/lib/utils';
import type { PageActions } from '@/types/pageActions';
import { DESKTOP_NAV_QUERY } from './breakpoints';
import { SheetSwitcher } from './SheetSwitcher';

interface HeaderProps {
  pageActions: PageActions;
  onOpenMetronome: () => void;
  isMetronomePlaying: boolean;
}

/**
 * The top bar, 56 px (`h-14`): the sticky bars of the pages use `top-14`.
 * Phone: the logo and the sheet switcher, or Back and the title. Desktop:
 * Back and the title (the sidebar holds the switcher).
 */
export function Header({ pageActions, onOpenMetronome, isMetronomePlaying }: HeaderProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isDesktop = useMediaQuery(DESKTOP_NAV_QUERY);
  const title = pageActions.title ?? null;

  const goBack = () => {
    if (pageActions.backTo) {
      navigate(pageActions.backTo, { state: pageActions.backState });
      return;
    }
    const next = new URLSearchParams(searchParams);
    next.delete('tonality');
    navigate(`/?${next.toString()}`);
  };

  return (
    <header className="print:hidden sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-border-subtle bg-background px-3">
      {pageActions.showBack && (
        <button
          type="button"
          className={cn(NEUTRAL_ICON_BUTTON_CLASS, 'p-2.5')}
          title={t('Back')}
          aria-label={t('Back')}
          onClick={goBack}
        >
          <ChevronLeft className="size-5 rtl:-scale-x-100" />
        </button>
      )}
      {isDesktop || pageActions.showBack ? (
        <p className="min-w-0 flex-1 truncate text-lg font-semibold">{title}</p>
      ) : (
        <>
          {/* data-splash-target: where the launch splash's pick lands. */}
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary p-1"
            aria-hidden="true"
            data-splash-target
          >
            <FaviconWhite className="h-full w-full" />
          </div>
          <div className="flex min-w-0 flex-1">
            <SheetSwitcher variant="pill" />
          </div>
        </>
      )}
      <button
        type="button"
        title={isMetronomePlaying ? t('Stop metronome') : t('Metronome')}
        aria-label={isMetronomePlaying ? t('Stop metronome') : t('Metronome')}
        data-metronome-trigger
        className={cn(
          HEADER_CHIP_CLASS,
          // Orange is the metronome color, same as in its modal.
          isMetronomePlaying
            ? 'border-orange-500 bg-orange-500 text-white hover:bg-orange-500 dark:border-orange-400 dark:bg-orange-400 dark:text-gray-900 dark:hover:bg-orange-400'
            : 'text-orange-500 hover:text-orange-500 dark:text-orange-400 dark:hover:text-orange-400'
        )}
        onClick={onOpenMetronome}
      >
        <MetronomeIcon playing={isMetronomePlaying} className="size-5" />
      </button>
    </header>
  );
}
