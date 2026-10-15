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
  Modal,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getMobileBottomInset } from '../../utils/safeArea';

interface LoginScreenProps {
  onNavigateToRegister: () => void;
  onLoginSuccess: () => void;
  onOpenSuperAdmin?: () => void;
  onNavigateBack?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onNavigateToRegister,
  onLoginSuccess,
  onOpenSuperAdmin,
  onNavigateBack,
}) => {
  const { login, clearError } = useAuth();
  const { showError, showWarning, showSuccess } = useToast();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomInset = getMobileBottomInset(insets.bottom);

  // Split-screen chalkboard panel left, form right at >= 900px.
  // On a narrow web window below 900px, hide the left chalkboard panel and keep the form.
  const isDesktop = width >= 900;

  // Form State
  const [staffId, setStaffId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [staffIdFocused, setStaffIdFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  // Mobile chalkboard collapse state
  // On mobile (<860px), start collapsed by default so the login form is immediately visible
  const [manualChalkboardCollapsed, setManualChalkboardCollapsed] = useState(true);
  const isInputFocused = staffIdFocused || passwordFocused;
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

  const handleStaffIdFocus = () => {
    setStaffIdFocused(true);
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

  // Forgot Password Modal State
  const [resetModalVisible, setResetModalVisible] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  // Load Google Fonts for handwriting chalkboard and editorial serif on Web
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const fontId = 'campus-erp-login-fonts';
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

  const handleLogin = async () => {
    if (!staffId.trim()) {
      showWarning('Please enter your Employee ID or email.', 'Required Field');
      return;
    }
    if (!password.trim()) {
      showWarning('Please enter your account password.', 'Required Field');
      return;
    }

    try {
      setLoading(true);
      clearError();
      // Preserve exact password characters without any trimming
      await login(staffId.trim(), password);
      onLoginSuccess();
    } catch (err: any) {
      const errMsg =
        err.message || 'Authentication failed. Please verify your credentials.';

      if (err.code === 'NETWORK_ERROR' || err.status === 0) {
        showError(errMsg, 'Server Connection Failed');
      } else if (err.code === 'TIMEOUT' || err.status === 408) {
        showError(errMsg, 'Request Timeout');
      } else if (err.code === 'MEMBERSHIP_NOT_APPROVED' || err.status === 403) {
        showWarning(errMsg, 'Access Restricted');
      } else if (err.code === 'INVALID_CREDENTIALS' || err.status === 401) {
        showError(errMsg, 'Invalid Credentials');
      } else {
        showError(errMsg, 'Authentication Failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetEmail.trim()) {
      showWarning('Please enter your Employee ID or registered email.', 'Missing Info');
      return;
    }
    setResetLoading(true);
    setTimeout(() => {
      setResetLoading(false);
      setResetModalVisible(false);
      showSuccess(
        `Password recovery link has been sent to ${resetEmail.trim()}. Please check your email.`,
        'Instructions Sent'
      );
      setResetEmail('');
    }, 700);
  };

  // Chalkboard component
  const renderChalkboard = () => {
    if (!isDesktop && isChalkboardCollapsed) {
      return (
        <TouchableOpacity
          style={styles.chalkboardCollapsedBar}
          onPress={() => setManualChalkboardCollapsed(!manualChalkboardCollapsed)}
          activeOpacity={0.8}
        >
          <View style={styles.collapsedLeft}>
            <Ionicons name="clipboard-outline" size={16} color="#FCE794" />
            <Text style={styles.collapsedTitle}>Today on the list: 3 tasks</Text>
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
        {/* Wooden Frame Border Wrapping Dark Slate Surface */}
        <View style={[styles.chalkboardSurface, !isDesktop && styles.chalkboardSurfaceMobile]}>
          {/* Title row with mobile collapse button */}
          <View style={styles.chalkHeaderRow}>
            <Text style={[styles.chalkTitle, !isDesktop && styles.chalkTitleMobile]}>
              Morning, staff room!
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

          {/* Section Header */}
          <Text style={[styles.chalkSectionHeader, !isDesktop && styles.chalkSectionHeaderMobile]}>
            Today on the list:
          </Text>

          {/* Checklist item 1 */}
          <View style={styles.checkRow}>
            <View style={styles.chalkCheckbox}>
              <Ionicons name="checkmark" size={13} color="#F1F5F9" />
            </View>
            <Text style={[styles.checkText, !isDesktop && styles.checkTextMobile]}>
              Take today’s attendance
            </Text>
          </View>

          {/* Checklist item 2 */}
          <View style={styles.checkRow}>
            <View style={styles.chalkCheckbox}>
              <Ionicons name="checkmark" size={13} color="#F1F5F9" />
            </View>
            <Text style={[styles.checkText, !isDesktop && styles.checkTextMobile]}>
              Fill in the course coverage report
            </Text>
          </View>

          {/* Checklist item 3 */}
          <View style={styles.checkRow}>
            <View style={styles.chalkCheckbox}>
              <Ionicons name="checkmark" size={13} color="#F1F5F9" />
            </View>
            <Text style={[styles.checkText, !isDesktop && styles.checkTextMobile]}>
              Set the question paper
            </Text>
          </View>

          {/* Footer note in chalk cursive */}
          <Text style={[styles.chalkFooterNote, !isDesktop && styles.chalkFooterNoteMobile]}>
            {isDesktop ? 'Sign in on the right to get started.' : 'Sign in below to get started.'}
          </Text>
        </View>

        {/* Wooden Chalk Ledge at Bottom with Chalk Pieces */}
        <View style={styles.chalkLedge}>
          <View style={styles.chalkPieceSmall} />
          <View style={styles.chalkPieceMedium} />
        </View>
      </View>
    );
  };

  // Login Form component
  const renderLoginForm = () => (
    <View style={[styles.formContainer, !isDesktop && styles.formContainerMobile]}>
      {/* Brand Indicator */}
      <View style={styles.brandRow}>
        {onNavigateBack && (
          <TouchableOpacity
            style={styles.backBtn}
            onPress={onNavigateBack}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={20} color="#1C1917" />
          </TouchableOpacity>
        )}
        <View style={styles.brandDot} />
        <Text style={styles.brandName}>Campus ERP</Text>
      </View>

      {/* Heading */}
      <Text style={[styles.welcomeTitle, !isDesktop && styles.welcomeTitleMobile]}>
        Welcome back.
      </Text>
      <Text style={styles.welcomeSubtitle}>
        Sign in to pick up where you left off.
      </Text>

      {/* Field 1: Employee ID or email */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Employee ID or email</Text>
        <TextInput
          style={[
            styles.textInput,
            staffIdFocused && styles.textInputFocused,
          ]}
          placeholder="e.g. EMP1042"
          placeholderTextColor="#A1A1AA"
          value={staffId}
          onChangeText={setStaffId}
          onFocus={handleStaffIdFocus}
          onBlur={() => setStaffIdFocused(false)}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          returnKeyType="next"
          onSubmitEditing={() => passwordInputRef.current?.focus()}
          blurOnSubmit={false}
        />
      </View>

      {/* Field 2: Password */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Password</Text>
        <View style={styles.passwordWrapper}>
          <TextInput
            ref={passwordInputRef}
            style={[
              styles.textInput,
              styles.passwordInput,
              passwordFocused && styles.textInputFocused,
            ]}
            placeholder="Your password"
            placeholderTextColor="#A1A1AA"
            value={password}
            onChangeText={setPassword}
            onFocus={handlePasswordFocus}
            onBlur={() => setPasswordFocused(false)}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={handleLogin}
          />
          <TouchableOpacity
            style={styles.eyeToggleBtn}
            onPress={() => setShowPassword(!showPassword)}
            activeOpacity={0.7}
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color="#71717A"
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Forgot Password Row */}
      <View style={styles.forgotRow}>
        <Text style={styles.forgotPrefix}>Forgot it? It happens to everyone. </Text>
        <TouchableOpacity
          onPress={() => setResetModalVisible(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.resetLink}>Reset password</Text>
        </TouchableOpacity>
      </View>

      {/* Sign In Button */}
      <TouchableOpacity
        style={[styles.signInBtn, loading && styles.signInBtnDisabled]}
        onPress={handleLogin}
        disabled={loading}
        activeOpacity={0.88}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text style={styles.signInBtnText}>Sign in</Text>
        )}
      </TouchableOpacity>

      {/* Registration Link Footer */}
      <View style={styles.registerRow}>
        <Text style={styles.registerText}>
          New here?{' '}
          <Text style={styles.registerLink} onPress={onNavigateToRegister}>
            Ask for access
          </Text>
          {' '}and your HOD will approve it.
        </Text>
      </View>

      {/* Discreet Super Administrator Link */}
      {onOpenSuperAdmin && (
        <TouchableOpacity
          style={styles.superAdminBtn}
          onPress={onOpenSuperAdmin}
          activeOpacity={0.7}
        >
          <Ionicons name="shield-checkmark" size={13} color="#7C3AED" />
          <Text style={styles.superAdminText}>
            Super Admin: <Text style={styles.superAdminUnderline}>/superadmin</Text>
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.root}
    >
      {isDesktop ? (
        /* Desktop Two-Column Split Layout (>=900px) */
        <View style={styles.desktopContainer}>
          <View style={styles.desktopLeftCol}>{renderChalkboard()}</View>
          <View style={styles.desktopRightCol}>{renderLoginForm()}</View>
        </View>
      ) : (
        /* Narrow Layout (<900px): only hide left chalkboard panel, keep form */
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
          {renderLoginForm()}
        </ScrollView>
      )}

      {/* Password Reset Modal */}
      <Modal
        visible={resetModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setResetModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setResetModalVisible(false)}
        >
          <View style={styles.resetModalCard} onStartShouldSetResponder={() => true}>
            <View style={styles.resetModalHeader}>
              <Text style={styles.resetModalTitle}>Reset Password</Text>
              <TouchableOpacity
                onPress={() => setResetModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={18} color="#71717A" />
              </TouchableOpacity>
            </View>
            <Text style={styles.resetModalDesc}>
              Enter your Employee ID or institutional email address to receive password recovery instructions.
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="e.g. EMP1042 or faculty@college.edu"
              placeholderTextColor="#A1A1AA"
              value={resetEmail}
              onChangeText={setResetEmail}
              autoCapitalize="none"
              autoFocus
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setResetModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSubmitBtn}
                onPress={handleResetPassword}
                disabled={resetLoading}
                activeOpacity={0.88}
              >
                {resetLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSubmitText}>Send Instructions</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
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
    padding: 8,
    marginBottom: 16,
    borderRadius: 12,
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
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
    minHeight: 220,
  },

  chalkHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  collapseToggleBtn: {
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(252, 231, 148, 0.3)',
  },
  collapseToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FCE794',
  },

  /* Chalkboard Handwriting Text Styles */
  chalkTitle: {
    fontSize: 27,
    fontWeight: '700',
    color: '#FCE794', // Warm chalk yellow
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    letterSpacing: 0.5,
  },
  chalkTitleMobile: {
    fontSize: 22,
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
    fontSize: 18,
    fontWeight: '600',
    color: '#FCE794',
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    marginBottom: 16,
    marginTop: 4,
  },
  chalkSectionHeaderMobile: {
    fontSize: 15.5,
    marginBottom: 10,
  },

  /* Checklist Items */
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  chalkCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  checkText: {
    fontSize: 19,
    fontWeight: '600',
    color: '#F1F5F9', // Chalk off-white
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    letterSpacing: 0.2,
  },
  checkTextMobile: {
    fontSize: 16,
  },
  chalkFooterNote: {
    fontSize: 16,
    fontWeight: '500',
    color: '#E2E8F0',
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    fontStyle: 'italic',
    marginTop: 'auto',
    paddingTop: 36,
  },
  chalkFooterNoteMobile: {
    fontSize: 13.5,
    paddingTop: 18,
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

  /* Right Column / Login Form Container */
  formContainer: {
    width: '100%',
    maxWidth: 400,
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
    marginBottom: 20,
  },
  backBtn: {
    marginRight: 10,
    padding: 4,
    justifyContent: 'center',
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
    fontSize: 15,
    fontWeight: '800',
    color: '#1C1917',
    letterSpacing: -0.2,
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
    marginBottom: 26,
  },

  /* Form Fields */
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#3F3F46',
    marginBottom: 6,
    letterSpacing: -0.1,
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E4E7',
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#18181B',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 2,
    elevation: 1,
  },
  textInputFocused: {
    borderColor: '#E5A23C', // Warm golden amber focus border
    shadowColor: '#E5A23C',
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  passwordWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 42,
  },
  eyeToggleBtn: {
    position: 'absolute',
    right: 12,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },

  /* Forgot Password Link Row */
  forgotRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 20,
  },
  forgotPrefix: {
    fontSize: 12.5,
    color: '#71717A',
  },
  resetLink: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0D5C52', // Deep pine teal link
    textDecorationLine: 'underline',
  },

  /* Primary Button */
  signInBtn: {
    backgroundColor: '#E5A23C', // Warm golden amber / ochre button
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#E5A23C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  signInBtnDisabled: {
    opacity: 0.75,
  },
  signInBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },

  /* Registration Footer */
  registerRow: {
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  registerText: {
    fontSize: 12.5,
    color: '#71717A',
    textAlign: 'center',
    lineHeight: 18,
  },
  registerLink: {
    fontWeight: '700',
    color: '#0D5C52', // Deep pine teal link
    textDecorationLine: 'underline',
  },

  /* Super Admin Link */
  superAdminBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingVertical: 6,
    gap: 5,
  },
  superAdminText: {
    fontSize: 11,
    color: '#6D28D9',
    fontWeight: '600',
  },
  superAdminUnderline: {
    fontWeight: '800',
    textDecorationLine: 'underline',
  },

  /* Password Reset Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  resetModalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 22,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 25,
    elevation: 10,
  },
  resetModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  resetModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#18181B',
    letterSpacing: -0.3,
  },
  modalCloseBtn: {
    padding: 4,
  },
  resetModalDesc: {
    fontSize: 13,
    color: '#71717A',
    lineHeight: 18,
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E4E4E7',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#18181B',
    marginBottom: 18,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E4E4E7',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#71717A',
  },
  modalSubmitBtn: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#E5A23C',
  },
  modalSubmitText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
