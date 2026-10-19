import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Font from 'expo-font';

/**
 * Hook to load Fraunces, DM Sans, and Caveat fonts via expo-font and web font stylesheets.
 * Includes graceful offline fallback to system fonts so network failures never crash the UI.
 * On web, loads directly through Google Fonts stylesheet without triggering fontfaceobserver timeout.
 */
export const useLandingFonts = (): boolean => {
  const [fontsLoaded, setFontsLoaded] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    // 1. Web: Load Google Fonts via standard stylesheet link.
    // Avoid calling Font.loadAsync on web to eliminate fontfaceobserver 12000ms timeout errors.
    if (Platform.OS === 'web') {
      if (typeof document !== 'undefined') {
        const fontId = 'campus-erp-landing-fonts';
        if (!document.getElementById(fontId)) {
          const link = document.createElement('link');
          link.id = fontId;
          link.rel = 'stylesheet';
          link.href =
            'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,700;1,9..40,400;1,9..40,500;1,9..40,700&family=Fraunces:ital,opsz,wght@0,9..144,600;0,9..144,700;1,9..144,600;1,9..144,700&display=swap';
          document.head.appendChild(link);
        }

        if ('fonts' in document && typeof (document as any).fonts?.ready?.then === 'function') {
          (document as any).fonts.ready
            .then(() => {
              if (isMounted) setFontsLoaded(true);
            })
            .catch(() => {
              if (isMounted) setFontsLoaded(true);
            });
        } else {
          if (isMounted) setFontsLoaded(true);
        }
      } else {
        if (isMounted) setFontsLoaded(true);
      }
      return () => {
        isMounted = false;
      };
    }

    // 2. Safe async font loading via expo-font on Native (iOS/Android)
    const loadFonts = async () => {
      try {
        await Font.loadAsync({
          Fraunces: 'https://fonts.gstatic.com/s/fraunces/v31/6NUh8FuLNQ2uWV4VCGep-vdG_qXPtvdhTN_5ie3t.ttf',
          'DM Sans': 'https://fonts.gstatic.com/s/dmsans/v15/rP2Fp2ywxg089UriCZXqWAMA.ttf',
          Caveat: 'https://fonts.gstatic.com/s/caveat/v18/Wnz5H6tMr88-pHxns-4.ttf',
        });
      } catch (err) {
        // Safe fallback in offline mode or network failure - system fonts continue uninterrupted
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
