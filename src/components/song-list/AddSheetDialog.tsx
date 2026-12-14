import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Plus } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { extractSheetId } from '@/lib/google/sheetId';
import { SONGS_STALE_TIME, fetchAndCacheSongs, songsQueryKey } from '@/hooks/useSongsQuery';

// text-base (16px): iOS Safari zooms the page on focus for a smaller font.
const INPUT_CLASS =
  'w-full py-[7px] px-3 rounded text-base text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:opacity-60';

interface AddSheetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The open sheet: it is not loaded again, it only gets the new name. */
  currentTableId: string | null;
  /** Called after the sheet loaded. Gets the sheet ID (taken out of a pasted URL) and the name (can be empty). */
  onAdd: (tableId: string, name: string) => void;
}

/**
 * The menu's "Add sheet": a Google Sheets ID or URL, and an optional name.
 * The dialog loads the sheet first. It closes only when the sheet loaded;
 * on an error it stays open and shows the error.
 */
export function AddSheetDialog({ open, onOpenChange, currentTableId, onAdd }: AddSheetDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [link, setLink] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Each submit gets a number, so a late answer after "Cancel" or a new
  // submit does nothing.
  const requestRef = useRef(0);

  const close = (next: boolean) => {
    if (!next) {
      requestRef.current += 1;
      setLink('');
      setName('');
      setIsLoading(false);
      setError(null);
    }
    onOpenChange(next);
  };

  const submit = async () => {
    const id = extractSheetId(link);
    if (!id || isLoading) return;
    if (id === currentTableId) {
      onAdd(id, name.trim());
      close(false);
      return;
    }
    const request = ++requestRef.current;
    setIsLoading(true);
    setError(null);
    try {
      // Same query as the song list, so the sheet opens at once after this.
      await queryClient.fetchQuery({
        queryKey: songsQueryKey(id),
        queryFn: () => fetchAndCacheSongs(id),
        staleTime: SONGS_STALE_TIME,
      });
      if (request !== requestRef.current) return;
      onAdd(id, name.trim());
      close(false);
    } catch (err) {
      if (request !== requestRef.current) return;
      setIsLoading(false);
      setError(String((err as Error)?.message ?? err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[80vh] flex flex-col overflow-hidden max-w-md">
        <DialogTitle>{t('Add sheet')}</DialogTitle>
        <form
          id="add-sheet-form"
          className="min-h-0 overflow-y-auto -m-1 p-1 space-y-3"
          onSubmit={event => {
            event.preventDefault();
            void submit();
          }}
        >
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t('Please enter a Google Sheets ID or URL to load songs.')}
          </p>
          <input
            type="text"
            autoFocus
            value={link}
            dir={link ? 'ltr' : undefined}
            placeholder={t('Google Sheets ID or URL')}
            aria-label={t('Google Sheets ID or URL')}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'add-sheet-error' : undefined}
            autoComplete="off"
            disabled={isLoading}
            onChange={event => {
              setLink(event.target.value);
              setError(null);
            }}
            className={INPUT_CLASS}
          />
          <input
            type="text"
            value={name}
            dir={name ? 'auto' : undefined}
            placeholder={t('Sheet name (optional)')}
            aria-label={t('Sheet name (optional)')}
            autoComplete="off"
            disabled={isLoading}
            onChange={event => setName(event.target.value)}
            className={INPUT_CLASS}
          />
          {error && (
            <div
              id="add-sheet-error"
              role="alert"
              className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="min-w-0 space-y-1">
                <p className="font-medium">{t("Couldn't load the songs")}</p>
                <p>
                  {t(
                    'Check that the link is right and the sheet is shared as "Anyone with the link can view".'
                  )}
                </p>
                <p className="text-xs opacity-80 break-words">
                  {t('Error: {{message}}', { message: error })}
                </p>
              </div>
            </div>
          )}
        </form>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => close(false)}>
            {t('Cancel')}
          </Button>
          <Button type="submit" form="add-sheet-form" disabled={!link.trim() || isLoading}>
            {isLoading ? (
              <span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
            ) : (
              <Plus />
            )}
            {isLoading ? t('Loading…') : t('Add sheet')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
