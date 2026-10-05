import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { PageContainer } from '../../components/common/PageContainer';
import { Badge } from '../../components/common/Badge';
import { isBackendEnabled } from '../../services/api/client';

interface LoginScreenProps {
  onNavigateToRegister: () => void;
  onLoginSuccess: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onNavigateToRegister,
  onLoginSuccess,
}) => {
  const { login, error, clearError } = useAuth();
  const [staffId, setStaffId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleLogin = async (idToUse?: string) => {
    const targetId = idToUse || staffId;
    if (!targetId.trim()) {
      setFormError('Please enter your Staff ID or Registration Number.');
      return;
    }

    try {
      setLoading(true);
      setFormError(null);
      clearError();
      await login(targetId, password || 'password123');
      onLoginSuccess();
    } catch (err: any) {
      setFormError(err.message || 'Authentication failed. Please verify Staff ID.');
    } finally {
      setLoading(false);
    }
  };

  const quickDemoAccounts = [
    {
      staffId: 'ADM001',
      title: 'Principal / Admin',
      subtitle: 'Dr. R. Sundararajan • College-wide Read-only',
      badge: 'Principal',
      badgeVariant: 'primary' as const,
      icon: 'shield-checkmark',
    },
    {
      staffId: 'HOD001',
      title: 'HOD (Dept of CSE)',
      subtitle: 'Dr. K. Meenakshi • Department Oversight & Approvals',
      badge: 'HOD',
      badgeVariant: 'purple' as const,
      icon: 'business',
    },
    {
      staffId: 'FAC001',
      title: 'Regular Faculty',
      subtitle: 'Prof. S. Arun Kumar • Teaching Assignments',
      badge: 'Faculty',
      badgeVariant: 'info' as const,
      icon: 'person',
    },
    {
      staffId: 'CC001',
      title: 'Class Coordinator (CC)',
      subtitle: 'Prof. Punitha • Assigned: III CSE A (Oversight & Approvals)',
      badge: 'CC',
      badgeVariant: 'success' as const,
      icon: 'clipboard',
    },
    {
      staffId: 'PEND001',
      title: 'Pending Registration',
      subtitle: 'Dr. M. Vignesh • Awaiting HOD Approval',
      badge: 'Pending',
      badgeVariant: 'warning' as const,
      icon: 'time',
    },
  ];

  return (
    <PageContainer maxWidth={480}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <Ionicons name="school-outline" size={32} color={Colors.primary} />
        </View>
        <Text style={styles.title}>College ERP Portal</Text>
        <Text style={styles.subtitle}>Sign in with your institutional Staff ID</Text>
      </View>

      <Card style={styles.formCard}>
        {formError || error ? (
          <View style={styles.errorAlert}>
            <Ionicons name="alert-circle" size={18} color={Colors.absentDark} />
            <Text style={styles.errorText}>{formError || error}</Text>
          </View>
        ) : null}

        <Input
          label="Staff ID / Faculty Reg No"
          placeholder="e.g. ADM001, HOD001, FAC001, CC001"
          value={staffId}
          onChangeText={(val) => {
            setStaffId(val);
            if (formError) setFormError(null);
          }}
          autoCapitalize="characters"
          icon="id-card-outline"
          required
        />

        <Input
          label="Password"
          placeholder="Enter password (mock: any)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          icon="lock-closed-outline"
          helperText="Mock mode: any password is accepted"
        />

        <Button
          title={loading ? 'Signing in...' : 'Sign In'}
          onPress={() => handleLogin()}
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
      </Card>

      {/* QUICK DEMO SWITCHER - ONLY IN MOCK MODE */}
      {!isBackendEnabled() && (
        <View style={styles.demoSection}>
          <View style={styles.demoHeader}>
            <Ionicons name="flash-outline" size={16} color={Colors.primary} />
            <Text style={styles.demoTitle}>1-Tap Quick Demo Logins</Text>
          </View>
          <Text style={styles.demoSubtitle}>
            Select any operational role below to immediately test its workflows:
          </Text>

          <View style={styles.demoList}>
            {quickDemoAccounts.map((acc) => (
              <TouchableOpacity
                key={acc.staffId}
                style={styles.demoItem}
                onPress={() => {
                  setStaffId(acc.staffId);
                  handleLogin(acc.staffId);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.demoIconContainer}>
                  <Ionicons name={acc.icon as any} size={20} color={Colors.primary} />
                </View>
                <View style={styles.demoTextContainer}>
                  <View style={styles.demoTitleRow}>
                    <Text style={styles.demoItemTitle}>{acc.title}</Text>
                    <Badge label={acc.badge} variant={acc.badgeVariant} size="sm" />
                  </View>
                  <Text style={styles.demoItemSubtitle}>{acc.subtitle}</Text>
                  <Text style={styles.demoStaffId}>Staff ID: {acc.staffId}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  formCard: {
    padding: 20,
    width: '100%',
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    padding: 10,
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
    marginTop: 18,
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
  demoSection: {
    marginTop: 24,
    width: '100%',
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  demoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: 0.3,
  },
  demoSubtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 12,
  },
  demoList: {
    gap: 8,
  },
  demoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  demoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoTextContainer: {
    flex: 1,
  },
  demoTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  demoItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  demoItemSubtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  demoStaffId: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 2,
  },
});
