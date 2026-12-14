import { useEffect, useState, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  Theater,
  HelpCircle,
  Info,
  Languages,
  LogIn,
  LogOut,
  Plus,
  Settings,
  SunMoon,
} from 'lucide-react';
import { AddSheetDialog } from '@/components/song-list/AddSheetDialog';
import { SavedSheetPicker } from '@/components/song-list/SavedSheetPicker';
import { renameSavedSheet, setPendingSheetName } from '@/lib/savedSheets';
import { ThemeSelect } from '@/components/layout/ThemeSelect';
import { SettingsLanguageSection } from '@/components/settings/SettingsLanguageSection';
import { MetronomeIcon } from '@/components/metronome/MetronomeIcon';
import { useMenuOpen, useSetMenuOpen } from '@/contexts/MenuContext';
import { useTextDirection } from '@/hooks/useTextDirection';
import { isolate } from '@/lib/textDirection';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  METRONOME_BUTTON_CLASS,
  PLAY_MODE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/components/layout/headerButtonStyles';
import ReloadIcon from '@/assets/icons/refresh.svg?react';
import ShareIcon from '@/assets/icons/share.svg?react';
import FaviconWhite from '@/assets/favicon-white.svg?react';
import { cn } from '@/lib/utils';
import type { PageActions } from '@/types/pageActions';
import type { GoogleAuthState } from '@/hooks/useGoogleAuth';

// No background at rest (plain menu row, like DropdownMenuItem) — only
// hover:bg-gray-100 dark:hover:bg-gray-800 highlights it, so the sheet
// reads as one clean menu instead of a stack of separate card buttons.
const MENU_ITEM_CLASS =
  'flex items-center gap-3 w-full rounded-lg px-3 py-3 text-base font-medium text-start hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-accent-foreground transition-colors disabled:opacity-50 disabled:pointer-events-none';

/**
 * Hamburger icon that morphs into an X as `open` toggles. Always a 20px
 * glyph — this app's one standard icon size (it's what matches text-sm's own
 * line-height, so an icon-only button ends up the same height as a text
 * button; see button.tsx's sizing-formula comment) — so both the header
 * trigger and the sheet's own close button stay consistent with every other
 * icon in the app; only their surrounding padding differs.
 */
/**
 * Lets the Theme/Language rows below open their embedded select from a
 * click anywhere on the row, not just its small trigger — same effect as
 * clicking the trigger directly. Bails out when the click already
 * originated inside the trigger, since that's already handled natively
 * (forwarding it too would just re-toggle the select shut).
 *
 * Dispatches a real `pointerdown` instead of calling `trigger.click()`:
 * Radix's SelectTrigger only opens from a bare `click` event while its
 * internal pointer-type ref is still at its default ("touch") — the first
 * genuine mouse pointerdown on the trigger flips that ref to "mouse" for
 * good, after which a synthetic `.click()` (no pointerdown of its own) is
 * silently ignored. A mouse-typed pointerdown goes through the same path a
 * real click does every time, so this keeps working after that first click.
 */
function openEmbeddedSelect(event: MouseEvent<HTMLDivElement>) {
  const target = event.target as HTMLElement;
  if (target.closest('[data-slot="select-trigger"]')) return;
  const trigger = event.currentTarget.querySelector<HTMLElement>('[data-slot="select-trigger"]');
  trigger?.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
      pointerType: 'mouse',
      button: 0,
    })
  );
}

function MenuToggleIcon({ open }: { open: boolean }) {
  return (
    <span className="relative flex h-5 w-5 items-center justify-center">
      <span
        className={cn(
          'absolute block h-0.5 w-5 rounded-full bg-current transition-transform duration-200',
          open ? 'translate-y-0 rotate-45' : '-translate-y-[6px]'
        )}
      />
      <span
        className={cn(
          'absolute block h-0.5 w-5 rounded-full bg-current transition-opacity duration-150',
          open && 'opacity-0'
        )}
      />
      <span
        className={cn(
          'absolute block h-0.5 w-5 rounded-full bg-current transition-transform duration-200',
          open ? 'translate-y-0 -rotate-45' : 'translate-y-[6px]'
        )}
      />
    </span>
  );
}

interface HeaderProps {
  pageActions: PageActions;
  tableId: string | null;
  onTableIdChange: (tableId: string) => void;
  onOpenShare: () => void;
  onOpenMetronome: () => void;
  isMetronomePlaying: boolean;
  /** Re-fetches the sheet's songs in place (no full page reload — that would drop app state). */
  onRefresh: () => void;
  /** Play mode is a per-song view — its button is disabled anywhere else. */
  canPlayMode: boolean;
  onEnterPlayMode: () => void;
  /** Whether `useSongsQuery` currently has a request in flight for `tableId`. */
  isTableFetching: boolean;
  /**
   * Whether `useSongsQuery` has resolved successfully for `tableId` — not
   * just "not fetching", since a brand-new `tableId` reads `isFetching:
   * false` for one render before the fetch actually dispatches (it's kicked
   * off from an effect, a tick after the `tableId` prop itself updates).
   * `isSuccess` only flips once there's really data for it (or instantly, if
   * it was already cached).
   */
  isTableLoaded: boolean;
  auth: GoogleAuthState;
  canEdit: boolean;
  onAddSong: () => void;
}

export function Header({
  pageActions,
  tableId,
  onTableIdChange,
  onOpenShare,
  onOpenMetronome,
  isMetronomePlaying,
  onRefresh,
  canPlayMode,
  onEnterPlayMode,
  isTableFetching,
  isTableLoaded,
  auth,
  canEdit,
  onAddSong,
}: HeaderProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Settings is a page now (SettingsPage) — remember where it was opened
  // from (with that page's own state), so its back arrow returns right there.
  const openSettings = () => {
    if (location.pathname.startsWith('/settings')) return;
    navigate(`/settings${location.search}`, {
      state: { returnTo: { to: location.pathname + location.search, state: location.state } },
    });
  };
  const menuOpen = useMenuOpen();
  const dir = useTextDirection();
  const setMenuOpen = useSetMenuOpen();

  // Closes the menu once the table submitted from it has actually loaded:
  // the `tableId` prop has caught up to what was typed, *and* the query for
  // it has resolved (`isSuccess`), not merely "stopped fetching" (see the
  // prop doc comment for why that distinction matters).
  const [pendingTableId, setPendingTableId] = useState<string | null>(null);
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);

  // "Add sheet": the dialog already loaded the sheet (it is in the query
  // cache), so it opens at once. The name is saved with it (savedSheets.ts).
  // The open sheet only gets its new name.
  const addSheet = (id: string, name: string) => {
    if (id === tableId) {
      if (name) renameSavedSheet(id, name);
      return;
    }
    setPendingSheetName(id, name);
    setPendingTableId(id);
    onTableIdChange(id);
  };
  useEffect(() => {
    if (pendingTableId && tableId === pendingTableId && isTableLoaded) {
      setMenuOpen(false);
      setPendingTableId(null);
    }
  }, [pendingTableId, tableId, isTableLoaded, setMenuOpen]);

  return (
    <header className="print:hidden sticky top-0 z-40 bg-blue-600 dark:bg-blue-800 text-white px-2 py-2 shadow-lg">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex items-center gap-2">
          {pageActions.showBack && (
            <button
              type="button"
              className={PRIMARY_BUTTON_CLASS}
              title={t('Back')}
              aria-label={t('Back')}
              onClick={() => {
                if (pageActions.backTo) {
                  navigate(pageActions.backTo, { state: pageActions.backState });
                  return;
                }
                const next = new URLSearchParams(searchParams);
                next.delete('tonality');
                navigate(`/?${next.toString()}`);
              }}
            >
              <ChevronLeft className="w-5 h-5 rtl:-scale-x-100" />
            </button>
          )}
          {/* Logo only on the catalog (Library/Setlists) — deeper pages
              have the back arrow in this spot instead. Purely decorative:
              it'd only ever link to the page it's already on. */}
          {!pageActions.showBack && (
            // data-splash-target: where the launch splash's thrown pick lands (src/lib/splash.ts).
            <div className="w-10 h-10 shrink-0" aria-hidden="true" data-splash-target>
              <FaviconWhite className="w-full h-full" />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            title={t('Refresh songs')}
            aria-label={t('Refresh songs')}
            disabled={!tableId || isTableFetching}
            className={cn(PRIMARY_BUTTON_CLASS, 'disabled:opacity-70 disabled:cursor-default')}
            onClick={onRefresh}
          >
            <ReloadIcon
              className={cn(
                'w-5 h-5',
                isTableFetching && 'animate-spin motion-reduce:animate-none'
              )}
            />
          </button>

          <button
            type="button"
            title={isMetronomePlaying ? t('Stop metronome') : t('Metronome')}
            aria-label={isMetronomePlaying ? t('Stop metronome') : t('Metronome')}
            data-metronome-trigger
            className={METRONOME_BUTTON_CLASS}
            onClick={onOpenMetronome}
          >
            <MetronomeIcon playing={isMetronomePlaying} className="w-5 h-5" />
          </button>

          <button
            type="button"
            title={canPlayMode ? t('Play mode') : t('Open a song to use Play mode')}
            disabled={!canPlayMode}
            className={cn(
              PLAY_MODE_BUTTON_CLASS,
              'disabled:opacity-40 disabled:pointer-events-none'
            )}
            onClick={onEnterPlayMode}
          >
            <Theater className="w-5 h-5" />
            <span className="sr-only">{t('Play mode')}</span>
          </button>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                title={t('Menu')}
                aria-label={t('Menu')}
                className={PRIMARY_BUTTON_CLASS}
              >
                <MenuToggleIcon open={menuOpen} />
              </button>
            </SheetTrigger>
            <SheetContent
              side={dir === 'rtl' ? 'left' : 'right'}
              className="w-80 p-0"
              // Radix returns focus to the trigger (the hamburger button) on
              // close by default. If the sheet was closed by pressing Enter
              // in an input (for example in "Add sheet"), that same keypress's keyup lands
              // on the now-focused trigger button and re-activates it as a
              // native button click — reopening the sheet right after it
              // closed. Suppressing the auto-focus avoids that.
              onCloseAutoFocus={event => event.preventDefault()}
            >
              <SheetHeader className="justify-end">
                <SheetTitle className="sr-only">{t('Menu')}</SheetTitle>
                <SheetClose asChild>
                  <button
                    type="button"
                    title={t('Close')}
                    className="flex p-1.5 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <MenuToggleIcon open />
                  </button>
                </SheetClose>
              </SheetHeader>

              <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1">
                {canEdit && (
                  <SheetClose asChild>
                    <button type="button" className={MENU_ITEM_CLASS} onClick={onAddSong}>
                      <Plus className="w-4 h-4 shrink-0" />
                      {t('Add Song')}
                    </button>
                  </SheetClose>
                )}

                <SheetClose asChild>
                  <button type="button" className={MENU_ITEM_CLASS} onClick={onOpenShare}>
                    <ShareIcon className="w-4 h-4 shrink-0" />
                    {t('Share')}
                  </button>
                </SheetClose>

                <div className="my-2 border-t border-border" />
                {/* Saved sheets: one tap switches the sheet and its own data. */}
                <SavedSheetPicker
                  currentId={tableId}
                  disabled={isTableFetching}
                  onSelect={id => {
                    setPendingTableId(id);
                    onTableIdChange(id);
                  }}
                />
                {/* A menu row like the others, in blue: the main action of this block. The dialog loads the sheet first. */}
                <button
                  type="button"
                  className={cn(
                    MENU_ITEM_CLASS,
                    'text-blue-700 dark:text-blue-300 hover:bg-blue-50 hover:text-blue-800 dark:hover:bg-blue-950/50 dark:hover:text-blue-200'
                  )}
                  onClick={() => setIsAddSheetOpen(true)}
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  {t('Add sheet')}
                </button>
                <SheetClose asChild>
                  <button
                    type="button"
                    className="px-3 py-1 text-start text-xs text-blue-700 dark:text-blue-300 hover:underline"
                    onClick={() =>
                      navigate(`/settings/sheets${location.search}`, {
                        state: {
                          returnTo: {
                            to: location.pathname + location.search,
                            state: location.state,
                          },
                        },
                      })
                    }
                  >
                    {t('Manage sheets')}
                  </button>
                </SheetClose>

                <div className="my-2 border-t border-border" />

                <div
                  className="flex items-center gap-3 w-full rounded-lg px-3 py-1 text-base font-medium hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                  onClick={openEmbeddedSelect}
                >
                  <SunMoon className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{t('Theme')}</span>
                  <ThemeSelect />
                </div>

                <div
                  className="flex items-center gap-3 w-full rounded-lg px-3 py-1 text-base font-medium hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                  onClick={openEmbeddedSelect}
                >
                  <Languages className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{t('Language')}</span>
                  <SettingsLanguageSection />
                </div>

                <SheetClose asChild>
                  <button type="button" className={MENU_ITEM_CLASS} onClick={openSettings}>
                    <Settings className="w-4 h-4 shrink-0" />
                    {t('Settings')}
                  </button>
                </SheetClose>

                <a href="landing.html" className={MENU_ITEM_CLASS}>
                  <Info className="w-4 h-4 shrink-0" />
                  {t('About')}
                </a>

                <a href="faq.html" className={MENU_ITEM_CLASS}>
                  <HelpCircle className="w-4 h-4 shrink-0" />
                  {t('FAQ')}
                </a>

                <div className="my-2 border-t border-border" />

                {auth.isSignedIn ? (
                  <SheetClose asChild>
                    <button type="button" className={MENU_ITEM_CLASS} onClick={auth.signOut}>
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {auth.email
                          ? t('Sign out ({{email}})', { email: isolate(auth.email) })
                          : t('Sign out')}
                      </span>
                    </button>
                  </SheetClose>
                ) : (
                  <SheetClose asChild>
                    <button
                      type="button"
                      className={MENU_ITEM_CLASS}
                      disabled={!auth.isReady}
                      onClick={auth.signIn}
                      title={auth.isReady ? undefined : t('Google sign-in is not configured')}
                    >
                      <LogIn className="w-4 h-4 shrink-0" />
                      {t('Sign in')}
                    </button>
                  </SheetClose>
                )}
              </div>
            </SheetContent>
          </Sheet>
          <AddSheetDialog
            open={isAddSheetOpen}
            onOpenChange={setIsAddSheetOpen}
            currentTableId={tableId}
            onAdd={addSheet}
          />
        </div>
      </div>
    </header>
  );
}
