import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  message?: string;
  /** Optional icon above the title. It is decoration, so it is hidden from screen readers. */
  icon?: LucideIcon;
  /** Optional call to action (e.g. a "Try again" button) under the message. */
  children?: ReactNode;
}

export function EmptyState({ title, message, icon: Icon, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center text-center py-10 px-4 animate-in fade-in duration-200">
      {Icon && (
        <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Icon className="size-7" aria-hidden="true" />
        </div>
      )}
      <p className="text-foreground font-medium">{title}</p>
      {message && <p className="text-sm text-muted-foreground mt-1 max-w-md">{message}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
