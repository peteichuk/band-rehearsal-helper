import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LogIn, LogOut, RefreshCw, Settings, Share2, type LucideIcon } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { useShell } from '@/contexts/ShellActionsContext';
import { useOpenSettings } from '@/hooks/useOpenSettings';

function Row({
  icon: Icon,
  label,
  disabled,
  title,
  onSelect,
}: {
  icon: LucideIcon;
  label: ReactNode;
  disabled?: boolean;
  title?: string;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        disabled={disabled}
        title={title}
        className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-start text-sm font-medium hover:bg-muted disabled:opacity-50"
      >
        <Icon className="size-5 shrink-0" />
        <span className="flex-1 truncate">{label}</span>
      </button>
    </li>
  );
}

/** A group of rows. Groups after the first get a divider above them. */
function Section({ children }: { children: ReactNode }) {
  return (
    <ul className="flex flex-col border-t border-border-subtle py-1 first:border-t-0 first:pt-0 empty:hidden">
      {children}
    </ul>
  );
}

/** The phone "More" sheet: the items that do not fit in the bottom bar. */
export function MoreSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const { tableId, isFetching, auth, canEdit, openShare, refreshSongs } = useShell();
  const openSettings = useOpenSettings();
  // The action runs in the click itself: the browser blocks the Google window else.
  const close = (action: () => void) => () => {
    onOpenChange(false);
    action();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="gap-1 px-3 pb-3" aria-describedby={undefined}>
        <SheetTitle className="px-3 pt-2 text-base">{t('More')}</SheetTitle>
        <SheetDescription className="sr-only">{t('Main navigation')}</SheetDescription>
        <div className="flex flex-col">
          <Section>
            <Row icon={Share2} label={t('Share')} onSelect={close(openShare)} />
            <Row
              icon={RefreshCw}
              label={t('Refresh songs')}
              disabled={!tableId || isFetching}
              onSelect={close(refreshSongs)}
            />
          </Section>
          <Section>
            <Row icon={Settings} label={t('Settings')} onSelect={close(() => openSettings())} />
          </Section>
          <Section>
            {auth.isSignedIn ? (
              <>
                <li className="px-3 py-1 text-xs text-muted-foreground">
                  <span className="block truncate">
                    <bdi>{auth.email || t('Signed in')}</bdi>
                  </span>
                  {canEdit && <span className="block truncate">{t('Can edit songs')}</span>}
                </li>
                <Row icon={LogOut} label={t('Sign out')} onSelect={close(auth.signOut)} />
              </>
            ) : (
              <Row
                icon={LogIn}
                label={t('Sign in')}
                disabled={!auth.isReady}
                title={auth.isReady ? undefined : t('Google sign-in is not configured')}
                onSelect={close(auth.signIn)}
              />
            )}
          </Section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
