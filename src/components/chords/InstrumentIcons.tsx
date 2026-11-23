import type { ReactNode } from 'react';

interface IconProps {
  className?: string;
}

// lucide has no ukulele/mandolin/banjo/bass, so these follow its look (24×24,
// round 2px-ish strokes, currentColor) and are tilted 45° like its Guitar icon
// — so the whole set reads as one family, told apart by the body shape.
function InstrumentIcon({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <g transform="rotate(45 12 12) translate(12 12) scale(0.9) translate(-12 -12)">{children}</g>
    </svg>
  );
}

/** Small waisted body, short neck. */
export function UkuleleIcon({ className }: IconProps) {
  return (
    <InstrumentIcon className={className}>
      <path d="M12 21.5c-2.6 0-4.4-1.4-4.4-3.4 0-1.3.8-2.1 1.7-2.7-.6-.5-1.1-1.2-1.1-2.1C8.2 11.5 9.8 10.5 12 10.5s3.8 1 3.8 2.8c0 .9-.5 1.6-1.1 2.1.9.6 1.7 1.4 1.7 2.7 0 2-1.8 3.4-4.4 3.4z" />
      <path d="M12 10.5V4.5M10.5 4.5V2h3v2.5" />
      <circle cx="12" cy="17.6" r="0.9" />
    </InstrumentIcon>
  );
}

/** Pear-shaped body with an oval sound hole. */
export function MandolinIcon({ className }: IconProps) {
  return (
    <InstrumentIcon className={className}>
      <path d="M12 21.5c-3.2 0-5.2-1.9-5.2-4.6 0-2.4 2-4.4 5.2-6.4 3.2 2 5.2 4 5.2 6.4 0 2.7-2 4.6-5.2 4.6z" />
      <path d="M12 10.5V4M10.2 4V1.8h3.6V4" />
      <ellipse cx="12" cy="17" rx="1" ry="1.8" />
    </InstrumentIcon>
  );
}

/** Round drum-head body and the short 5th-string peg on the neck. */
export function BanjoIcon({ className }: IconProps) {
  return (
    <InstrumentIcon className={className}>
      <circle cx="12" cy="16.5" r="5.6" />
      <circle cx="12" cy="16.5" r="2.8" />
      <path d="M12 10.9V4M10.5 4V1.8h3V4" />
      <circle cx="9.6" cy="8" r="0.8" />
    </InstrumentIcon>
  );
}

/** Long neck, slim body with pickups. */
export function BassIcon({ className }: IconProps) {
  return (
    <InstrumentIcon className={className}>
      <path d="M12 22c-3 0-5-1.5-5-3.6 0-1.3.8-2.1 1.7-2.6-.6-.5-1-1.2-1-2 0-1.7 1.6-2.7 4.3-2.7s4.3 1 4.3 2.7c0 .8-.4 1.5-1 2 .9.5 1.7 1.3 1.7 2.6 0 2.1-2 3.6-5 3.6z" />
      <path d="M12 13.4V3M10.6 3V1.2h2.8V3" />
      <path d="M10.4 17.2h3.2M10.4 19.4h3.2" />
    </InstrumentIcon>
  );
}
