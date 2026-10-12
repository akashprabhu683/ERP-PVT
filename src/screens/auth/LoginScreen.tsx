import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { PageContainer } from '../../components/common/PageContainer';

interface LoginScreenProps {
  onNavigateToRegister: () => void;
  onLoginSuccess: () => void;
  onOpenSuperAdmin?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onNavigateToRegister,
  onLoginSuccess,
  onOpenSuperAdmin,
}) => {
  const { login, error, clearError } = useAuth();
  const [staffId, setStaffId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!staffId) {
      setFormError('Please enter your institutional Staff ID or Email address.');
      return;
    }

    if (staffId.includes('@') && /\s/.test(staffId)) {
      setFormError('Email address must not contain leading, trailing, or internal whitespace.');
      return;
    }

    if (!password) {
      setFormError('Please enter your account password.');
      return;
    }

    try {
      setLoading(true);
      setFormError(null);
      clearError();
      // Preserve exact password characters without any trimming
      await login(staffId.trim(), password);
      onLoginSuccess();
    } catch (err: any) {
      setFormError(err.message || 'Authentication failed. Please verify your Staff ID and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer maxWidth={480}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ width: '100%' }}
      >
        {/* Institutional Branding Header */}
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="school" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.title}>Campus ERP Portal</Text>
          <Text style={styles.subtitle}>Institutional Faculty & Administration Access</Text>
        </View>

        {/* Login Form Card */}
        <Card style={styles.formCard}>
          {formError || error ? (
            <View style={styles.errorAlert}>
              <Ionicons name="alert-circle" size={18} color={Colors.absentDark} />
              <Text style={styles.errorText}>{formError || error}</Text>
            </View>
          ) : null}

          <Input
            label="Staff ID / Official Email"
            placeholder="e.g. HOD001, CC001, FAC001, ADM001"
            value={staffId}
            onChangeText={(val) => {
              setStaffId(val);
              if (formError) setFormError(null);
            }}
            autoCapitalize="none"
            icon="person-outline"
            required
          />

          <Input
            label="Account Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={(val) => {
              setPassword(val);
              if (formError) setFormError(null);
            }}
            secureTextEntry
            icon="lock-closed-outline"
            required
          />

          <Button
            title={loading ? 'Authenticating...' : 'Sign In to Portal'}
            onPress={handleLogin}
            loading={loading}
            variant="primary"
            size="lg"
            icon="log-in-outline"
            style={{ marginTop: 8 }}
          />

          <View style={styles.registerRow}>
            <Text style={styles.registerLabel}>
              New faculty or department member?{' '}
              <Text style={styles.registerLink} onPress={onNavigateToRegister}>
                Register Account
              </Text>
            </Text>
          </View>

          {onOpenSuperAdmin && (
            <TouchableOpacity
              style={styles.superAdminPortalBtn}
              onPress={onOpenSuperAdmin}
              activeOpacity={0.7}
            >
              <Ionicons name="shield-checkmark" size={14} color="#7C3AED" />
              <Text style={styles.superAdminPortalText}>
                Super Administrator Portal URL: <Text style={styles.urlBold}>/superadmin</Text>
              </Text>
            </TouchableOpacity>
          )}
        </Card>

        {/* Security & Access Notice */}
        <View style={styles.securityNotice}>
          <Ionicons name="shield-checkmark-outline" size={15} color={Colors.textMuted} />
          <Text style={styles.securityNoticeText}>
            Authorized Institutional Access Only • Protected by Enterprise ERP Security
          </Text>
        </View>
      </KeyboardAvoidingView>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 10,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: Colors.primaryBorder,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  formCard: {
    padding: 24,
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    color: Colors.absentDark,
    fontWeight: '600',
    flex: 1,
  },
  registerRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  registerLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  registerLink: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
  },
  superAdminPortalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#DDD6FE',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 14,
    gap: 6,
  },
  superAdminPortalText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6D28D9',
  },
  urlBold: {
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 24,
    paddingHorizontal: 16,
  },
  securityNoticeText: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
