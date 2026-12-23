import { Loader2 } from 'lucide-react';
import { cn } from 'cn';
import { useTranslation } from 'react-i18next';

const spinnerSizes = {
  button: 'size-4',
  page: 'size-8',
} as const;

/** A spinning ring. Still under reduced motion; `aria-label` names the state. */
function Spinner({
  size = 'button',
  className,
  label,
}: {
  size?: keyof typeof spinnerSizes;
  className?: string;
  label?: string;
}) {
  const { t } = useTranslation();
  return (
    <Loader2
      role="status"
      aria-label={label ?? t('Loading…')}
      data-slot="spinner"
      className={cn('animate-spin motion-reduce:animate-none', spinnerSizes[size], className)}
    />
  );
}

export { Spinner };
