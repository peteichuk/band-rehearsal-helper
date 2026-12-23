import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import PrintIcon from '@/assets/icons/print.svg?react';
import { ChordDiagramIcon, ChordStripIcon } from '@/components/chords/ChordIcons';
import { CapoSelect } from '@/components/song-detail/CapoSelect';
import {
  ChordInstrumentSelect,
  DEFAULT_SCALE,
  MIN_SCALE,
  SCALE_STEP,
  ToggleButton,
} from '@/components/song-detail/ChordDiagramControls';
import { ColumnSelect } from '@/components/song-detail/ColumnSelect';
import { LineToggleButtons } from '@/components/song-detail/LineToggleButtons';
import {
  TransposeView,
  type useTransposeSelection,
} from '@/components/song-detail/TransposeControls';
import { ZoomControls } from '@/components/song-detail/ZoomControls';
import { NEUTRAL_ICON_BUTTON_CLASS } from '@/components/shared/iconButtonStyles';
import type { ChordDiagramSetting } from '@/lib/chords/chordDiagrams';
import { cn } from '@/lib/utils';

export interface SongSettingsProps {
  transpose: ReturnType<typeof useTransposeSelection>;
  capo: number;
  onCapoChange: (capo: number) => void;
  fontSize: number;
  onFontSizeChange: (next: number) => void;
  resetFontSize: number;
  columnClass: string;
  onColumnClassChange: (value: string) => void;
  hideTextLine: boolean;
  hideChordLine: boolean;
  onToggleTextLine: () => void;
  onToggleChordLine: () => void;
  chordInstrument: ChordDiagramSetting;
  onChordInstrumentChange: (value: ChordDiagramSetting) => void;
  showChordStrip: boolean;
  onToggleChordStrip: () => void;
  showChordInline: boolean;
  onToggleChordInline: () => void;
  chordDiagramScale: number;
  onChordDiagramScaleChange: (next: number) => void;
  /** Set only for the side panel: it adds the button that folds the panel away. */
  onCollapse?: () => void;
  /** Set only for the sheet: it adds, on a wide screen, the button that puts the panel back at the side. */
  onDock?: () => void;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 border-b border-border-subtle last:border-b-0">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border border-border-subtle bg-muted/40 px-3 pb-1">
      <h3 className="pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

/**
 * Key, text and chord settings of the song page, as rows of a label and a
 * control. The sections sit side by side when there is room and stack when
 * there is not, so the side panel and the sheet share one layout.
 */
export function SongSettings(props: SongSettingsProps) {
  const { t } = useTranslation();
  const chordsOn = props.chordInstrument !== 'off';
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold" aria-hidden={props.onDock ? true : undefined}>
          {t('Settings')}
        </h2>
        <div className="flex items-center gap-2">
          {props.onDock && (
            <button
              type="button"
              title={t('Show the settings at the side')}
              aria-label={t('Show the settings at the side')}
              onClick={props.onDock}
              className={cn(NEUTRAL_ICON_BUTTON_CLASS, 'hidden p-2.5 xl:flex')}
            >
              <PanelRightOpen className="size-5 rtl:-scale-x-100" />
            </button>
          )}
          {props.onCollapse && (
            <button
              type="button"
              title={t('Fold the settings away')}
              aria-label={t('Fold the settings away')}
              onClick={props.onCollapse}
              className={cn(NEUTRAL_ICON_BUTTON_CLASS, 'p-2.5')}
            >
              <PanelRightClose className="size-5 rtl:-scale-x-100" />
            </button>
          )}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))] gap-3">
        <Section title={t('Key')}>
          <Row label={t('Key')}>
            <TransposeView {...props.transpose} />
          </Row>
          <Row label={t('Capo')}>
            <CapoSelect value={props.capo} onChange={props.onCapoChange} />
          </Row>
        </Section>
        <Section title={t('Text')}>
          <Row label={t('Text size')}>
            <ZoomControls
              fontSize={props.fontSize}
              onChange={props.onFontSizeChange}
              resetValue={props.resetFontSize}
            />
          </Row>
          <Row label={t('Columns')}>
            <ColumnSelect value={props.columnClass} onChange={props.onColumnClassChange} />
          </Row>
          <Row label={t('Lines')}>
            <LineToggleButtons
              hideTextLine={props.hideTextLine}
              hideChordLine={props.hideChordLine}
              onToggleTextLine={props.onToggleTextLine}
              onToggleChordLine={props.onToggleChordLine}
            />
          </Row>
        </Section>
        <Section title={t('Chord diagrams')}>
          <Row label={t('Instrument')}>
            <ChordInstrumentSelect
              value={props.chordInstrument}
              onChange={props.onChordInstrumentChange}
            />
          </Row>
          {chordsOn && (
            <>
              <Row label={t('Diagram next to each chord')}>
                <ToggleButton
                  active={props.showChordInline}
                  title={t('Always show a diagram next to each chord')}
                  onClick={props.onToggleChordInline}
                >
                  <ChordDiagramIcon className="size-5" />
                </ToggleButton>
              </Row>
              <Row label={t('All chords below the song')}>
                <ToggleButton
                  active={props.showChordStrip}
                  title={t('Show all chords below the song')}
                  onClick={props.onToggleChordStrip}
                >
                  <ChordStripIcon className="size-5" />
                </ToggleButton>
              </Row>
              <Row label={t('Diagram size')}>
                <ZoomControls
                  fontSize={props.chordDiagramScale}
                  onChange={props.onChordDiagramScaleChange}
                  resetValue={DEFAULT_SCALE}
                  step={SCALE_STEP}
                  min={MIN_SCALE}
                  label={`${props.chordDiagramScale}%`}
                  resetTitle={t('Reset diagram size')}
                />
              </Row>
            </>
          )}
        </Section>
      </div>
      <button
        type="button"
        onClick={() => window.print()}
        className={cn(
          NEUTRAL_ICON_BUTTON_CLASS,
          'flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium'
        )}
      >
        <PrintIcon className="size-5" />
        {t('Print')}
      </button>
    </div>
  );
}
