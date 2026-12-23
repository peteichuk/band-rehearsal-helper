import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getSplashSceneMarkup } from '@/lib/splash';

const LANDING_URL = 'https://peteichuk.github.io/band-rehearsal-helper/landing.html';
const FAQ_URL = 'https://peteichuk.github.io/band-rehearsal-helper/faq.html';
const GITHUB_URL = 'https://github.com/peteichuk/band-rehearsal-helper';

/**
 * Drops the service worker and every cache it filled, then reloads — the
 * fix for a stuck old version on an installed PWA. Only touches the app's
 * own cached files: the wishlist, setlists, notes and the like live in
 * localStorage, which this never reads or clears.
 */
async function forceRefreshApp() {
  if ('serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map(registration => registration.unregister()));
  }
  if ('caches' in window) {
    const names = await caches.keys();
    await Promise.all(names.map(name => caches.delete(name)));
  }
  window.location.reload();
}

export function SettingsAboutSection() {
  const { t } = useTranslation();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const sceneMarkup = getSplashSceneMarkup();

  const handleRefresh = () => {
    setIsRefreshing(true);
    void forceRefreshApp().catch(() => setIsRefreshing(false));
  };

  return (
    <div className="space-y-3">
      {sceneMarkup && (
        // The launch splash's band, looping (its CSS animations are infinite).
        // Static markup from our own index.html — see getSplashSceneMarkup().
        <div
          aria-hidden="true"
          className="w-full max-w-xs [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
          dangerouslySetInnerHTML={{ __html: sceneMarkup }}
        />
      )}
      <p className="text-sm">
        Band Rehearsal Helper <span className="text-muted-foreground">v{__APP_VERSION__}</span>
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <a
          href={LANDING_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-brand-ink hover:underline"
        >
          {t('About')}
          <ExternalLink className="size-3.5" />
        </a>
        <a
          href={FAQ_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-brand-ink hover:underline"
        >
          {t('FAQ')}
          <ExternalLink className="size-3.5" />
        </a>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-brand-ink hover:underline"
        >
          GitHub
          <ExternalLink className="size-3.5" />
        </a>
      </div>
      <div className="space-y-1">
        <Button type="button" variant="outline" disabled={isRefreshing} onClick={handleRefresh}>
          <RefreshCw data-icon="inline-start" className={isRefreshing ? 'animate-spin' : ''} />
          {t('Update the app')}
        </Button>
        <p className="text-xs text-muted-foreground">
          {t(
            'Clears the cached app files and reloads, to get the newest version. Your songs data and local settings are kept.'
          )}
        </p>
      </div>
    </div>
  );
}
