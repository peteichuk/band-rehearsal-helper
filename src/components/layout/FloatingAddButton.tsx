import { Plus } from 'lucide-react';

/**
 * The round "+" of a list page (add a song, create a setlist). On a phone and
 * a tablet it floats at the bottom, above the bottom bar, so the thumb reaches
 * it. From 1280 px the page keeps its own "Add" button next to the search.
 */
export function FloatingAddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="print:hidden fixed inset-e-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary/90 md:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] xl:hidden"
    >
      <Plus className="size-6" />
    </button>
  );
}
