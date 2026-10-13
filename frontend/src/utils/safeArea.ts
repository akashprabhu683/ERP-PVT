import { Platform } from 'react-native';

/**
 * Calculates a safe bottom inset across Android, iOS, mobile browsers, and desktop.
 * On mobile web (Chrome on Android, Safari on iOS), safe-area-inset-bottom is often 0
 * while the system virtual navigation bar (3-button nav ||| O <) or browser toolbars
 * overlay the bottom 30-48px of the viewport.
 */
export const getMobileBottomInset = (insetsBottom: number = 0): number => {
  // If native or browser reported a real safe area inset > 0 (e.g. iPhone home bar = 34)
  if (insetsBottom > 0) {
    return Math.max(insetsBottom, 12);
  }

  // Web environment detection
  if (Platform.OS === 'web') {
    const isMobileWidth = typeof window !== 'undefined' && window.innerWidth < 768;
    const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);
    const isIOS = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);

    if (isAndroid) {
      // 26px provides safe clearance above Android 3-button virtual navigation bar (||| O <)
      return 26;
    }
    if (isIOS) {
      return 20;
    }
    if (isMobileWidth) {
      return 16;
    }
    return 0; // Desktop web
  }

  // Native Android
  if (Platform.OS === 'android') {
    return 24;
  }

  // Native iOS
  if (Platform.OS === 'ios') {
    return 16;
  }

  return 0;
};
