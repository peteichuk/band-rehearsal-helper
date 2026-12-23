import { useTranslation } from 'react-i18next';
import { ChevronsUpDown, LogIn, LogOut, Settings, UserRound } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useShell } from '@/contexts/ShellActionsContext';
import { useOpenSettings } from '@/hooks/useOpenSettings';
import { cn } from '@/lib/utils';
import { NAV_ITEM_CLASS } from './navStyles';

/**
 * The bottom of the sidebar. Signed in with Google: a menu with Settings and
 * Sign out. Signed out: Settings and "Sign in". Collapsed: icons only.
 */
export function GoogleFooter({ collapsed }: { collapsed: boolean }) {
  const { t } = useTranslation();
  const { auth, canEdit } = useShell();
  const openSettings = useOpenSettings();
  const name = auth.email || t('Signed in');
  const itemClass = cn(NAV_ITEM_CLASS, collapsed && 'justify-center px-0');

  return (
    <div className="flex flex-col gap-1 border-t border-border-subtle pt-2">
      {auth.isSignedIn ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={name}
              title={collapsed ? name : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-start hover:bg-muted aria-expanded:bg-muted',
                collapsed && 'justify-center px-0'
              )}
            >
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold"
              >
                {auth.email ? auth.email.charAt(0).toUpperCase() : <UserRound className="size-4" />}
              </span>
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block truncate font-semibold">
                      <bdi>{name}</bdi>
                    </span>
                    {canEdit && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {t('Can edit songs')}
                      </span>
                    )}
                  </span>
                  <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="min-w-56">
            <DropdownMenuItem onSelect={() => openSettings()}>
              <Settings className="size-5" />
              {t('Settings')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={auth.signOut}>
              <LogOut className="size-5 rtl:-scale-x-100" />
              {t('Sign out')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <>
          <button
            type="button"
            className={itemClass}
            title={collapsed ? t('Settings') : undefined}
            aria-label={t('Settings')}
            onClick={() => openSettings()}
          >
            <Settings className="size-5 shrink-0" />
            {!collapsed && t('Settings')}
          </button>
          {/* The browser blocks the Google window unless the click opens it directly. */}
          <button
            type="button"
            className={itemClass}
            disabled={!auth.isReady}
            title={
              auth.isReady
                ? collapsed
                  ? t('Sign in')
                  : undefined
                : t('Google sign-in is not configured')
            }
            aria-label={t('Sign in')}
            onClick={auth.signIn}
          >
            <LogIn className="size-5 shrink-0 rtl:-scale-x-100" />
            {!collapsed && t('Sign in')}
          </button>
        </>
      )}
    </div>
  );
}
