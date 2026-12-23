import { useEffect, useMemo, useState } from 'react';

/**
 * The width of a string in the font of the app. Only the ratio of two widths
 * matters, so one font size is sufficient. The value changes when the font
 * loads, so the caller measures again.
 */
export function useTextMeasure(): (text: string) => number {
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let active = true;
    void document.fonts?.ready.then(() => active && setFontsReady(true));
    return () => {
      active = false;
    };
  }, []);

  return useMemo(() => {
    const context = document.createElement('canvas').getContext('2d');
    if (context) context.font = `16px ${getComputedStyle(document.body).fontFamily}`;
    return (text: string) => context?.measureText(text).width ?? text.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fontsReady]);
}
