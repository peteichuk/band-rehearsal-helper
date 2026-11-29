import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import {
  getConfirmSnapshot,
  settleConfirm,
  subscribeConfirm,
  type ConfirmRequest,
} from '@/lib/confirm';

/** Renders confirmAction() requests (lib/confirm.ts). Mounted once, in App.tsx. */
export function ConfirmDialogHost() {
  const { t } = useTranslation();
  const request = useSyncExternalStore(subscribeConfirm, getConfirmSnapshot);
  // Keeps the last request's text on screen through the close animation,
  // instead of the dialog emptying out while it fades.
  const [shown, setShown] = useState<ConfirmRequest | null>(request);
  useEffect(() => {
    if (request) setShown(request);
  }, [request]);

  return (
    <Dialog open={request !== null} onOpenChange={open => !open && settleConfirm(false)}>
      <DialogContent showCloseButton={false} aria-describedby={undefined}>
        <DialogTitle className="text-base font-normal leading-relaxed pr-2">
          {shown?.message}
        </DialogTitle>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => settleConfirm(false)}>
            {t('Cancel')}
          </Button>
          <Button
            variant={shown?.destructive === false ? 'default' : 'destructive'}
            onClick={() => settleConfirm(true)}
            autoFocus={shown?.destructive === false}
          >
            {shown?.confirmLabel ?? 'OK'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
