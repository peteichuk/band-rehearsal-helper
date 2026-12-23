import { useEffect, type ComponentType, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useOutletContext, useParams } from 'react-router-dom';
import {
  ArchiveRestore,
  ChevronRight,
  Database,
  FileSpreadsheet,
  Guitar,
  Info,
  Languages,
  Palette,
  SunMoon,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { ThemeSelect } from '@/components/layout/ThemeSelect';
import { MetronomeIcon } from '@/components/metronome/MetronomeIcon';
import { AudioOutputButton } from '@/components/shared/AudioOutputButton';
import { AudioOutputStatus } from '@/components/shared/AudioOutputStatus';
import { SettingsAboutSection } from '@/components/settings/SettingsAboutSection';
import { SettingsAppearanceSection } from '@/components/settings/SettingsAppearanceSection';
import { SettingsBackupSection } from '@/components/settings/SettingsBackupSection';
import { SettingsChordDiagramsSection } from '@/components/settings/SettingsChordDiagramsSection';
import { SettingsLanguageSection } from '@/components/settings/SettingsLanguageSection';
import { SettingsMetronomeSection } from '@/components/settings/SettingsMetronomeSection';
import { SettingsMyDataSection } from '@/components/settings/SettingsMyDataSection';
import { SettingsSongDisplaySection } from '@/components/settings/SettingsSongDisplaySection';
import { SettingsSheetsSection } from '@/components/settings/SettingsSheetsSection';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';
import type { RootOutletContext } from '@/App';
import type { Song } from '@/types/song';

type SectionId = 'appearance' | 'chords' | 'metronome' | 'sheets' | 'data' | 'backup' | 'about';

function MetronomeGlyph({ className }: { className?: string }) {
  return <MetronomeIcon playing={false} className={className} />;
}

/** Order = the order in the category list / side nav. Title/hint are i18n keys. */
const SECTIONS: {
  id: SectionId;
  icon: ComponentType<{ className?: string }>;
  title: string;
  hint: string;
}[] = [
  { id: 'appearance', icon: Palette, title: 'Appearance', hint: 'Theme, language, song layout' },
  {
    id: 'chords',
    icon: Guitar,
    title: 'Chord diagrams',
    hint: 'Instrument and where diagrams show',
  },
  {
    id: 'metronome',
    icon: MetronomeGlyph,
    title: 'Metronome',
    hint: 'Click sound, tempo, visual beat, audio output',
  },
  {
    id: 'sheets',
    icon: FileSpreadsheet,
    title: 'Google Sheets',
    hint: 'Saved sheets, names, copy settings between sheets',
  },
  {
    id: 'data',
    icon: Database,
    title: 'My data',
    hint: 'Wishlist, labels, notes and other per-song choices',
  },
  { id: 'backup', icon: ArchiveRestore, title: 'Backup', hint: 'Export or import your local data' },
  { id: 'about', icon: Info, title: 'About', hint: 'Version, updates, FAQ' },
];

/**
 * Where the header's back arrow returns to — the page Settings was opened
 * from (Header puts it in the location state), including that page's own
 * state, so e.g. a song opened from a setlist keeps its setlist prev/next.
 */
export interface SettingsReturnTo {
  to: string;
  state: unknown;
}

function SubHeading({ children }: { children: ReactNode }) {
  return (
    <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground pb-1 border-b border-border-subtle">
      {children}
    </h3>
  );
}

/** A "label … control" row, for Theme and Language. */
function PreferenceRow({
  icon: Icon,
  label,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-3 py-1.5 min-h-12">
      <Icon className="w-4 h-4 shrink-0 text-muted-foreground" />
      <span className="flex-1 text-sm font-medium">{label}</span>
      {children}
    </div>
  );
}

function SectionContent({
  id,
  allSongs,
  tableId,
  setTableId,
}: {
  id: SectionId;
  allSongs: Song[];
  tableId: string | null;
  setTableId: (tableId: string) => void;
}) {
  const { t } = useTranslation();
  switch (id) {
    case 'appearance':
      return (
        <div className="space-y-6">
          <div className="rounded-lg border border-border-subtle divide-y divide-border-subtle">
            <PreferenceRow icon={SunMoon} label={t('Theme')}>
              <ThemeSelect />
            </PreferenceRow>
            <PreferenceRow icon={Languages} label={t('Language')}>
              <SettingsLanguageSection />
            </PreferenceRow>
          </div>
          <div className="space-y-3">
            <SubHeading>{t('Song display')}</SubHeading>
            <SettingsSongDisplaySection />
            <SettingsAppearanceSection />
          </div>
        </div>
      );
    case 'chords':
      return <SettingsChordDiagramsSection />;
    case 'metronome':
      return (
        <div className="space-y-6">
          <SettingsMetronomeSection />
          <div className="space-y-3">
            <SubHeading>{t('Audio Output')}</SubHeading>
            <p className="text-xs text-muted-foreground">
              {t(
                'Send audio (currently just the metronome) to a specific output device instead of your system default.'
              )}
            </p>
            <div className="flex items-center justify-between gap-2">
              <AudioOutputStatus />
              <AudioOutputButton />
            </div>
          </div>
        </div>
      );
    case 'sheets':
      return <SettingsSheetsSection tableId={tableId} onOpenSheet={setTableId} />;
    case 'data':
      return <SettingsMyDataSection allSongs={allSongs} />;
    case 'backup':
      return <SettingsBackupSection tableId={tableId} />;
    case 'about':
      return <SettingsAboutSection />;
  }
}

/**
 * Settings as a page (`#/settings`, `#/settings/:section`), not a modal:
 *
 * - Phone: `/settings` is a list of categories; each opens full-screen and
 *   the header's back arrow steps back to the list (same flow as the OS's
 *   own settings) — a side nav would eat half of a 390px screen.
 * - md and up: two panes — category nav on the left, the section on the
 *   right; bare `/settings` shows the first section. Switching sections
 *   replaces history there, so back leaves Settings in one step.
 *
 * Sections are real routes, so a category can be linked to directly.
 */
export function SettingsPage() {
  const { t } = useTranslation();
  const { setPageActions, allSongs, tableId, setTableId } = useOutletContext<RootOutletContext>();
  const { section } = useParams<{ section?: string }>();
  const location = useLocation();
  const isWide = useMediaQuery('(min-width: 768px)');

  const requested = SECTIONS.find(candidate => candidate.id === section);
  const active = requested ?? (isWide ? SECTIONS[0] : null);
  const returnTo = (location.state as { returnTo?: SettingsReturnTo } | null)?.returnTo;
  // Carried along on every in-Settings link, so the way out survives any
  // amount of moving between sections.
  const linkState = returnTo ? { returnTo } : null;

  useEffect(() => {
    const showingSectionOnPhone = !isWide && requested !== undefined;
    setPageActions({
      showBack: true,
      backTo: showingSectionOnPhone ? `/settings${location.search}` : (returnTo?.to ?? null),
      backState: showingSectionOnPhone ? linkState : returnTo?.state,
      showPrint: false,
      shareTitle: null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setPageActions, isWide, requested?.id, location.search, returnTo?.to]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [section]);

  const sectionHref = (id: SectionId) => `/settings/${id}${location.search}`;

  // Phone, no section picked: the category list.
  if (!active) {
    return (
      <PageContainer>
        <h1 className="text-2xl font-bold mb-4">{t('Settings')}</h1>
        <ul className="rounded-xl border border-border-subtle divide-y divide-border-subtle overflow-hidden">
          {SECTIONS.map(({ id, icon: Icon, title, hint }) => (
            <li key={id}>
              <Link
                to={sectionHref(id)}
                state={linkState}
                className="flex items-center gap-3 px-3 py-3 hover:bg-muted transition-colors"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-brand-ink">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{t(title)}</span>
                  <span className="block text-xs text-muted-foreground truncate">{t(hint)}</span>
                </span>
                <ChevronRight className="w-5 h-5 shrink-0 text-muted-foreground rtl:-scale-x-100" />
              </Link>
            </li>
          ))}
        </ul>
      </PageContainer>
    );
  }

  const content = (
    <section aria-labelledby="settings-section-title" className="min-w-0">
      <h2 id="settings-section-title" className="text-xl font-bold mb-1">
        {t(active.title)}
      </h2>
      <p className="text-sm text-muted-foreground mb-5">{t(active.hint)}</p>
      <SectionContent
        id={active.id}
        allSongs={allSongs}
        tableId={tableId}
        setTableId={setTableId}
      />
    </section>
  );

  // Phone, one section open full-screen.
  if (!isWide) {
    return <PageContainer>{content}</PageContainer>;
  }

  return (
    <PageContainer className="grid grid-cols-[15rem_minmax(0,1fr)] gap-8">
      <nav aria-label={t('Settings')} className="sticky top-20 self-start">
        <h1 className="text-2xl font-bold mb-4 px-3">{t('Settings')}</h1>
        <ul className="space-y-0.5">
          {SECTIONS.map(({ id, icon: Icon, title }) => {
            const isActive = id === active.id;
            return (
              <li key={id}>
                <Link
                  to={sectionHref(id)}
                  state={linkState}
                  replace
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive ? 'bg-primary/10 text-foreground' : 'text-foreground hover:bg-muted'
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {t(title)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {content}
    </PageContainer>
  );
}
