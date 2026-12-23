import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, FileSpreadsheet, Plus, Settings2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { useShell } from '@/contexts/ShellActionsContext';
import { useOpenSettings } from '@/hooks/useOpenSettings';
import { useSavedSheets, useSheetDisplayName } from '@/hooks/useSavedSheets';
import { useTextDirection } from '@/hooks/useTextDirection';
import type { SavedSheet } from '@/lib/savedSheets';
import { cn } from '@/lib/utils';

const ACTION_ROW =
  'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-start text-sm font-medium hover:bg-muted';

/** The blue square with the first letter of the sheet name. */
function SheetAvatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
    >
      {name ? Array.from(name)[0].toUpperCase() : <FileSpreadsheet className="size-4" />}
    </span>
  );
}

function SheetList({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const { tableId, isFetching, selectSheet, openAddSheet } = useShell();
  const openSettings = useOpenSettings();
  const sheets = useSavedSheets();
  const displayName = useSheetDisplayName();
  const run = (action: () => void) => () => {
    onDone();
    action();
  };

  return (
    <>
      {sheets.length > 0 && (
        <ul
          aria-label={t('Saved sheets')}
          className="flex max-h-[50dvh] flex-col gap-2 overflow-y-auto"
        >
          {sheets.map((sheet: SavedSheet) => {
            const isCurrent = sheet.id === tableId;
            return (
              <li key={sheet.id}>
                <button
                  type="button"
                  disabled={isFetching}
                  aria-current={isCurrent ? 'true' : undefined}
                  onClick={run(() => !isCurrent && selectSheet(sheet.id))}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl border p-3 text-start transition-colors hover:bg-muted disabled:opacity-60',
                    isCurrent ? 'border-primary bg-muted' : 'border-border-subtle'
                  )}
                >
                  <SheetAvatar name={sheet.name} />
                  <span
                    className={cn(
                      'min-w-0 flex-1 truncate text-sm font-semibold',
                      !sheet.name && 'italic'
                    )}
                  >
                    <bdi>{displayName(sheet)}</bdi>
                  </span>
                  {isCurrent && <Check className="size-5 shrink-0 text-brand-ink" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-col gap-1">
        <button type="button" className={ACTION_ROW} onClick={run(openAddSheet)}>
          <Plus className="size-5 shrink-0" />
          <span className="flex-1 truncate">{t('Add sheet')}</span>
        </button>
        <button type="button" className={ACTION_ROW} onClick={run(() => openSettings('sheets'))}>
          <Settings2 className="size-5 shrink-0" />
          <span className="flex-1 truncate">{t('Manage sheets')}</span>
        </button>
      </div>
    </>
  );
}

/** The switcher: a pill in the phone header, a button at the top of the sidebar. */
export function SheetSwitcher({
  variant,
  collapsed = false,
}: {
  variant: 'pill' | 'sidebar';
  collapsed?: boolean;
}) {
  const { t } = useTranslation();
  const { tableId, songCount } = useShell();
  const sheets = useSavedSheets();
  const displayName = useSheetDisplayName();
  const dir = useTextDirection();
  const [open, setOpen] = useState(false);
  const current = sheets.find(sheet => sheet.id === tableId);
  const name = tableId ? displayName(current) : t('Choose a sheet');
  const line = tableId && songCount !== null ? t('{{count}} song(s)', { count: songCount }) : null;

  const trigger = (
    <button
      type="button"
      aria-label={`${t('Switch sheet')}: ${name}`}
      title={collapsed ? name : undefined}
      aria-expanded={open}
      onClick={variant === 'pill' ? () => setOpen(true) : undefined}
      className={cn(
        'flex min-w-0 items-center gap-2 text-start hover:bg-muted',
        variant === 'pill'
          ? 'h-11 max-w-full rounded-full border border-border-subtle bg-card ps-1.5 pe-3'
          : 'w-full rounded-xl p-1.5',
        collapsed && 'justify-center'
      )}
    >
      <SheetAvatar name={current?.name ?? ''} />
      {!collapsed && (
        <>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-semibold">
              <bdi>{name}</bdi>
            </span>
            {line && <span className="block truncate text-xs text-muted-foreground">{line}</span>}
          </span>
          <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </>
      )}
    </button>
  );

  // No focus return to the trigger: when Enter closes the panel, the keyup of the
  // same key would press the trigger and open the panel again.
  const keepFocus = (event: Event) => event.preventDefault();
  const list = <SheetList onDone={() => setOpen(false)} />;

  if (variant === 'pill') {
    return (
      <>
        {trigger}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="bottom"
            className="gap-2 px-4 pb-4"
            aria-describedby={undefined}
            onCloseAutoFocus={keepFocus}
          >
            <SheetTitle className="px-1 pt-2 text-base">{t('Saved sheets')}</SheetTitle>
            <SheetDescription className="sr-only">{t('Switch sheet')}</SheetDescription>
            {list}
          </SheetContent>
        </Sheet>
      </>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        side={dir === 'rtl' ? 'left' : 'right'}
        align="start"
        className="flex w-80 flex-col gap-2 p-3"
        onCloseAutoFocus={keepFocus}
      >
        <p className="px-1 text-sm font-semibold">{t('Saved sheets')}</p>
        {list}
      </PopoverContent>
    </Popover>
  );
}
