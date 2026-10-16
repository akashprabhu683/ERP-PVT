import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../../theme';
import { useLandingFonts } from '../../theme/fonts';

export interface LandingWebProps {
  onGoToLogin: () => void;
  onGoToRequestAccess: () => void;
}

/**
 * Web Landing Page matching Image 1
 * - Header with brand + Modules, How it works links + Sign in button
 * - 2-Column Hero: Editorial serif headline on left, Framed chalkboard with sticky note on right
 * - Section 2: "Three jobs, one app." with 3 feature cards
 * - Section 3: "From bell to done in three steps." with numbered columns
 * - Section 4: "Ready when the bell is." forest green banner card
 * - Footer: "Campus ERP · Made for the staff room"
 */
export const LandingWeb: React.FC<LandingWebProps> = ({
  onGoToLogin,
  onGoToRequestAccess,
}) => {
  useLandingFonts();
  const scrollViewRef = useRef<ScrollView>(null);
  const modulesRef = useRef<View>(null);
  const howItWorksRef = useRef<View>(null);

  const checklistItems = [
    'Mark who showed up',
    'Log what you taught',
    'Set the paper',
  ];

  return (
    <ScrollView
      ref={scrollViewRef}
      style={styles.root}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={true}
    >
      {/* ── TOP NAVIGATION BAR ── */}
      <View style={styles.navBar}>
        <View style={styles.navInner}>
          {/* Brand Left */}
          <View style={styles.brandGroup}>
            <View style={styles.orangeDot} />
            <Text style={styles.brandTitle}>Campus ERP</Text>
          </View>

          {/* Links & CTA Right */}
          <View style={styles.navRight}>
            <TouchableOpacity
              style={styles.navLink}
              activeOpacity={0.7}
              onPress={() => {
                modulesRef.current?.measureLayout?.(
                  // @ts-ignore
                  scrollViewRef.current,
                  (_x, y) => scrollViewRef.current?.scrollTo({ y, animated: true }),
                  () => {}
                );
              }}
            >
              <Text style={styles.navLinkText}>Modules</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navLink}
              activeOpacity={0.7}
              onPress={() => {
                howItWorksRef.current?.measureLayout?.(
                  // @ts-ignore
                  scrollViewRef.current,
                  (_x, y) => scrollViewRef.current?.scrollTo({ y, animated: true }),
                  () => {}
                );
              }}
            >
              <Text style={styles.navLinkText}>How it works</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navSignInBtn}
              onPress={onGoToLogin}
              activeOpacity={0.8}
            >
              <Text style={styles.navSignInBtnText}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* ── HERO SECTION (2 COLUMNS) ── */}
      <View style={styles.heroSection}>
        <View style={styles.heroInner}>
          {/* Left Column: Heading, Subtitle, CTA Buttons */}
          <View style={styles.heroLeft}>
            <Text style={styles.heroHeadline}>
              {'Less paperwork.\nMore teaching.'}
            </Text>

            <Text style={styles.heroSubtitle}>
              Roll call, course coverage and question papers, sorted between periods. No signal in the lab? It saves now and syncs later.
            </Text>

            <View style={styles.heroButtonsRow}>
              <TouchableOpacity
                style={styles.primarySignInBtn}
                onPress={onGoToLogin}
                activeOpacity={0.85}
              >
                <Text style={styles.primarySignInBtnText}>Sign in</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryAccessBtn}
                onPress={onGoToRequestAccess}
                activeOpacity={0.85}
              >
                <Text style={styles.secondaryAccessBtnText}>Ask for access</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.heroCaption}>
              First time here? Your HOD approves new accounts.
            </Text>
          </View>

          {/* Right Column: Chalkboard with Sticky Note */}
          <View style={styles.heroRight}>
            <View style={styles.chalkboardWrapper}>
              {/* Framed Chalkboard */}
              <View style={styles.chalkboardFrame}>
                <Text style={styles.chalkboardHeading}>
                  Before the bell
                </Text>

                <View style={styles.checklistColumn}>
                  {checklistItems.map((item, index) => (
                    <View key={index} style={styles.checkItemRow}>
                      <View style={styles.checkboxBox}>
                        <Ionicons name="checkmark" size={17} color={Colors.chalkboardText} />
                      </View>
                      <Text style={styles.checkItemText}>{item}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Wooden Shelf Ledge */}
              <View style={styles.woodShelf}>
                <View style={styles.chalkStickWhite} />
                <View style={styles.chalkStickYellow} />
              </View>

              {/* Yellow Post-it Sticky Note */}
              <View style={styles.stickyNote}>
                <Text style={styles.stickyNoteText}>
                  Tip: OD counts as present.
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* ── SECTION 2: THREE JOBS, ONE APP ── */}
      <View ref={modulesRef} style={styles.modulesSection}>
        <View style={styles.sectionInner}>
          <Text style={styles.sectionHeading}>Three jobs, one app.</Text>
          <Text style={styles.sectionSubtitle}>
            Everything you do for your classes, without opening three different tools.
          </Text>

          <View style={styles.cardsRow}>
            {/* Card 1: Attendance */}
            <View style={styles.featureCard}>
              <View style={[styles.cardIconWrap, { backgroundColor: '#DDF4E8' }]}>
                <Ionicons name="checkmark" size={20} color="#1F8A58" />
              </View>
              <Text style={styles.cardTitle}>Attendance</Text>
              <Text style={styles.cardDesc}>
                Tick, cross or mark OD. Submit it, your HOD reviews it, and you move on to the next period.
              </Text>
            </View>

            {/* Card 2: Course coverage report */}
            <View style={styles.featureCard}>
              <View style={[styles.cardIconWrap, { backgroundColor: '#FEF0DB' }]}>
                <Ionicons name="bar-chart" size={18} color="#D97706" />
              </View>
              <Text style={styles.cardTitle}>Course coverage report</Text>
              <Text style={styles.cardDesc}>
                Log what you taught, period by period, so the report writes itself at the end.
              </Text>
            </View>

            {/* Card 3: Question paper generator */}
            <View style={styles.featureCard}>
              <View style={[styles.cardIconWrap, { backgroundColor: '#F3E8FF' }]}>
                <Ionicons name="document-text" size={18} color="#7C3AED" />
              </View>
              <Text style={styles.cardTitle}>Question paper generator</Text>
              <Text style={styles.cardDesc}>
                Put a paper together without the copy-paste and the late-night formatting.
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* ── SECTION 3: FROM BELL TO DONE IN THREE STEPS ── */}
      <View ref={howItWorksRef} style={styles.stepsSection}>
        <View style={styles.sectionInner}>
          <Text style={styles.sectionHeading}>From bell to done in three steps.</Text>

          <View style={styles.stepsRow}>
            {/* Step 1 */}
            <View style={styles.stepColumn}>
              <Text style={styles.stepNumber}>1</Text>
              <Text style={styles.stepTitle}>Sign in</Text>
              <Text style={styles.stepDesc}>
                Use your employee ID or college email.
              </Text>
            </View>

            {/* Step 2 */}
            <View style={styles.stepColumn}>
              <Text style={styles.stepNumber}>2</Text>
              <Text style={styles.stepTitle}>Pick your class</Text>
              <Text style={styles.stepDesc}>
                Year, department, section and period. Four taps.
              </Text>
            </View>

            {/* Step 3 */}
            <View style={styles.stepColumn}>
              <Text style={styles.stepNumber}>3</Text>
              <Text style={styles.stepTitle}>Mark and send</Text>
              <Text style={styles.stepDesc}>
                P, A or OD for each student, then submit. Your HOD takes it from there.
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* ── SECTION 4: READY WHEN THE BELL IS (BANNER) ── */}
      <View style={styles.bannerSection}>
        <View style={styles.bannerCard}>
          <Text style={styles.bannerTitle}>Ready when the bell is.</Text>
          <Text style={styles.bannerSubtitle}>Your classes are waiting. Go on in.</Text>

          <TouchableOpacity
            style={styles.bannerSignInBtn}
            onPress={onGoToLogin}
            activeOpacity={0.88}
          >
            <Text style={styles.bannerSignInBtnText}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── FOOTER ── */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Campus ERP · Made for the staff room
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF6EE',
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#FAF6EE',
  },

  /* Navigation Bar */
  navBar: {
    width: '100%',
    paddingVertical: 20,
    paddingHorizontal: 40,
    backgroundColor: '#FAF6EE',
  },
  navInner: {
    maxWidth: 1200,
    width: '100%',
    marginHorizontal: 'auto',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orangeDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#E9A93B',
    marginRight: 10,
  },
  brandTitle: {
    fontFamily: Typography.fontFamilyHeading,
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2A27',
    letterSpacing: -0.3,
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  navLink: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  navLinkText: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 15,
    fontWeight: '500',
    color: '#1F2A27',
  },
  navSignInBtn: {
    borderWidth: 1.5,
    borderColor: '#1F2A27',
    borderRadius: 8,
    paddingHorizontal: 22,
    paddingVertical: 8,
    backgroundColor: 'transparent',
  },
  navSignInBtnText: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2A27',
  },

  /* Hero Section */
  heroSection: {
    width: '100%',
    paddingHorizontal: 40,
    paddingTop: 48,
    paddingBottom: 72,
  },
  heroInner: {
    maxWidth: 1200,
    width: '100%',
    marginHorizontal: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroLeft: {
    flex: 1.1,
    paddingRight: 48,
  },
  heroHeadline: {
    fontFamily: Typography.fontFamilyHeading,
    fontSize: 56,
    lineHeight: 64,
    fontWeight: '700',
    color: '#1F2A27',
    letterSpacing: -1.2,
  },
  heroSubtitle: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 16,
    lineHeight: 26,
    color: '#5B6660',
    marginTop: 20,
    maxWidth: 480,
  },
  heroButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 32,
  },
  primarySignInBtn: {
    backgroundColor: '#E9A93B',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 32,
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  primarySignInBtnText: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2A27',
  },
  secondaryAccessBtn: {
    backgroundColor: '#FAF6EE',
    borderWidth: 1.5,
    borderColor: '#CFC8B8',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  secondaryAccessBtnText: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2A27',
  },
  heroCaption: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 12.5,
    color: '#7A847F',
    marginTop: 16,
  },

  /* Hero Right / Chalkboard */
  heroRight: {
    flex: 0.9,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  chalkboardWrapper: {
    position: 'relative',
    width: 440,
  },
  chalkboardFrame: {
    width: '100%',
    backgroundColor: '#1E3A34',
    borderWidth: 12,
    borderColor: '#7A5232',
    borderRadius: 10,
    padding: 28,
    paddingBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  chalkboardHeading: {
    fontFamily: Typography.fontFamilyChalk,
    fontSize: 28,
    fontStyle: 'italic',
    color: '#C9D8D0',
    marginBottom: 20,
  },
  checklistColumn: {
    gap: 16,
  },
  checkItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxBox: {
    width: 26,
    height: 26,
    borderWidth: 2,
    borderColor: Colors.chalkboardText,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  checkItemText: {
    fontFamily: Typography.fontFamilyChalk,
    fontSize: 30,
    color: Colors.chalkboardText,
  },
  woodShelf: {
    height: 8,
    backgroundColor: '#603E22',
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 30,
    gap: 10,
  },
  chalkStickWhite: {
    width: 22,
    height: 4,
    backgroundColor: '#F2EFE6',
    borderRadius: 2,
  },
  chalkStickYellow: {
    width: 16,
    height: 4,
    backgroundColor: '#E9A93B',
    borderRadius: 2,
  },
  stickyNote: {
    position: 'absolute',
    bottom: -16,
    right: -16,
    backgroundColor: '#FEF3C7',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#FDE68A',
    transform: [{ rotate: '2.5deg' }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  stickyNoteText: {
    fontFamily: Typography.fontFamilyChalk,
    fontSize: 21,
    fontWeight: '700',
    color: '#854D0E',
  },

  /* Section 2: Three jobs, one app */
  modulesSection: {
    width: '100%',
    backgroundColor: '#F3ECDE',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  sectionInner: {
    maxWidth: 1200,
    width: '100%',
    marginHorizontal: 'auto',
  },
  sectionHeading: {
    fontFamily: Typography.fontFamilyHeading,
    fontSize: 36,
    fontWeight: '700',
    color: '#1F2A27',
    letterSpacing: -0.5,
  },
  sectionSubtitle: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 16,
    color: '#5B6660',
    marginTop: 8,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 24,
    marginTop: 40,
  },
  featureCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  cardTitle: {
    fontFamily: Typography.fontFamilyHeading,
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2A27',
    marginBottom: 10,
  },
  cardDesc: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 14.5,
    lineHeight: 22,
    color: '#5B6660',
  },

  /* Section 3: From bell to done in three steps */
  stepsSection: {
    width: '100%',
    backgroundColor: '#FAF6EE',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  stepsRow: {
    flexDirection: 'row',
    gap: 48,
    marginTop: 48,
  },
  stepColumn: {
    flex: 1,
  },
  stepNumber: {
    fontFamily: Typography.fontFamilyHeading,
    fontSize: 64,
    fontWeight: '700',
    color: '#E9A93B',
    lineHeight: 64,
  },
  stepTitle: {
    fontFamily: Typography.fontFamilyHeading,
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2A27',
    marginTop: 14,
    marginBottom: 8,
  },
  stepDesc: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 14.5,
    lineHeight: 22,
    color: '#5B6660',
  },

  /* Section 4: Banner */
  bannerSection: {
    width: '100%',
    paddingHorizontal: 40,
    paddingBottom: 64,
    backgroundColor: '#FAF6EE',
  },
  bannerCard: {
    maxWidth: 1200,
    width: '100%',
    marginHorizontal: 'auto',
    backgroundColor: '#1E3A34',
    borderRadius: 20,
    paddingVertical: 56,
    paddingHorizontal: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 4,
  },
  bannerTitle: {
    fontFamily: Typography.fontFamilyHeading,
    fontSize: 40,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  bannerSubtitle: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 12,
    marginBottom: 28,
  },
  bannerSignInBtn: {
    backgroundColor: '#E9A93B',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 48,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  bannerSignInBtnText: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2A27',
  },

  /* Footer */
  footer: {
    paddingVertical: 32,
    alignItems: 'center',
    backgroundColor: '#FAF6EE',
  },
  footerText: {
    fontFamily: Typography.fontFamilyBody,
    fontSize: 13,
    color: '#7A847F',
  },
});
