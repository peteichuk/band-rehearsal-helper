import { useTranslation } from 'react-i18next';
import { Smartphone } from 'lucide-react';
import { ZoomControls } from '@/components/song-detail/ZoomControls';
import { ColumnSelect } from '@/components/song-detail/ColumnSelect';
import { useGlobalDisplayDefaultsFor } from '@/hooks/useGlobalDisplayDefaults';
import type { Orientation } from '@/lib/songDisplayConfig';

const PREVIEW_LINES = [
  { chord: 'G          D', lyric: 'Sample lyric line one' },
  { chord: 'Em         C', lyric: 'Another line to preview' },
];

const DIVIDER = <div className="self-stretch w-px shrink-0 bg-border" />;

interface OrientationCardProps {
  orientation: Orientation;
  label: string;
}

/** One orientation's font size + column default + live preview — editable regardless of how the device is held right now. */
function OrientationCard({ orientation, label }: OrientationCardProps) {
  const { t } = useTranslation();
  const { fontSize, setFontSize, columnClass, setColumnClass } =
    useGlobalDisplayDefaultsFor(orientation);

  return (
    <div className="space-y-2 rounded border border-border-subtle p-2">
      <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-foreground">
        <Smartphone
          className={orientation === 'landscape' ? 'size-3.5 rotate-90' : 'size-3.5'}
          aria-hidden="true"
        />
        {t(label)}
      </h4>

      <div className="flex items-center gap-3">
        <ZoomControls fontSize={fontSize} onChange={setFontSize} />
        {DIVIDER}
        <ColumnSelect value={columnClass} onChange={setColumnClass} />
      </div>

      <div>
        <p className="text-xs text-foreground mb-1">{t('Preview')}</p>
        <div className="rounded border border-border-subtle p-2 overflow-hidden">
          <div
            className={`song-preview font-sans text-foreground ${columnClass}`}
            style={{ fontSize: `${fontSize}px` }}
          >
            {PREVIEW_LINES.map((line, index) => (
              <div key={index} className="leading-none mb-1">
                <div className="whitespace-pre-wrap text-brand-ink">{line.chord}</div>
                <div className="whitespace-pre-wrap">{t(line.lyric)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Global font size/column defaults, one set per orientation — any song that
 * hasn't been individually adjusted on its own page picks the matching one
 * up automatically. Both are editable here regardless of how the device is
 * currently held, since you'd otherwise have to physically rotate it to set
 * up the other one.
 */
export function SettingsAppearanceSection() {
  const { t } = useTranslation();
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        {t(
          "Defaults for any song you haven't zoomed/changed columns on individually — remembered separately for each orientation."
        )}
      </p>
      <OrientationCard orientation="portrait" label="Portrait" />
      <OrientationCard orientation="landscape" label="Landscape" />
    </div>
  );
}
