import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  message?: string;
  /** Optional call to action (e.g. a "Try again" button) under the message. */
  children?: ReactNode;
}

export function EmptyState({ title, message, children }: EmptyStateProps) {
  return (
    <div className="text-center py-8">
      <p className="text-gray-600 dark:text-gray-300 font-medium">{title}</p>
      {message && (
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">{message}</p>
      )}
      {children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
