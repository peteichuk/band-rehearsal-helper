import { useMediaQuery } from '@/hooks/useMediaQuery';
import { setSidebarCollapsed, useAppPreferences } from '@/lib/appPreferences';
import { cn } from '@/lib/utils';
import { AppNav } from './AppNav';
import { WIDE_NAV_QUERY } from './breakpoints';

/**
 * The navigation from 768 px: sticky, the height of the screen.
 * It starts collapsed below 1280 px; the choice of the user wins.
 */
export function Sidebar() {
  const wide = useMediaQuery(WIDE_NAV_QUERY);
  const { sidebarCollapsed } = useAppPreferences();
  const collapsed = sidebarCollapsed ?? !wide;
  return (
    <aside
      className={cn(
        'print:hidden sticky top-0 h-dvh shrink-0 border-e border-border-subtle bg-card',
        collapsed ? 'w-19' : 'w-62'
      )}
    >
      <AppNav collapsed={collapsed} onToggleCollapsed={() => setSidebarCollapsed(!collapsed)} />
    </aside>
  );
}
