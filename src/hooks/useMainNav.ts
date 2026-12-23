// The main items of the navigation (sidebar, bottom bar). No JSX.
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Heart, ListMusic, Music, type LucideIcon } from 'lucide-react';
import { setCatalogViewMode, useAppPreferences } from '@/lib/appPreferences';
import type { CatalogViewMode } from '@/types/pageActions';

export interface NavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  onSelect: () => void;
}

export function useMainNav(): NavItem[] {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { catalogViewMode } = useAppPreferences();
  const path = location.pathname;

  const openList = (mode: CatalogViewMode) => {
    setCatalogViewMode(mode);
    if (path === '/') return;
    // All params stay (above all `tableId`), but not the key of the last song.
    const search = new URLSearchParams(location.search);
    search.delete('tonality');
    navigate(`/?${search.toString()}`);
  };

  return [
    {
      key: 'songs',
      label: t('Songs'),
      icon: Music,
      active: (path === '/' && catalogViewMode === 'library') || path.startsWith('/song/'),
      onSelect: () => openList('library'),
    },
    {
      key: 'setlists',
      label: t('Setlists'),
      icon: ListMusic,
      active: (path === '/' && catalogViewMode === 'setlists') || path.startsWith('/setlists/'),
      onSelect: () => openList('setlists'),
    },
    {
      key: 'wishlist',
      label: t('Wishlist'),
      icon: Heart,
      active: path === '/wishlist',
      onSelect: () => {
        const search = new URLSearchParams(location.search);
        search.delete('tonality');
        navigate(`/wishlist?${search.toString()}`);
      },
    },
  ];
}
