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
import { Badge } from '../../components/common/Badge';
import { PageContainer } from '../../components/common/PageContainer';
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
  const [adminId, setAdminId] = useState('SUPER001');
  const [password, setPassword] = useState('SuperAdmin@123');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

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
      if (user.role !== 'SUPERADMIN') {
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

  return (
    <PageContainer maxWidth={480}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ width: '100%' }}
      >
        {/* Security Shield & Header */}
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="shield-checkmark" size={34} color="#3B82F6" />
          </View>
          <View style={styles.badgeRow}>
            <Badge label="DEDICATED ADMIN URL" variant="primary" size="sm" />
            <Badge label="/superadmin" variant="purple" size="sm" />
          </View>
          <Text style={styles.title}>Super Admin Command Portal</Text>
          <Text style={styles.subtitle}>
            Institutional Central Governance • Master ERP Control System
          </Text>
        </View>

        {/* Login Card */}
        <Card style={styles.formCard}>
          {formError && (
            <View style={styles.errorAlert}>
              <Ionicons name="alert-circle" size={18} color={Colors.absentDark} />
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          )}

          <Input
            label="Super Administrator ID / Master Email"
            placeholder="e.g. SUPER001 or superadmin@college.edu"
            value={adminId}
            onChangeText={(val) => {
              setAdminId(val);
              if (formError) setFormError(null);
            }}
            autoCapitalize="none"
            icon="key-outline"
            required
          />

          <Input
            label="Master Administrator Password"
            placeholder="Enter your security password"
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
            title={loading ? 'Verifying Credentials...' : 'Authenticate & Open Command Center'}
            onPress={() => handleSuperAdminLogin()}
            loading={loading}
            variant="primary"
            size="lg"
            icon="shield-outline"
            style={{ marginTop: 8 }}
          />

          {/* Quick 1-Click Fill Button for testing */}
          <TouchableOpacity
            style={styles.quickFillBtn}
            onPress={handleInstantDemoLogin}
            activeOpacity={0.7}
          >
            <Ionicons name="flash" size={16} color="#D97706" />
            <Text style={styles.quickFillText}>
              Instant 1-Click Super Admin Login (SUPER001 / SuperAdmin@123)
            </Text>
          </TouchableOpacity>

          {/* Back to normal portal link */}
          <View style={styles.backRow}>
            <TouchableOpacity
              style={styles.backLinkBtn}
              onPress={handleBackToFaculty}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={15} color={Colors.primary} />
              <Text style={styles.backLinkText}>Return to Faculty / Staff Login (URL: /)</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Security watermark */}
        <View style={styles.securityNotice}>
          <Ionicons name="lock-closed" size={14} color={Colors.textMuted} />
          <Text style={styles.securityNoticeText}>
            Super Admin Access Point • Direct URL Endpoint: /superadmin
          </Text>
        </View>
      </KeyboardAvoidingView>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  formCard: {
    padding: 24,
    width: '100%',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#3B82F6',
    backgroundColor: Colors.surface,
    gap: 6,
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    color: Colors.absentDark,
    fontWeight: '600',
    flex: 1,
  },
  quickFillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 12,
    gap: 6,
  },
  quickFillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
    textAlign: 'center',
  },
  backRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  backLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 20,
    paddingHorizontal: 16,
  },
  securityNoticeText: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
