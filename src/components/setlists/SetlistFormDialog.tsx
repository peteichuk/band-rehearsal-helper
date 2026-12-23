import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { INPUT_CLASS } from '@/components/shared/formStyles';

interface SetlistFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialName?: string;
  onSubmit: (name: string) => void;
}

/** Create or rename a setlist — single name field. */
export function SetlistFormDialog({
  open,
  onOpenChange,
  initialName,
  onSubmit,
}: SetlistFormDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName ?? '');

  useEffect(() => {
    if (open) setName(initialName ?? '');
  }, [open, initialName]);

  const commit = () => {
    const clean = name.replace(/[\r\n]+/g, ' ').trim();
    if (!clean) return;
    onSubmit(clean);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogTitle>{initialName ? t('Rename setlist') : t('New setlist')}</DialogTitle>

        <input
          type="text"
          dir={name ? 'auto' : undefined}
          autoFocus
          value={name}
          onChange={e => setName(e.target.value.replace(/[\r\n]+/g, ' '))}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            }
          }}
          placeholder={t('Setlist name…')}
          className={INPUT_CLASS}
        />

        <div className="flex justify-end mt-2">
          <Button type="button" onClick={commit} disabled={!name.trim()}>
            {initialName ? t('Save') : t('Create')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
