import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUp } from 'lucide-react';

const SHOW_AFTER_PX = 400;
/** The scroll distance in one direction that changes the state. Small jitter (for example the iOS bounce) does not toggle the button. */
const DIRECTION_DELTA_PX = 8;

/**
 * Floating "back to top" button for the library list. It shows when both
 * rules are true: the page is scrolled past `SHOW_AFTER_PX`, and the user
 * scrolls up. When the user scrolls down, the button hides. The page itself
 * scrolls on `window` (see scrollMemory.ts), not an inner container.
 */
export function ScrollToTopButton() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // The last scroll position where the direction was decided.
    let anchorY = window.scrollY;
    let scrollingUp = false;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < anchorY - DIRECTION_DELTA_PX) {
        scrollingUp = true;
        anchorY = y;
      } else if (y > anchorY + DIRECTION_DELTA_PX) {
        scrollingUp = false;
        anchorY = y;
      }
      setVisible(scrollingUp && y > SHOW_AFTER_PX);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      title={t('Scroll to top')}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="print:hidden fixed inset-e-5 bottom-[calc(10rem+env(safe-area-inset-bottom))] md:bottom-[calc(6rem+env(safe-area-inset-bottom))] xl:bottom-8 z-30 p-2.5 flex items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90"
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  );
}
