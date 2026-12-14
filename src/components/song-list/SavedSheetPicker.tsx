import { useTranslation } from 'react-i18next';
import { Check, FileSpreadsheet } from 'lucide-react';
import { useSavedSheets, useSheetDisplayName } from '@/hooks/useSavedSheets';
import { cn } from '@/lib/utils';

interface SavedSheetPickerProps {
  /** The open sheet, or null. */
  currentId: string | null;
  onSelect: (tableId: string) => void;
  disabled?: boolean;
  /** Extra classes for each row (the menu passes its own row style). */
  itemClassName?: string;
}

/** The saved sheets as a list of rows: one tap opens a sheet. Renders nothing when no sheet is saved. */
export function SavedSheetPicker({
  currentId,
  onSelect,
  disabled = false,
  itemClassName,
}: SavedSheetPickerProps) {
  const { t } = useTranslation();
  const sheets = useSavedSheets();
  const displayName = useSheetDisplayName();
  if (sheets.length === 0) return null;

  return (
    <ul aria-label={t('Saved sheets')} className="flex flex-col gap-0.5">
      {sheets.map(sheet => {
        const isCurrent = sheet.id === currentId;
        return (
          <li key={sheet.id}>
            <button
              type="button"
              disabled={disabled}
              aria-current={isCurrent ? 'true' : undefined}
              onClick={() => !isCurrent && onSelect(sheet.id)}
              className={cn(
                'flex items-center gap-3 w-full rounded-lg px-3 py-2 text-start text-sm font-medium transition-colors disabled:opacity-50',
                isCurrent
                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200'
                  : 'hover:bg-gray-100 dark:hover:bg-gray-800',
                itemClassName
              )}
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span className={cn('flex-1 truncate', !sheet.name && 'italic')}>
                <bdi>{displayName(sheet)}</bdi>
              </span>
              {isCurrent && <Check className="w-4 h-4 shrink-0" aria-hidden />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
