import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Font from 'expo-font';

/**
 * Hook to load Fraunces, DM Sans, and Caveat fonts via expo-font and web font stylesheets.
 * Includes graceful offline fallback to system fonts so network failures never crash the UI.
 */
export const useLandingFonts = (): boolean => {
  const [fontsLoaded, setFontsLoaded] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    // 1. Web link injection for immediate Google Fonts rendering on web
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const fontId = 'campus-erp-landing-fonts';
      if (!document.getElementById(fontId)) {
        const link = document.createElement('link');
        link.id = fontId;
        link.rel = 'stylesheet';
        link.href =
          'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,700;1,9..40,400;1,9..40,500;1,9..40,700&family=Fraunces:ital,opsz,wght@0,9..144,600;0,9..144,700;1,9..144,600;1,9..144,700&display=swap';
        document.head.appendChild(link);
      }
    }

    // 2. Safe async font loading via expo-font
    const loadFonts = async () => {
      try {
        await Font.loadAsync({
          Fraunces: 'https://fonts.gstatic.com/s/fraunces/v31/6NUh8FuLNQ2uWV4VCGep-vdG_qXPtvdhTN_5ie3t.ttf',
          'DM Sans': 'https://fonts.gstatic.com/s/dmsans/v15/rP2Fp2ywxg089UriCZXqWAMA.ttf',
          Caveat: 'https://fonts.gstatic.com/s/caveat/v18/Wnz5H6tMr88-pHxns-4.ttf',
        });
      } catch (err) {
        // Safe fallback in offline mode or network failure - system fonts continue uninterrupted
        // "Works even when the network doesn't. Everything syncs when you're back online."
      } finally {
        if (isMounted) {
          setFontsLoaded(true);
        }
      }
    };

    loadFonts();

    return () => {
      isMounted = false;
    };
  }, []);

  return fontsLoaded;
};
