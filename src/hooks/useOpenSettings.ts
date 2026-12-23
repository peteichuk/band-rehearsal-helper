import { useLocation, useNavigate } from 'react-router-dom';

/** Settings remembers where it was opened from, so its back arrow returns there. */
export function useOpenSettings() {
  const navigate = useNavigate();
  const location = useLocation();
  return (section?: 'sheets') => {
    if (location.pathname.startsWith('/settings') && !section) return;
    navigate(`/settings${section ? `/${section}` : ''}${location.search}`, {
      state: location.pathname.startsWith('/settings')
        ? location.state
        : { returnTo: { to: location.pathname + location.search, state: location.state } },
    });
  };
}
