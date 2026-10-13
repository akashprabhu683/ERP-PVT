import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getMobileBottomInset } from '../../utils/safeArea';

interface SplashScreenProps {
  onContinue: () => void;
  onGoToLogin: () => void;
  onGoToRegister?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onContinue,
  onGoToLogin,
  onGoToRegister,
}) => {
  const { currentUser } = useAuth();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomInset = getMobileBottomInset(insets.bottom);
  const isDesktop = width >= 860;

  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Load Google Fonts for editorial serif and chalkboard cursive on Web
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const fontId = 'campus-erp-landing-fonts';
      if (!document.getElementById(fontId)) {
        const link = document.createElement('link');
        link.id = fontId;
        link.rel = 'stylesheet';
        link.href =
          'https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600&display=swap';
        document.head.appendChild(link);
      }
    }
  }, []);

  return (
    <View style={styles.root}>
      {/* Top Navbar */}
      <View style={styles.topNav}>
        <View style={styles.brandRow}>
          <View style={styles.brandDot} />
          <Text style={styles.brandName}>Campus ERP</Text>
        </View>

        <View style={styles.topNavRight}>
          <View style={styles.portalPill}>
            <Ionicons name="sparkles" size={12} color="#0D5C52" style={{ marginRight: 4 }} />
            <Text style={styles.portalPillText}>Staff Room Portal</Text>
          </View>
          <TouchableOpacity
            style={styles.navSignInBtn}
            onPress={onGoToLogin}
            activeOpacity={0.8}
          >
            <Text style={styles.navSignInText}>Sign in</Text>
            <Ionicons name="arrow-forward" size={13} color="#E5A23C" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 40 + bottomInset },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View style={[styles.heroSection, !isDesktop && styles.heroSectionMobile]}>
          <View style={styles.heroTextWrap}>
            {/* Tagline Badge */}
            <View style={styles.taglineBadge}>
              <Text style={styles.taglineBadgeText}>
                ACADEMIC ATTENDANCE & DEPARTMENT WORKFLOWS
              </Text>
            </View>

            {/* Editorial Serif Main Headline */}
            <Text style={[styles.heroHeadline, !isDesktop && styles.heroHeadlineMobile]}>
              Built for the modern faculty & staff room.
            </Text>

            {/* Subtitle */}
            <Text style={[styles.heroSubtitle, !isDesktop && styles.heroSubtitleMobile]}>
              Take roll calls in seconds, reconcile absentees seamlessly, and fast-track HOD approvals — designed with warmth, clarity, and offline reliability.
            </Text>

            {/* CTA Button Group */}
            <View style={styles.ctaRow}>
              <TouchableOpacity
                style={styles.primaryCtaBtn}
                onPress={onGoToLogin}
                activeOpacity={0.88}
              >
                <Text style={styles.primaryCtaText}>Sign In to College ERP</Text>
                <Ionicons name="arrow-forward" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
              </TouchableOpacity>

              {onGoToRegister && (
                <TouchableOpacity
                  style={styles.secondaryCtaBtn}
                  onPress={onGoToRegister}
                  activeOpacity={0.8}
                >
                  <Text style={styles.secondaryCtaText}>Ask for access</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Optional Active Session Banner if already signed in */}
            {currentUser && (
              <TouchableOpacity
                style={styles.activeSessionBanner}
                onPress={onContinue}
                activeOpacity={0.8}
              >
                <View style={styles.activeSessionDot} />
                <Text style={styles.activeSessionText}>
                  Resume session as <Text style={{ fontWeight: '800' }}>{currentUser.fullName}</Text> ({currentUser.role})
                </Text>
                <Ionicons name="chevron-forward" size={15} color="#0D5C52" />
              </TouchableOpacity>
            )}
          </View>

          {/* Classroom Chalkboard Showcase */}
          <View style={[styles.chalkboardWrapper, !isDesktop && styles.chalkboardWrapperMobile]}>
            <View style={[styles.chalkboardFrame, !isDesktop && styles.chalkboardFrameMobile]}>
              <View style={[styles.chalkboardSurface, !isDesktop && styles.chalkboardSurfaceMobile]}>
                <Text style={[styles.boardTitle, !isDesktop && styles.boardTitleMobile]}>
                  Today in the staff room
                </Text>

                {/* Yellow Chalk Squiggle */}
                {Platform.OS === 'web' ? (
                  <svg
                    width="140"
                    height="8"
                    viewBox="0 0 140 8"
                    fill="none"
                    style={{ marginTop: 2, marginBottom: 12 }}
                  >
                    <path
                      d="M2 5 Q 12 1, 22 5 T 42 5 T 62 5 T 82 5 T 102 5 T 122 5 T 142 5"
                      stroke="#FCE794"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      fill="none"
                      opacity="0.9"
                    />
                  </svg>
                ) : (
                  <View style={styles.nativeSquiggle} />
                )}

                {/* Chalkboard Feature Points */}
                <View style={styles.boardItem}>
                  <View style={styles.chalkIconCircle}>
                    <Ionicons name="checkmark-done" size={13} color="#FCE794" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.boardItemTitle, !isDesktop && styles.boardItemTitleMobile]}>
                      10-Second Attendance
                    </Text>
                    <Text style={[styles.boardItemDesc, !isDesktop && styles.boardItemDescMobile]}>
                      Segmented [P] [A] [OD] marking with instant roll discrepancy checks.
                    </Text>
                  </View>
                </View>

                <View style={styles.boardItem}>
                  <View style={styles.chalkIconCircle}>
                    <Ionicons name="flash-outline" size={13} color="#FCE794" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.boardItemTitle, !isDesktop && styles.boardItemTitleMobile]}>
                      Offline-First Engine
                    </Text>
                    <Text style={[styles.boardItemDesc, !isDesktop && styles.boardItemDescMobile]}>
                      Never stalled by patchy campus Wi-Fi. Records cache & sync immediately.
                    </Text>
                  </View>
                </View>

                <View style={styles.boardItem}>
                  <View style={styles.chalkIconCircle}>
                    <Ionicons name="time-outline" size={13} color="#FCE794" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.boardItemTitle, !isDesktop && styles.boardItemTitleMobile]}>
                      HOD Review Queue
                    </Text>
                    <Text style={[styles.boardItemDesc, !isDesktop && styles.boardItemDescMobile]}>
                      Transparent 45-minute countdown auto-approvals and roll mismatch fixes.
                    </Text>
                  </View>
                </View>

                <Text style={[styles.boardFootnote, !isDesktop && styles.boardFootnoteMobile]}>
                  Everything you need to run your department seamlessly.
                </Text>
              </View>

              {/* Wooden Chalk Ledge with Chalk Pieces */}
              <View style={styles.chalkLedge}>
                <View style={styles.chalkPieceSmall} />
                <View style={styles.chalkPieceMedium} />
              </View>
            </View>
          </View>
        </View>

        {/* 3 Pillars / Feature Cards in Warm Paper Palette */}
        <View style={[styles.pillarsSection, !isDesktop && styles.pillarsSectionMobile]}>
          <View style={styles.pillarCard}>
            <View style={[styles.pillarIconCircle, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="book-outline" size={20} color="#B45309" />
            </View>
            <Text style={styles.pillarTitle}>For Teaching Faculty</Text>
            <Text style={styles.pillarDesc}>
              Smart daily timetable cards, next-up class countdown, absentee summary pills, and one-tap On-Duty authorization.
            </Text>
          </View>

          <View style={styles.pillarCard}>
            <View style={[styles.pillarIconCircle, { backgroundColor: '#DCFCE7' }]}>
              <Ionicons name="people-outline" size={20} color="#15803D" />
            </View>
            <Text style={styles.pillarTitle}>For HODs & Coordinators</Text>
            <Text style={styles.pillarDesc}>
              Live department review queues, syllabus coverage oversight, class coordinator transfer approvals, and timetable sync.
            </Text>
          </View>

          <View style={styles.pillarCard}>
            <View style={[styles.pillarIconCircle, { backgroundColor: '#EDE9FE' }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color="#6D28D9" />
            </View>
            <Text style={styles.pillarTitle}>Institutional Integrity</Text>
            <Text style={styles.pillarDesc}>
              Strict role-based isolation (Faculty, HOD, Principal, Super Admin) with cryptographic single-session security.
            </Text>
          </View>
        </View>

        {/* Bottom Bar & Diagnostics */}
        <View style={styles.footerSection}>
          <TouchableOpacity
            style={styles.diagnosticsBtn}
            onPress={() => setShowSettingsModal(true)}
            activeOpacity={0.75}
          >
            <Ionicons name="settings-sharp" size={15} color="#8B5A33" />
            <Text style={styles.diagnosticsBtnText}>System Diagnostics</Text>
          </TouchableOpacity>

          <Text style={styles.footerBrand}>
            Campus ERP • Autonomous Academic Standard v1.0.0
          </Text>
        </View>
      </ScrollView>

      {/* System Diagnostics Modal */}
      <Modal
        visible={showSettingsModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSettingsModal(false)}
        >
          <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Ionicons name="cog-outline" size={20} color="#8B5A33" />
                <Text style={styles.modalTitle}>System Diagnostics</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowSettingsModal(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={18} color="#71717A" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>App Version</Text>
                <View style={styles.badgePill}>
                  <Text style={styles.badgePillText}>v1.0.0 Stable</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Theme Engine</Text>
                <Text style={styles.infoValue}>Staff Room Editorial Cream</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>System Engine</Text>
                <Text style={styles.infoValue}>Offline-First SQLite / Hybrid Sync</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Regulation</Text>
                <Text style={styles.infoValue}>Autonomous 2025 Standard</Text>
              </View>

              {currentUser && (
                <View style={styles.userInfoBox}>
                  <Text style={styles.userInfoTitle}>Active User Session</Text>
                  <Text style={styles.userInfoDetail}>
                    Name: {currentUser.fullName} ({currentUser.staffId})
                  </Text>
                  <Text style={styles.userInfoDetail}>
                    Role: {currentUser.role} • {currentUser.departmentName}
                  </Text>
                </View>
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.modalDoneButton}
              onPress={() => setShowSettingsModal(false)}
              activeOpacity={0.88}
            >
              <Text style={styles.modalDoneButtonText}>Close Diagnostics</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F7F4EE', // Warm vintage ecru / cream background
  },

  /* Top Navbar */
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EBE5D9',
    backgroundColor: '#F7F4EE',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#E5A23C', // Warm golden amber dot
    marginRight: 8,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1C1917',
    letterSpacing: -0.2,
  },
  topNavRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  portalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F4EA',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  portalPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0D5C52',
  },
  navSignInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  navSignInText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#E5A23C',
  },

  /* Scroll Area */
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 32,
    alignItems: 'center',
  },

  /* Hero Section */
  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 1080,
    gap: 40,
    marginBottom: 48,
  },
  heroSectionMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 28,
    marginBottom: 32,
  },
  heroTextWrap: {
    flex: 1,
    maxWidth: 540,
  },

  /* Tagline Badge */
  taglineBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FDE68A',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginBottom: 14,
  },
  taglineBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#92400E',
    letterSpacing: 0.6,
  },

  /* Editorial Headline */
  heroHeadline: {
    fontSize: 38,
    fontWeight: '800',
    color: '#18181B',
    fontFamily: Platform.select({
      web: "'Playfair Display', Georgia, serif",
      default: 'serif',
    }),
    lineHeight: 46,
    letterSpacing: -0.8,
    marginBottom: 14,
  },
  heroHeadlineMobile: {
    fontSize: 29,
    lineHeight: 36,
    marginBottom: 10,
  },
  heroSubtitle: {
    fontSize: 15,
    color: '#52525B',
    lineHeight: 22,
    marginBottom: 24,
  },
  heroSubtitleMobile: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },

  /* CTA Buttons */
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  primaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E5A23C', // Warm golden amber
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 8,
    shadowColor: '#E5A23C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryCtaText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  secondaryCtaBtn: {
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D4CEBF',
    backgroundColor: '#FAF7F2',
  },
  secondaryCtaText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D5C52', // Deep pine teal
  },

  /* Active Session Banner */
  activeSessionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F4EA',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginTop: 18,
    gap: 8,
  },
  activeSessionDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  activeSessionText: {
    flex: 1,
    fontSize: 12.5,
    color: '#0D5C52',
  },

  /* Chalkboard Showcase Component */
  chalkboardWrapper: {
    flex: 1,
    maxWidth: 440,
    alignItems: 'center',
  },
  chalkboardWrapperMobile: {
    maxWidth: '100%',
  },
  chalkboardFrame: {
    width: '100%',
    backgroundColor: '#8B5A33', // Rich warm wood frame
    borderRadius: 14,
    padding: 10,
    shadowColor: '#1E293B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1.5,
    borderColor: '#734622',
  },
  chalkboardFrameMobile: {
    padding: 6,
    borderRadius: 10,
    marginBottom: 16,
  },
  chalkboardSurface: {
    backgroundColor: '#1E3A2F', // Deep chalkboard forest green
    borderRadius: 8,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 26,
    borderWidth: 1,
    borderColor: '#172E25',
  },
  chalkboardSurfaceMobile: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 16,
  },
  boardTitle: {
    fontSize: 25,
    fontWeight: '700',
    color: '#FCE794', // Warm chalk yellow
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    letterSpacing: 0.4,
  },
  boardTitleMobile: {
    fontSize: 20,
  },
  nativeSquiggle: {
    width: 140,
    height: 2.5,
    backgroundColor: '#FCE794',
    borderRadius: 2,
    marginTop: 4,
    marginBottom: 12,
  },
  boardItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 10,
  },
  chalkIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.2,
    borderColor: '#FCE794',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  boardItemTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#FCE794',
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
  },
  boardItemTitleMobile: {
    fontSize: 14.5,
  },
  boardItemDesc: {
    fontSize: 14,
    fontWeight: '500',
    color: '#F1F5F9', // Chalk white
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    lineHeight: 18,
    marginTop: 1,
  },
  boardItemDescMobile: {
    fontSize: 12.5,
    lineHeight: 16,
  },
  boardFootnote: {
    fontSize: 14.5,
    color: '#CBD5E1',
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    fontStyle: 'italic',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  boardFootnoteMobile: {
    fontSize: 12.5,
    marginTop: 8,
    paddingTop: 8,
  },

  /* Wooden Chalk Ledge */
  chalkLedge: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 12,
    backgroundColor: '#734622',
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    borderTopWidth: 2,
    borderTopColor: '#9D653A',
    paddingHorizontal: 16,
    marginTop: 2,
  },
  chalkPieceSmall: {
    width: 16,
    height: 5,
    backgroundColor: '#F8FAFC',
    borderRadius: 1.5,
    marginRight: 8,
  },
  chalkPieceMedium: {
    width: 26,
    height: 5,
    backgroundColor: '#ECEAE4',
    borderRadius: 1.5,
  },

  /* 3 Pillars Section */
  pillarsSection: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 1080,
    gap: 18,
    marginBottom: 44,
  },
  pillarsSectionMobile: {
    flexDirection: 'column',
    gap: 12,
  },
  pillarCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E2D5',
    padding: 20,
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  pillarIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  pillarTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#18181B',
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  pillarDesc: {
    fontSize: 13,
    color: '#52525B',
    lineHeight: 18.5,
  },

  /* Footer & Diagnostics */
  footerSection: {
    width: '100%',
    maxWidth: 1080,
    borderTopWidth: 1,
    borderTopColor: '#EBE5D9',
    paddingTop: 24,
    alignItems: 'center',
    gap: 12,
  },
  diagnosticsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EDE8DE',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  diagnosticsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8B5A33',
  },
  footerBrand: {
    fontSize: 12,
    color: '#71717A',
    textAlign: 'center',
  },

  /* Diagnostics Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 440,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F4F4F5',
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#18181B',
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalBody: {
    maxHeight: 340,
    marginBottom: 18,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F4F4F5',
  },
  infoLabel: {
    fontSize: 13,
    color: '#71717A',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#18181B',
  },
  badgePill: {
    backgroundColor: '#FEF3C7',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  badgePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
  },
  userInfoBox: {
    marginTop: 14,
    padding: 12,
    backgroundColor: '#FAF7F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E8E2D5',
  },
  userInfoTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#8B5A33',
    marginBottom: 4,
  },
  userInfoDetail: {
    fontSize: 12,
    color: '#52525B',
    marginBottom: 2,
  },
  modalDoneButton: {
    backgroundColor: '#E5A23C',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDoneButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
