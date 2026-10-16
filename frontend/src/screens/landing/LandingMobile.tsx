import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  AccessibilityInfo,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing } from '../../theme';
import { useLandingFonts } from '../../theme/fonts';

export interface LandingMobileProps {
  onGoToLogin: () => void;
  onGoToRequestAccess: () => void;
}

/**
 * Mobile Native Landing Screen (390x844 reference)
 * - Top: marigold dot + "Campus ERP" (Fraunces 22/700), 52px from top, 24px side padding
 * - Framed chalkboard card (9-10px wood border, radius 10, bg #1E3A34, thin wood shelf under it)
 *   Inside: "Today's list" (Caveat 26, #C9D8D0), then 3 rows with checkbox + Caveat 30 in #F2EFE6
 * - Headline: "Your class work, right in your pocket." (Fraunces 32/600)
 * - Body: "Works even when the network doesn't. Everything syncs when you're back online." (DM Sans 15, muted)
 * - Pinned bottom bar:
 *   "Sign in" (marigold, ink text, 54px high, radius 10, bold 16)
 *   10px gap
 *   "Ask for access" (white, 2px border, ink text)
 *   12px muted note: "New accounts need HOD approval before first sign-in."
 * - Buttons navigate to Login and RequestAccess. Zero role chips or administrative bypasses.
 */
export const LandingMobile: React.FC<LandingMobileProps> = ({
  onGoToLogin,
  onGoToRequestAccess,
}) => {
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [signInFocused, setSignInFocused] = useState(false);
  const [accessFocused, setAccessFocused] = useState(false);

  useLandingFonts();

  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (!isMounted) return;
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: enabled ? 0 : 200,
        useNativeDriver: true,
      }).start();
    });

    return () => {
      isMounted = false;
    };
  }, [fadeAnim]);

  const topOffset = Math.max(Spacing.mobileTopPad, insets.top + 16);
  const bottomInset = Math.max(insets.bottom, 16);

  const checklistItems = [
    { id: '1', title: 'Mark who showed up' },
    { id: '2', title: 'Log what you taught' },
    { id: '3', title: 'Set the paper' },
  ];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.paper} />

      <Animated.View style={[styles.animContainer, { opacity: fadeAnim }]}>
        {/* Scrollable Upper Area */}
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: topOffset },
          ]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Top Brand Header: marigold dot + "Campus ERP" */}
          <View style={styles.topBrandRow}>
            <View
              style={styles.marigoldDot}
              accessibilityRole="none"
              accessible={false}
            />
            <Text
              style={styles.brandTitle}
              maxFontSizeMultiplier={1.3}
              accessibilityRole="header"
            >
              Campus ERP
            </Text>
          </View>

          {/* Framed Chalkboard Card */}
          <View
            style={styles.chalkboardWrapper}
            accessible={true}
            accessibilityRole="summary"
            accessibilityLabel="Before the bell checklist: Mark who showed up, Log what you taught, Set the paper"
          >
            {/* Framed Chalkboard with Wood Border */}
            <View style={styles.chalkboardFrame}>
              {/* Board Header in chalk handwriting */}
              <Text
                style={styles.chalkListHeader}
                maxFontSizeMultiplier={1.3}
              >
                Before the bell
              </Text>

              {/* 3 Checklist Rows */}
              {checklistItems.map((item, index) => (
                <View
                  key={item.id}
                  style={[
                    styles.checkRow,
                    index === checklistItems.length - 1 && styles.lastCheckRow,
                  ]}
                >
                  {/* Hand-drawn style Checkbox Icon */}
                  <View style={styles.checkboxBox}>
                    <Ionicons
                      name="checkmark"
                      size={15}
                      color={Colors.chalkboardText}
                    />
                  </View>

                  {/* Chalk Item Text (wraps gracefully with no clipping at small widths) */}
                  <Text
                    style={styles.checkText}
                    maxFontSizeMultiplier={1.3}
                  >
                    {item.title}
                  </Text>
                </View>
              ))}
            </View>

            {/* Thin Wood Shelf Under the Chalkboard */}
            <View style={styles.woodShelf}>
              {/* Subtle chalk pieces resting on shelf */}
              <View style={styles.chalkPiece1} />
              <View style={styles.chalkPiece2} />
            </View>
          </View>

          {/* Editorial Headline & Body */}
          <View style={styles.heroTextSection}>
            <Text
              style={styles.headline}
              maxFontSizeMultiplier={1.3}
              accessibilityRole="header"
            >
              {'Less paperwork.\nMore teaching.'}
            </Text>

            <Text
              style={styles.bodyText}
              maxFontSizeMultiplier={1.3}
            >
              Roll call, course coverage and question papers, sorted between periods. No signal? It syncs later.
            </Text>
          </View>
        </ScrollView>

        {/* Pinned Bottom Bar (White, Top Border) */}
        <View style={[styles.bottomBar, { paddingBottom: bottomInset }]}>
          {/* Main Primary Button: "Sign in" */}
          <TouchableOpacity
            style={[
              styles.signInBtn,
              signInFocused && styles.btnFocusedRing,
            ]}
            onPress={onGoToLogin}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Sign in"
            accessibilityHint="Navigates to the sign in form"
            onFocus={() => setSignInFocused(true)}
            onBlur={() => setSignInFocused(false)}
          >
            <Text
              style={styles.signInBtnText}
              maxFontSizeMultiplier={1.3}
            >
              Sign in
            </Text>
          </TouchableOpacity>

          {/* 10px Gap handled by marginBottom on signInBtn */}

          {/* Secondary Outline Button: "Ask for access" */}
          <TouchableOpacity
            style={[
              styles.accessBtn,
              accessFocused && styles.btnFocusedRing,
            ]}
            onPress={onGoToRequestAccess}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Ask for access"
            accessibilityHint="Navigates to the request access form"
            onFocus={() => setAccessFocused(true)}
            onBlur={() => setAccessFocused(false)}
          >
            <Text
              style={styles.accessBtnText}
              maxFontSizeMultiplier={1.3}
            >
              Ask for access
            </Text>
          </TouchableOpacity>

          {/* 12px Muted Note */}
          <Text
            style={styles.bottomNote}
            maxFontSizeMultiplier={1.3}
          >
            First time here? Your HOD approves new accounts.
          </Text>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.paper, // #FAF6EE
  },
  animContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  topBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  marigoldDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.marigold, // #E9A93B
    marginRight: 10,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '700',
    fontFamily: Typography.fontFamilyHeading,
    color: Colors.ink, // #1F2A27
    letterSpacing: -0.2,
  },
  chalkboardWrapper: {
    marginHorizontal: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  chalkboardFrame: {
    borderWidth: Spacing.cardBorderWidth, // 9-10px wood border
    borderColor: Colors.wood, // #8A5D3B
    borderRadius: 10,
    backgroundColor: Colors.chalkboardGreen, // #1E3A34
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  chalkListHeader: {
    fontSize: 26,
    fontWeight: '500',
    fontFamily: Typography.fontFamilyChalk,
    color: Colors.chalkboardMuted, // #C9D8D0
    marginBottom: 16,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  lastCheckRow: {
    marginBottom: 2,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: Colors.chalkboardText, // #F2EFE6
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '500',
    fontFamily: Typography.fontFamilyChalk,
    color: Colors.chalkboardText, // #F2EFE6
    flexWrap: 'wrap',
  },
  woodShelf: {
    height: Spacing.shelfHeight, // 8px thin wood shelf
    backgroundColor: Colors.woodDark, // #7A5232
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    marginHorizontal: -2,
    position: 'relative',
  },
  chalkPiece1: {
    position: 'absolute',
    right: 28,
    bottom: 2,
    width: 18,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FAF6EE',
    opacity: 0.9,
  },
  chalkPiece2: {
    position: 'absolute',
    right: 52,
    bottom: 2,
    width: 12,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#FCE794',
    opacity: 0.85,
  },
  heroTextSection: {
    marginHorizontal: 24,
    marginTop: 28,
  },
  headline: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '600',
    fontFamily: Typography.fontFamilyHeading,
    color: Colors.ink, // #1F2A27
    letterSpacing: -0.3,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    fontFamily: Typography.fontFamilyBody,
    color: Colors.muted, // #5B6660
    marginTop: 10,
  },
  bottomBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: Colors.landingBorder, // #CFC8B8
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  signInBtn: {
    height: Spacing.btnHeight, // 54px high (touch target >= 44px)
    borderRadius: Spacing.btnRadius, // radius 10
    backgroundColor: Colors.marigold, // #E9A93B
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.btnGap, // 10px gap
  },
  signInBtnText: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Typography.fontFamilyBody,
    color: Colors.ink, // #1F2A27
  },
  accessBtn: {
    height: Spacing.btnHeight, // 54px high
    borderRadius: Spacing.btnRadius, // radius 10
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: Colors.landingBorder, // 2px border #CFC8B8
    alignItems: 'center',
    justifyContent: 'center',
  },
  accessBtnText: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Typography.fontFamilyBody,
    color: Colors.ink, // #1F2A27
  },
  btnFocusedRing: {
    borderColor: Colors.ink,
    borderWidth: 2,
  },
  bottomNote: {
    fontSize: 12,
    fontWeight: '400',
    fontFamily: Typography.fontFamilyBody,
    color: Colors.muted, // #5B6660
    textAlign: 'center',
    marginTop: 12,
  },
});
