import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * The content wrapper of a page: the same padding on all pages. The bottom
 * padding adds the safe area of the screen (the home indicator on iPhone).
 * Add classes for a change on one page only (for example more bottom room in
 * play mode).
 */
export function PageContainer({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cn('p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]', className)} {...props} />
  );
}
