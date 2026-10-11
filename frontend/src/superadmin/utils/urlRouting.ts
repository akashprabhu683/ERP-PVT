import { Platform } from 'react-native';

type RouteListener = (route: string) => void;
const listeners: RouteListener[] = [];

export const SUPER_ADMIN_PATHS = ['/superadmin', '/admin', '/super-admin', '#superadmin', '#admin'];

export const isSuperAdminUrl = (): boolean => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return false;
  }

  const pathname = (window.location.pathname || '').toLowerCase();
  const hash = (window.location.hash || '').toLowerCase();
  const search = (window.location.search || '').toLowerCase();

  const matchesPath = pathname.includes('/superadmin') || pathname.includes('/admin') || pathname.includes('/super-admin');
  const matchesHash = hash.includes('superadmin') || hash.includes('admin');
  const matchesSearch = search.includes('role=superadmin') || search.includes('route=superadmin') || search.includes('admin=true');

  return matchesPath || matchesHash || matchesSearch;
};

export const navigateToSuperAdminUrl = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.location.pathname !== '/superadmin') {
      window.history.pushState({}, '', '/superadmin');
    }
  }
  notifyListeners('/superadmin');
};

export const navigateToMainUrl = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
  }
  notifyListeners('/');
};

const notifyListeners = (route: string) => {
  listeners.forEach((fn) => {
    try {
      fn(route);
    } catch (e) {
      console.warn('Error in route listener', e);
    }
  });
};

export const subscribeToUrlChanges = (callback: RouteListener): (() => void) => {
  listeners.push(callback);

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const handlePopState = () => {
      callback(window.location.pathname);
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);

    return () => {
      const idx = listeners.indexOf(callback);
      if (idx >= 0) listeners.splice(idx, 1);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }

  return () => {
    const idx = listeners.indexOf(callback);
    if (idx >= 0) listeners.splice(idx, 1);
  };
};
