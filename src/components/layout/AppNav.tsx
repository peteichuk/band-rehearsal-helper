import { useTranslation } from 'react-i18next';
import { ChevronsLeft, ChevronsRight, RefreshCw, Share2 } from 'lucide-react';
import FaviconWhite from '@/assets/favicon-white.svg?react';
import { useShell } from '@/contexts/ShellActionsContext';
import { useMainNav, type NavItem } from '@/hooks/useMainNav';
import { cn } from '@/lib/utils';
import { GoogleFooter } from './GoogleFooter';
import { NAV_ITEM_ACTIVE_CLASS, NAV_ITEM_CLASS } from './navStyles';
import { SheetSwitcher } from './SheetSwitcher';

/** The content of the sidebar. Collapsed: icons only, with a title. */
export function AppNav({
  collapsed,
  onToggleCollapsed,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
}) {
  const { t } = useTranslation();
  const { tableId, isFetching, openShare, refreshSongs } = useShell();
  const mainItems = useMainNav();
  const Collapse = collapsed ? ChevronsRight : ChevronsLeft;
  const collapseLabel = collapsed ? t('Expand menu') : t('Collapse menu');

  const actions: (NavItem & { disabled?: boolean })[] = [
    { key: 'share', label: t('Share'), icon: Share2, active: false, onSelect: openShare },
    {
      key: 'refresh',
      label: t('Refresh songs'),
      icon: RefreshCw,
      active: false,
      disabled: !tableId || isFetching,
      onSelect: refreshSongs,
    },
  ];

  const renderRow = (item: NavItem & { disabled?: boolean }) => {
    const Icon = item.icon;
    return (
      <li key={item.key}>
        <button
          type="button"
          disabled={item.disabled}
          aria-current={item.active ? 'page' : undefined}
          aria-label={item.label}
          title={collapsed ? item.label : undefined}
          className={cn(
            NAV_ITEM_CLASS,
            collapsed && 'justify-center px-0',
            item.active && NAV_ITEM_ACTIVE_CLASS
          )}
          onClick={item.onSelect}
        >
          <Icon
            className={cn(
              'size-5 shrink-0',
              item.key === 'refresh' && isFetching && 'animate-spin motion-reduce:animate-none'
            )}
          />
          {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
        </button>
      </li>
    );
  };

  return (
    <nav aria-label={t('Main navigation')} className="flex h-full min-h-0 flex-col gap-2 p-3">
      <div className={cn('flex items-center gap-2 px-1 pb-1', collapsed && 'justify-center')}>
        {/* data-splash-target: where the launch splash's pick lands. */}
        <div
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary p-1"
          aria-hidden="true"
          data-splash-target
        >
          <FaviconWhite className="h-full w-full" />
        </div>
        {!collapsed && <span className="font-bold">Band Rehearsal Helper</span>}
      </div>
      <SheetSwitcher variant="sidebar" collapsed={collapsed} />
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        <ul className="flex flex-col gap-0.5">{mainItems.map(renderRow)}</ul>
        <div className="my-1 border-t border-border-subtle" />
        <ul className="flex flex-col gap-0.5">{actions.map(renderRow)}</ul>
      </div>
      <GoogleFooter collapsed={collapsed} />
      <button
        type="button"
        aria-label={collapseLabel}
        title={collapseLabel}
        className={cn(NAV_ITEM_CLASS, collapsed && 'justify-center px-0')}
        onClick={onToggleCollapsed}
      >
        <Collapse className="size-5 shrink-0 rtl:-scale-x-100" />
        {!collapsed && collapseLabel}
      </button>
    </nav>
  );
}
