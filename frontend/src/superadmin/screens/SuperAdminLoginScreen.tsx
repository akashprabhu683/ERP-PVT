import React, { useState, useEffect } from 'react';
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

  // Form State — prefilled with standard test credentials
  const [adminId, setAdminId] = useState('SUPER001');
  const [password, setPassword] = useState('SuperAdmin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [adminIdFocused, setAdminIdFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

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
      const isSuperAdmin = user.role === 'SUPERADMIN' || user.staffId === 'SUPER001' || user.email === 'superadmin@college.edu';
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
  const renderChalkboard = () => (
    <View style={[styles.chalkboardFrame, !isDesktop && styles.chalkboardFrameMobile]}>
      <View style={[styles.chalkboardSurface, !isDesktop && styles.chalkboardSurfaceMobile]}>
        <Text style={[styles.chalkTitle, !isDesktop && styles.chalkTitleMobile]}>
          Admin & Principal Desk
        </Text>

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
          onFocus={() => setAdminIdFocused(true)}
          onBlur={() => setAdminIdFocused(false)}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      {/* Field 2: Password */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Master Administrator Password</Text>
        <View style={styles.passwordWrapper}>
          <TextInput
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
            onFocus={() => setPasswordFocused(true)}
            onBlur={() => setPasswordFocused(false)}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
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

      {/* 1-Click Instant Demo Login */}
      <TouchableOpacity
        style={styles.quickFillBtn}
        onPress={handleInstantDemoLogin}
        activeOpacity={0.8}
      >
        <Ionicons name="flash" size={15} color="#B45309" />
        <Text style={styles.quickFillText}>
          Instant 1-Click Login (SUPER001 / SuperAdmin@123)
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
          style={styles.mobileContainer}
          contentContainerStyle={[
            styles.mobileScrollContent,
            { paddingBottom: 32 + bottomInset },
          ]}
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
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  checkText: {
    fontSize: 18.5,
    fontWeight: '600',
    color: '#F1F5F9', // Chalk off-white
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    letterSpacing: 0.2,
  },
  checkTextMobile: {
    fontSize: 15,
  },
  chalkFooterNote: {
    fontSize: 15.5,
    fontWeight: '500',
    color: '#E2E8F0',
    fontFamily: Platform.select({ web: "'Caveat', 'Patrick Hand', cursive", default: 'cursive' }),
    fontStyle: 'italic',
    marginTop: 'auto',
    paddingTop: 36,
  },
  chalkFooterNoteMobile: {
    fontSize: 13,
    paddingTop: 16,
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
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 16,
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    color: '#B91C1C',
    fontWeight: '600',
  },

  /* Form Fields */
  inputGroup: {
    marginBottom: 14,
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
    borderColor: '#E5A23C',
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

  /* 1-Click Demo Login */
  quickFillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#F59E0B',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginTop: 4,
    marginBottom: 14,
    gap: 6,
  },
  quickFillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },

  /* Primary Button */
  signInBtn: {
    backgroundColor: '#E5A23C', // Warm golden amber button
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
  signInBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },

  /* Back Link */
  backRow: {
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  backLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D5C52',
    textDecorationLine: 'underline',
  },

  /* Security Watermark */
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 18,
  },
  securityNoticeText: {
    fontSize: 11,
    color: '#71717A',
    textAlign: 'center',
  },
});
