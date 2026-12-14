import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy, ExternalLink, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CopySheetSettingsDialog } from '@/components/settings/CopySheetSettingsDialog';
import { useSavedSheets, useSheetDisplayName } from '@/hooks/useSavedSheets';
import {
  getSavedSheet,
  mergeSavedSheets,
  removeSavedSheet,
  renameSavedSheet,
  type SavedSheet,
} from '@/lib/savedSheets';
import { deleteScopeData, scopeHasData, sheetScope } from '@/lib/storageScope';
import { extractSheetId } from '@/lib/google/sheetId';
import { confirmAction } from '@/lib/confirm';
import { showToast } from '@/lib/toast';
import { NEUTRAL_ICON_BUTTON_CLASS } from '@/components/shared/iconButtonStyles';
import { cn } from '@/lib/utils';

// text-base (16px): iOS Safari zooms the page on focus for a smaller font.
const INPUT_CLASS =
  'w-full py-[7px] px-3 rounded text-base text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-400';

interface SettingsSheetsSectionProps {
  tableId: string | null;
  onOpenSheet: (tableId: string) => void;
}

/**
 * Settings → Google Sheets: the saved sheets of this device. Each sheet has
 * a name and its own favorites, setlists, notes and other per-song data.
 */
export function SettingsSheetsSection({ tableId, onOpenSheet }: SettingsSheetsSectionProps) {
  const { t, i18n } = useTranslation();
  const sheets = useSavedSheets();
  const displayName = useSheetDisplayName();
  const [newLink, setNewLink] = useState('');
  const [newName, setNewName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [isCopyOpen, setIsCopyOpen] = useState(false);

  const currentSheet = getSavedSheet(tableId);
  const otherSheetCount = sheets.filter(sheet => sheet.id !== tableId).length;

  const addSheet = () => {
    const id = extractSheetId(newLink.trim());
    if (!id) return;
    if (getSavedSheet(id)) {
      if (newName.trim()) renameSavedSheet(id, newName);
      showToast(t('This sheet is already saved.'), 'info');
    } else {
      mergeSavedSheets([{ id, name: newName }]);
      showToast(t('Sheet saved.'), 'success');
    }
    setNewLink('');
    setNewName('');
  };

  const startRename = (sheet: SavedSheet) => {
    setRenamingId(sheet.id);
    setRenameValue(sheet.name);
  };

  const commitRename = () => {
    if (renamingId) renameSavedSheet(renamingId, renameValue);
    setRenamingId(null);
  };

  const removeSheet = async (sheet: SavedSheet) => {
    const name = displayName(sheet);
    const confirmed = await confirmAction(t('Remove "{{name}}" from the saved sheets?', { name }), {
      confirmLabel: t('Remove'),
    });
    if (!confirmed) return;
    const scope = sheetScope(sheet.id);
    if (scopeHasData(scope)) {
      const deleteData = await confirmAction(
        t(
          'Also delete the data of this sheet on this device (favorites, setlists, notes and other choices)? If you keep it, it comes back when you open the sheet again.'
        ),
        { confirmLabel: t('Delete data') }
      );
      if (deleteData) deleteScopeData(scope);
    }
    removeSavedSheet(sheet.id);
  };

  const formatOpened = (sheet: SavedSheet) =>
    sheet.lastOpenedAt > 0
      ? t('Opened {{date}}', {
          date: new Date(sheet.lastOpenedAt).toLocaleDateString(i18n.language),
        })
      : t('Not opened yet');

  return (
    <div className="space-y-6">
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {t(
          'Each sheet keeps its own favorites, labels, setlists, notes and other per-song choices on this device.'
        )}
      </p>

      {sheets.length > 0 ? (
        <ul className="rounded-lg border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
          {sheets.map(sheet => {
            const isCurrent = sheet.id === tableId;
            const isRenaming = renamingId === sheet.id;
            return (
              <li key={sheet.id} className="flex items-center gap-2 px-3 py-2 min-h-12">
                <div className="min-w-0 flex-1">
                  {isRenaming ? (
                    <input
                      type="text"
                      autoFocus
                      value={renameValue}
                      dir={renameValue ? 'auto' : undefined}
                      placeholder={t('Sheet name')}
                      aria-label={t('Sheet name')}
                      onChange={event => setRenameValue(event.target.value)}
                      onKeyDown={event => {
                        if (event.key === 'Enter') commitRename();
                        if (event.key === 'Escape') setRenamingId(null);
                      }}
                      className={INPUT_CLASS}
                    />
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'truncate text-sm font-medium',
                            !sheet.name && 'text-gray-500 dark:text-gray-400 italic'
                          )}
                        >
                          <bdi>{displayName(sheet)}</bdi>
                        </span>
                        {isCurrent && (
                          <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900/60 dark:text-blue-200">
                            {t('Open now')}
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs text-gray-500 dark:text-gray-400">
                        {formatOpened(sheet)} ·{' '}
                        <span dir="ltr" className="font-mono">
                          {sheet.id.slice(0, 10)}…
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {isRenaming ? (
                  <>
                    <button
                      type="button"
                      onClick={commitRename}
                      aria-label={t('Save')}
                      title={t('Save')}
                      className={cn(NEUTRAL_ICON_BUTTON_CLASS, 'p-2.5')}
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingId(null)}
                      aria-label={t('Cancel')}
                      title={t('Cancel')}
                      className={cn(NEUTRAL_ICON_BUTTON_CLASS, 'p-2.5')}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    {!isCurrent && (
                      <button
                        type="button"
                        onClick={() => onOpenSheet(sheet.id)}
                        aria-label={t('Open')}
                        title={t('Open')}
                        className={cn(NEUTRAL_ICON_BUTTON_CLASS, 'p-2.5')}
                      >
                        <ExternalLink className="w-4 h-4 rtl:-scale-x-100" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startRename(sheet)}
                      aria-label={t('Rename')}
                      title={t('Rename')}
                      className={cn(NEUTRAL_ICON_BUTTON_CLASS, 'p-2.5')}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {/* The open sheet comes back into the list at once, so it can't be removed. */}
                    {!isCurrent && (
                      <button
                        type="button"
                        onClick={() => void removeSheet(sheet)}
                        aria-label={t('Remove')}
                        title={t('Remove')}
                        className={cn(NEUTRAL_ICON_BUTTON_CLASS, 'p-2.5')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-gray-500 dark:text-gray-400">{t('No saved sheets yet.')}</p>
      )}

      {currentSheet && otherSheetCount > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {t('Use the choices you made for another sheet in the open sheet.')}
          </p>
          <Button type="button" variant="outline" onClick={() => setIsCopyOpen(true)}>
            <Copy />
            {t('Copy settings from another sheet…')}
          </Button>
        </div>
      )}

      <form
        className="space-y-2"
        onSubmit={event => {
          event.preventDefault();
          addSheet();
        }}
      >
        <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 pb-1 border-b border-gray-200 dark:border-gray-700">
          {t('Add sheet')}
        </h3>
        <input
          type="text"
          value={newLink}
          dir={newLink ? 'ltr' : undefined}
          placeholder={t('Google Sheets ID or URL')}
          aria-label={t('Google Sheets ID or URL')}
          autoComplete="off"
          onChange={event => setNewLink(event.target.value)}
          className={INPUT_CLASS}
        />
        <input
          type="text"
          value={newName}
          dir={newName ? 'auto' : undefined}
          placeholder={t('Sheet name (optional)')}
          aria-label={t('Sheet name (optional)')}
          autoComplete="off"
          onChange={event => setNewName(event.target.value)}
          className={INPUT_CLASS}
        />
        <Button type="submit" variant="outline" disabled={!newLink.trim()}>
          <Plus />
          {t('Add sheet')}
        </Button>
      </form>

      {currentSheet && (
        <CopySheetSettingsDialog
          open={isCopyOpen}
          onClose={() => setIsCopyOpen(false)}
          targetSheet={currentSheet}
        />
      )}
    </div>
  );
}
