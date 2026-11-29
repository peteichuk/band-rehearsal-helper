import { useEffect, useState } from 'react';

/**
 * Live `matchMedia` result for any query — same pattern as useOrientation /
 * useDarkMode, generalized. For layout that must change *behavior*, not just
 * styling (e.g. SettingsPage: a two-pane view vs. a list → detail flow with
 * its own back step) — pure styling should stay in Tailwind breakpoints.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const media = window.matchMedia(query);
    setMatches(media.matches);
    const onChange = (event: MediaQueryListEvent) => setMatches(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}
