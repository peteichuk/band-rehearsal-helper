import { useTranslation } from 'react-i18next';

/** A thin bar under the header while a page loads. It never covers the page. */
export function ProgressBar({ visible }: { visible: boolean }) {
  const { t } = useTranslation();
  if (!visible) return null;

  return (
    <div
      role="progressbar"
      aria-label={t('Loading…')}
      // top-14: the bottom edge of the header.
      className="print:hidden pointer-events-none fixed inset-x-0 top-14 z-40 h-0.5 overflow-hidden bg-primary/20"
    >
      <div className="h-full w-1/3 rounded-full bg-primary motion-safe:animate-[progress-slide_1.2s_ease-in-out_infinite] motion-reduce:w-full" />
    </div>
  );
}
