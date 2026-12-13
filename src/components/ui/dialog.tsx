'use client';

import * as React from 'react';
import { cn } from 'cn';
import { Dialog as DialogPrimitive } from 'radix-ui';

import { Button } from '@/components/ui/button';
import { XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

/** Shared across DialogOverlay and any custom (e.g. non-modal/forceMount) dialog that can't use DialogContent directly. */
export const dialogOverlayClassName =
  'fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0';

/**
 * Shared across DialogContent and any custom (e.g. non-modal/forceMount)
 * dialog that can't use DialogContent directly. bg-white dark:bg-gray-900
 * (not the shadcn bg-popover token — that one's a visibly different, lighter
 * gray in dark mode) so every dialog's surface matches the rest of the
 * app's own content background (see e.g. SongContent.tsx), not a separate
 * "elevated popover" shade.
 *
 * Sizing rule — one mobile gutter for every dialog: the 1rem side margin
 * (matching the app's p-4 page gutter) lives in the WIDTH,
 * `w-[calc(100%-2rem)]`, which callers never override; callers only pass a
 * `max-w-*` for how wide it may get on bigger screens (default `max-w-sm`).
 * It used to live in max-w, so every caller's own `max-w-sm`/`max-w-md`
 * silently replaced it — those dialogs ran edge-to-edge (3px) on a phone,
 * while others hand-rolled a 10px gutter. Don't put a gutter calc in a
 * caller's className; a shrink-to-content (`w-auto`) dialog is the one
 * exception and must cap itself with `max-w-[min(<size>,calc(100%-2rem))]`.
 */
export const dialogContentClassName =
  'fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-white dark:bg-gray-900 p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95';

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(dialogOverlayClassName, className)}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  forceMount,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
}) {
  const { t } = useTranslation();
  return (
    // forceMount must also reach Portal: Radix's Dialog.Portal gates every
    // child behind `Presence present={forceMount || open}` on its own, so
    // passing forceMount only to Content still unmounts the whole subtree
    // on close otherwise (needed for dialogs that must stay alive while hidden).
    <DialogPortal forceMount={forceMount}>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        forceMount={forceMount}
        className={cn(dialogContentClassName, className)}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close data-slot="dialog-close" asChild>
            <Button variant="ghost" className="absolute top-2 inset-e-2" size="icon-sm">
              <XIcon />
              <span className="sr-only">{t('Close')}</span>
            </Button>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="dialog-header" className={cn('flex flex-col gap-2', className)} {...props} />
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        '-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end',
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      // pe-10 reserves room for DialogContent's absolutely-positioned close
      // button (top-2 inset-e-2, size="icon-sm") so a long title doesn't run under it.
      className={cn('text-base leading-none font-medium pe-10', className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        'text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
        className
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
