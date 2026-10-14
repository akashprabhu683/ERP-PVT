import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  useWindowDimensions,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getMobileBottomInset } from '../../utils/safeArea';
import { navigateToMainUrl } from '../utils/urlRouting';

interface SuperAdminLoginScreenProps {
  onLoginSuccess: () => void;
  onNavigateToFacultyPortal?: () => void;
}

export const SuperAdminLoginScreen: React.FC<SuperAdminLoginScreenProps> = ({
  onLoginSuccess,
  onNavigateToFacultyPortal,
}) => {
  const { login, clearError } = useAuth();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomInset = getMobileBottomInset(insets.bottom);
  const isDesktop = width >= 860;

  // Form State — initialize without prefilled plain password
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [adminIdFocused, setAdminIdFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  // Mobile chalkboard collapse state (prevents keyboard from pushing password field off-screen)
  // On mobile (<860px), start collapsed by default so the login form is immediately visible
  const [manualChalkboardCollapsed, setManualChalkboardCollapsed] = useState(true);
  const isInputFocused = adminIdFocused || passwordFocused;
  const isChalkboardCollapsed =
    !isDesktop && (manualChalkboardCollapsed || isInputFocused || keyboardVisible);

  // Keyboard listener to dynamically collapse chalkboard and adjust bottom padding
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardVisible(true)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardVisible(false)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Refs for keyboard navigation & auto-scrolling
  const passwordInputRef = useRef<TextInput>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  const handleAdminIdFocus = () => {
    setAdminIdFocused(true);
    if (!isDesktop) {
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 50, animated: true });
      }, 100);
    }
  };

  const handlePasswordFocus = () => {
    setPasswordFocused(true);
    if (!isDesktop) {
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 140, animated: true });
      }, 100);
    }
  };

  // Load Google Fonts for handwriting chalkboard and editorial serif on Web
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const fontId = 'campus-erp-admin-fonts';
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

  const handleSuperAdminLogin = async (idToUse?: string, passToUse?: string) => {
    const id = (idToUse || adminId).trim();
    const pass = passToUse !== undefined ? passToUse : password;

    if (!id) {
      setFormError('Please enter your Super Administrator ID or Email.');
      return;
    }
    if (!pass) {
      setFormError('Please enter your administrator master password.');
      return;
    }

    try {
      setLoading(true);
      setFormError(null);
      clearError();
      const user = await login(id, pass);
      const isSuperAdmin =
        user.role === 'SUPERADMIN' ||
        user.staffId === 'SUPER001' ||
        user.email === 'superadmin@college.edu';
      if (!isSuperAdmin) {
        setFormError(
          `Account "${user.staffId}" is a ${user.role} role. This portal URL is strictly reserved for Super Administrators.`
        );
        return;
      }
      onLoginSuccess();
    } catch (err: any) {
      setFormError(err.message || 'Super Admin authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleInstantDemoLogin = () => {
    setAdminId('SUPER001');
    setPassword('SuperAdmin@123');
    handleSuperAdminLogin('SUPER001', 'SuperAdmin@123');
  };

  const handleBackToFaculty = () => {
    if (onNavigateToFacultyPortal) {
      onNavigateToFacultyPortal();
    } else {
      navigateToMainUrl();
    }
  };

  // Chalkboard Showcase
  const renderChalkboard = () => {
    if (!isDesktop && isChalkboardCollapsed) {
      return (
        <TouchableOpacity
          style={styles.chalkboardCollapsedBar}
          onPress={() => setManualChalkboardCollapsed(!manualChalkboardCollapsed)}
          activeOpacity={0.8}
        >
          <View style={styles.collapsedLeft}>
            <Ionicons name="shield-checkmark" size={16} color="#FCE794" />
            <Text style={styles.collapsedTitle}>Admin & Principal Desk</Text>
          </View>
          <View style={styles.collapsedBadge}>
            <Text style={styles.collapsedBadgeText}>
              {isInputFocused ? 'Tap to view ▼' : manualChalkboardCollapsed ? 'View list ▼' : 'Tap to expand ▼'}
            </Text>
          </View>
        </TouchableOpacity>
      );
    }

    return (
      <View style={[styles.chalkboardFrame, !isDesktop && styles.chalkboardFrameMobile]}>
        <View style={[styles.chalkboardSurface, !isDesktop && styles.chalkboardSurfaceMobile]}>
          <View style={styles.chalkHeaderRow}>
            <Text style={[styles.chalkTitle, !isDesktop && styles.chalkTitleMobile]}>
              Admin & Principal Desk
            </Text>
            {!isDesktop && (
              <TouchableOpacity
                style={styles.collapseToggleBtn}
                onPress={() => setManualChalkboardCollapsed(true)}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.collapseToggleText}>Minimize ▲</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Chalk squiggly underline */}
          {Platform.OS === 'web' ? (
            <svg
              width="145"
              height="8"
              viewBox="0 0 145 8"
              fill="none"
              style={{ marginTop: 2, marginBottom: 14 }}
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

          <Text style={[styles.chalkSectionHeader, !isDesktop && styles.chalkSectionHeaderMobile]}>
            Central Governance Checklist:
          </Text>

          <View style={styles.checkRow}>
            <View style={styles.chalkCheckbox}>
              <Ionicons name="shield-checkmark" size={13} color="#FCE794" />
            </View>
            <Text style={[styles.checkText, !isDesktop && styles.checkTextMobile]}>
              College-wide attendance audits
            </Text>
          </View>

          <View style={styles.checkRow}>
            <View style={styles.chalkCheckbox}>
              <Ionicons name="people" size={13} color="#FCE794" />
            </View>
            <Text style={[styles.checkText, !isDesktop && styles.checkTextMobile]}>
              Department delegation & HOD rules
            </Text>
          </View>

          <View style={styles.checkRow}>
            <View style={styles.chalkCheckbox}>
              <Ionicons name="server" size={13} color="#FCE794" />
            </View>
            <Text style={[styles.checkText, !isDesktop && styles.checkTextMobile]}>
              Offline database sync & health
            </Text>
          </View>

          <Text style={[styles.chalkFooterNote, !isDesktop && styles.chalkFooterNoteMobile]}>
            Master governance credentials required.
          </Text>
        </View>

        {/* Wooden Chalk Ledge */}
        <View style={styles.chalkLedge}>
          <View style={styles.chalkPieceSmall} />
          <View style={styles.chalkPieceMedium} />
        </View>
      </View>
    );
  };

  // Login Form
  const renderLoginForm = () => (
    <View style={[styles.formContainer, !isDesktop && styles.formContainerMobile]}>
      {/* Brand & Security Badge */}
      <View style={styles.brandRow}>
        <View style={styles.brandDot} />
        <Text style={styles.brandName}>Campus ERP</Text>
        <View style={styles.adminBadge}>
          <Text style={styles.adminBadgeText}>SUPERADMIN</Text>
        </View>
      </View>

      {/* Headline */}
      <Text style={[styles.welcomeTitle, !isDesktop && styles.welcomeTitleMobile]}>
        Master control.
      </Text>
      <Text style={styles.welcomeSubtitle}>
        Institutional Central Governance & Master ERP Control System.
      </Text>

      {/* Error Alert */}
      {formError && (
        <View style={styles.errorAlert}>
          <Ionicons name="alert-circle" size={18} color="#B91C1C" />
          <Text style={styles.errorText}>{formError}</Text>
        </View>
      )}

      {/* Field 1: Administrator ID */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Super Administrator ID or Master Email</Text>
        <TextInput
          style={[
            styles.textInput,
            adminIdFocused && styles.textInputFocused,
          ]}
          placeholder="e.g. SUPER001 or admin@college.edu"
          placeholderTextColor="#A1A1AA"
          value={adminId}
          onChangeText={(val) => {
            setAdminId(val);
            if (formError) setFormError(null);
          }}
          onFocus={handleAdminIdFocus}
          onBlur={() => setAdminIdFocused(false)}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          onSubmitEditing={() => passwordInputRef.current?.focus()}
          blurOnSubmit={false}
          autoComplete="username"
          textContentType="username"
        />
      </View>

      {/* Field 2: Password */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Master Administrator Password</Text>
        <View style={styles.passwordWrapper}>
          <TextInput
            ref={passwordInputRef}
            style={[
              styles.textInput,
              styles.passwordInput,
              passwordFocused && styles.textInputFocused,
            ]}
            placeholder="Enter security password"
            placeholderTextColor="#A1A1AA"
            value={password}
            onChangeText={(val) => {
              setPassword(val);
              if (formError) setFormError(null);
            }}
            onFocus={handlePasswordFocus}
            onBlur={() => setPasswordFocused(false)}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => handleSuperAdminLogin()}
          />
          <TouchableOpacity
            style={styles.eyeToggleBtn}
            onPress={() => setShowPassword(!showPassword)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color="#71717A"
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* 1-Click Instant Demo Login (without leaking plain password on screen) */}
      <TouchableOpacity
        style={styles.quickFillBtn}
        onPress={handleInstantDemoLogin}
        activeOpacity={0.8}
      >
        <Ionicons name="flash" size={15} color="#B45309" />
        <Text style={styles.quickFillText}>
          Instant 1-Click Login (Super Admin Demo)
        </Text>
      </TouchableOpacity>

      {/* Primary Submit Button */}
      <TouchableOpacity
        style={[styles.signInBtn, loading && styles.signInBtnDisabled]}
        onPress={() => handleSuperAdminLogin()}
        disabled={loading}
        activeOpacity={0.88}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <View style={styles.signInBtnContent}>
            <Ionicons name="shield-checkmark" size={17} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.signInBtnText}>Authenticate & Open Command Center</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Back to Faculty Portal */}
      <View style={styles.backRow}>
        <TouchableOpacity
          style={styles.backLinkBtn}
          onPress={handleBackToFaculty}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={15} color="#0D5C52" />
          <Text style={styles.backLinkText}>
            Return to Faculty / Staff Login (URL: /)
          </Text>
        </TouchableOpacity>
      </View>

      {/* Security watermark */}
      <View style={styles.securityNotice}>
        <Ionicons name="lock-closed" size={13} color="#94A3B8" />
        <Text style={styles.securityNoticeText}>
          Direct URL Endpoint: /superadmin • Institutional Access Only
        </Text>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.root}
    >
      {isDesktop ? (
        /* Desktop Two-Column Layout */
        <View style={styles.desktopContainer}>
          <View style={styles.desktopLeftCol}>{renderChalkboard()}</View>
          <View style={styles.desktopRightCol}>{renderLoginForm()}</View>
        </View>
      ) : (
        /* Mobile Vertical Responsive Layout */
        <ScrollView
          ref={scrollViewRef}
          style={styles.mobileContainer}
          contentContainerStyle={[
            styles.mobileScrollContent,
            { paddingBottom: (keyboardVisible ? 260 : 36) + bottomInset },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {renderChalkboard()}
          {renderLoginForm()}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F7F4EE', // Warm vintage ecru / cream background
  },

  /* Desktop Two-Column Layout */
  desktopContainer: {
    flex: 1,
    flexDirection: 'row',
    width: '100%',
    height: '100%',
  },
  desktopLeftCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    borderRightWidth: 1,
    borderRightColor: '#EBE5D9',
  },
  desktopRightCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },

  /* Mobile Layout */
  mobileContainer: {
    flex: 1,
    backgroundColor: '#F7F4EE',
  },
  mobileScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    alignItems: 'center',
  },

  /* Chalkboard Collapsed Mobile Bar */
  chalkboardCollapsedBar: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#8B5A33', // Rich warm wood frame
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: '#734622',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#1E293B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  collapsedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  collapsedTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FCE794',
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    letterSpacing: 0.2,
  },
  collapsedBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(252, 231, 148, 0.3)',
  },
  collapsedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FCE794',
  },

  /* Chalkboard Wooden Frame */
  chalkboardFrame: {
    width: '100%',
    maxWidth: 440,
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
    maxWidth: '100%',
    padding: 6,
    marginBottom: 16,
    borderRadius: 10,
  },
  chalkHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  collapseToggleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  collapseToggleText: {
    fontSize: 11,
    color: '#FCE794',
    fontWeight: '600',
  },

  /* Chalkboard Dark Green Slate Surface */
  chalkboardSurface: {
    backgroundColor: '#1E3A2F', // Deep chalkboard forest green
    borderRadius: 8,
    paddingHorizontal: 28,
    paddingTop: 28,
    paddingBottom: 36,
    borderWidth: 1,
    borderColor: '#172E25',
    minHeight: 460,
  },
  chalkboardSurfaceMobile: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 16,
    minHeight: 260,
  },

  /* Chalkboard Handwriting Text Styles */
  chalkTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#FCE794', // Warm chalk yellow
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    letterSpacing: 0.5,
  },
  chalkTitleMobile: {
    fontSize: 20,
  },
  nativeSquiggle: {
    width: 140,
    height: 2.5,
    backgroundColor: '#FCE794',
    borderRadius: 2,
    marginTop: 4,
    marginBottom: 14,
  },
  chalkSectionHeader: {
    fontSize: 17.5,
    fontWeight: '600',
    color: '#FCE794',
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    marginBottom: 16,
    marginTop: 4,
  },
  chalkSectionHeaderMobile: {
    fontSize: 15,
    marginBottom: 10,
  },

  /* Checklist Items */
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  chalkCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#FCE794',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    backgroundColor: 'rgba(252, 231, 148, 0.08)',
  },
  checkText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    letterSpacing: 0.2,
  },
  checkTextMobile: {
    fontSize: 13.5,
  },
  chalkFooterNote: {
    fontSize: 15.5,
    color: '#FCE794',
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    marginTop: 22,
    fontStyle: 'italic',
  },
  chalkFooterNoteMobile: {
    fontSize: 13.5,
    marginTop: 14,
  },

  /* Wooden Chalk Ledge at Bottom */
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

  /* Form Container */
  formContainer: {
    width: '100%',
    maxWidth: 420,
    paddingHorizontal: 12,
  },
  formContainerMobile: {
    maxWidth: 440,
    paddingHorizontal: 4,
  },

  /* Brand Row */
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  brandDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#E5A23C', // Warm golden amber dot
    marginRight: 8,
  },
  brandName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1C1917',
    letterSpacing: -0.2,
    marginRight: 10,
  },
  adminBadge: {
    backgroundColor: '#F3E8FF',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D8B4FE',
  },
  adminBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#7E22CE',
    letterSpacing: 0.5,
  },

  /* Heading & Subtitle */
  welcomeTitle: {
    fontSize: 34,
    fontWeight: '800',
    color: '#18181B',
    fontFamily: Platform.select({
      web: "'Playfair Display', Georgia, serif",
      default: 'serif',
    }),
    letterSpacing: -0.6,
    marginBottom: 6,
  },
  welcomeTitleMobile: {
    fontSize: 27,
  },
  welcomeSubtitle: {
    fontSize: 13.5,
    color: '#71717A',
    fontWeight: '400',
    marginBottom: 20,
  },

  /* Error Alert */
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 18,
    gap: 8,
  },
  errorText: {
    fontSize: 12.5,
    color: '#B91C1C',
    fontWeight: '600',
    flex: 1,
  },

  /* Input Fields */
  inputGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#27272A',
    marginBottom: 6,
  },
  textInput: {
    width: '100%',
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E4E4E7',
    borderRadius: 9,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#18181B',
    fontWeight: '500',
  },
  textInputFocused: {
    borderColor: '#E5A23C', // Warm golden focus highlight
    backgroundColor: '#FFFFFF',
    shadowColor: '#E5A23C',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 2,
  },
  passwordWrapper: {
    position: 'relative',
    width: '100%',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 46,
  },
  eyeToggleBtn: {
    position: 'absolute',
    right: 14,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },

  /* Quick Demo Login Button */
  quickFillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
    gap: 6,
  },
  quickFillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },

  /* Submit Button */
  signInBtn: {
    width: '100%',
    height: 50,
    backgroundColor: '#0D5C52', // Dark pine forest green button
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0D5C52',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 18,
  },
  signInBtnDisabled: {
    opacity: 0.65,
  },
  signInBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },

  /* Navigation Footer */
  backRow: {
    alignItems: 'center',
    marginBottom: 14,
  },
  backLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  backLinkText: {
    fontSize: 13,
    color: '#0D5C52',
    fontWeight: '600',
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
  },
  securityNoticeText: {
    fontSize: 11,
    color: '#A1A1AA',
    fontWeight: '500',
  },
});
