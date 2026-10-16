import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  AccessibilityInfo,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { useLandingFonts } from '../../theme/fonts';

export interface SplashScreenProps {
  onFinish: () => void;
  onSkipToHome?: () => void;
}

/**
 * Native Splash Screen
 * Full-bleed #1E3A34.
 * Centered: white rounded-square mark (64px, radius 18) with a marigold check;
 * "Campus ERP" in Fraunces 34/700, color #F2EFE6;
 * below it "Morning, staff room!" in Caveat 28, color #C9D8D0.
 * Shows for ~1.2 s, fades out, then proceeds to Landing.
 * If a valid session already exists, skips landing and proceeds straight to Home.
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({
  onFinish,
  onSkipToHome,
}) => {
  const { currentUser } = useAuth();
  const fadeAnim = useRef(new Animated.Value(1)).current;
  useLandingFonts();

  useEffect(() => {
    let isCancelled = false;

    const timer = setTimeout(async () => {
      if (isCancelled) return;

      let reduceMotion = false;
      try {
        reduceMotion = await AccessibilityInfo.isReduceMotionEnabled();
      } catch {
        reduceMotion = false;
      }

      const hasApprovedSession =
        currentUser && currentUser.membershipStatus === 'APPROVED';

      const navigateNext = () => {
        if (hasApprovedSession && onSkipToHome) {
          onSkipToHome();
        } else {
          onFinish();
        }
      };

      if (reduceMotion) {
        navigateNext();
        return;
      }

      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        if (!isCancelled) {
          navigateNext();
        }
      });
    }, 1200);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [currentUser, onFinish, onSkipToHome, fadeAnim]);

  return (
    <Animated.View
      style={[styles.container, { opacity: fadeAnim }]}
      accessible={true}
      accessibilityRole="header"
      accessibilityLabel="Campus ERP - Morning, staff room!"
    >
      <StatusBar barStyle="light-content" backgroundColor={Colors.chalkboardGreen} />

      <View style={styles.contentWrap}>
        {/* White rounded-square mark (64px, radius 18) with marigold check */}
        <View
          style={styles.markContainer}
          accessibilityRole="image"
          accessibilityLabel="Campus ERP checkmark emblem"
        >
          <Ionicons
            name="checkmark"
            size={38}
            color={Colors.marigold}
            style={styles.checkmarkIcon}
          />
        </View>

        {/* Brand headline */}
        <Text
          style={styles.brandTitle}
          maxFontSizeMultiplier={1.3}
          accessible={true}
        >
          Campus ERP
        </Text>

        {/* Chalk handwriting subtitle */}
        <Text
          style={styles.chalkSubtitle}
          maxFontSizeMultiplier={1.3}
          accessible={true}
        >
          Ready when the bell is.
        </Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.chalkboardGreen, // #1E3A34 full-bleed
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  markContainer: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  checkmarkIcon: {
    marginTop: 2,
    marginLeft: 1,
  },
  brandTitle: {
    fontSize: 34,
    fontWeight: '700',
    fontFamily: Typography.fontFamilyHeading,
    color: Colors.chalkboardText, // #F2EFE6
    letterSpacing: -0.3,
    textAlign: 'center',
    marginBottom: 8,
  },
  chalkSubtitle: {
    fontSize: 28,
    fontWeight: '500',
    fontFamily: Typography.fontFamilyChalk,
    color: Colors.chalkboardMuted, // #C9D8D0
    textAlign: 'center',
  },
});
