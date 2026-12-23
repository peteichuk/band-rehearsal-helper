import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { matchPath, useLocation } from 'react-router-dom';
import { Ellipsis, type LucideIcon } from 'lucide-react';
import { useMainNav } from '@/hooks/useMainNav';
import { cn } from '@/lib/utils';
import { NAV_ITEM_ACTIVE_CLASS } from './navStyles';

/** True while a text field has focus: the on-screen keyboard covers the bar then. */
function useTextFieldFocused() {
  const { pathname } = useLocation();
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    const update = () => {
      const el = document.activeElement;
      setFocused(
        el instanceof HTMLElement &&
          (el.isContentEditable || el.matches('textarea, input:not([type=checkbox],[type=radio])'))
      );
    };
    // A removed field sends no focusout: check again on every route change.
    update();
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);
    return () => {
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
    };
  }, [pathname]);
  return focused;
}

/** The bar shows on list pages only: not on a song page, not in play mode, not while typing. */
export function useBottomBarVisible(isPlayMode: boolean, hideWhileTyping = true) {
  const { pathname } = useLocation();
  const typing = useTextFieldFocused() && hideWhileTyping;
  const onSong = Boolean(matchPath('/song/:songName', pathname));
  return !isPlayMode && !onSong && !typing;
}

/** The phone navigation: Songs, Setlists, Wishlist, More. */
export function BottomBar({ moreOpen, onOpenMore }: { moreOpen: boolean; onOpenMore: () => void }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const mainItems = useMainNav();
  // Pages that the More sheet opens: the More item stays lit on them.
  const onMore = /^\/settings(\/|$)/.test(pathname);
  const buttons: {
    key: string;
    label: string;
    icon: LucideIcon;
    active: boolean;
    onSelect: () => void;
  }[] = [
    ...mainItems.map(item => ({ ...item, active: item.active && !moreOpen })),
    {
      key: 'more',
      label: t('More'),
      icon: Ellipsis,
      active: moreOpen || onMore,
      onSelect: onOpenMore,
    },
  ];

  return (
    <nav
      aria-label={t('Main navigation')}
      className="print:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="flex gap-1 p-1">
        {buttons.map(item => {
          const Icon = item.icon;
          return (
            <li key={item.key} className="flex-1">
              <button
                type="button"
                aria-current={item.active ? 'page' : undefined}
                className={cn(
                  'flex h-14 w-full flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-medium text-muted-foreground',
                  item.active && NAV_ITEM_ACTIVE_CLASS
                )}
                onClick={item.onSelect}
              >
                <Icon className="size-6" />
                <span className="max-w-full truncate px-1">{item.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
