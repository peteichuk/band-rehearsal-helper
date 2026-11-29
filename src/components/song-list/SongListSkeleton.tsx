/**
 * Placeholder rows shown while the sheet loads for the first time — keeps
 * the page's shape (so nothing jumps when the songs arrive) and reads as
 * "almost there", unlike a blank page or a blocking spinner overlay.
 */
export function SongListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="space-y-1">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-2 px-2 py-2.5">
          <div className="size-5 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
          <div
            className="h-4 rounded bg-gray-200 dark:bg-gray-700 animate-pulse"
            // Varied widths so it reads as a list of titles, not a grid.
            style={{ width: `${40 + ((index * 37) % 45)}%` }}
          />
          <div className="ml-auto h-3 w-8 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
        </div>
      ))}
    </div>
  );
}
