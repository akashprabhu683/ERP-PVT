import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';

interface SplashScreenProps {
  onContinue: () => void;
  onGoToLogin: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onContinue, onGoToLogin }) => {
  const { currentUser, isLoading } = useAuth();

  useEffect(() => {
    // Auto-advance if already logged in after 1.5 seconds
    if (!isLoading && currentUser) {
      const timer = setTimeout(() => {
        onContinue();
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [isLoading, currentUser]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* College Crest / Icon */}
        <View style={styles.iconCircle}>
          <Ionicons name="school" size={54} color={Colors.surface} />
        </View>

        {/* Brand Information */}
        <Text style={styles.collegeName}>CAMPUS ERP</Text>
        <Text style={styles.appTitle}>Attendance Management System</Text>
        
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeText}>INSTITUTIONAL INSTANCE • COLLEGE ATTENDANCE</Text>
        </View>

        <Text style={styles.description}>
          High-reliability, offline-first attendance tracking & department workflow engine
        </Text>

        {isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Initializing college instance...</Text>
          </View>
        ) : currentUser ? (
          <View style={styles.sessionBox}>
            <Text style={styles.sessionLabel}>Current Active Session:</Text>
            <Text style={styles.sessionUser}>{currentUser.fullName}</Text>
            <Text style={styles.sessionRole}>
              {currentUser.role === 'PRINCIPAL'
                ? 'Principal / Admin'
                : currentUser.isCC
                ? `Class Coordinator (${currentUser.ccClassId})`
                : `${currentUser.role} • ${currentUser.departmentName}`}
            </Text>

            <View style={styles.buttonGroup}>
              <Button
                title="Continue to Workspace"
                onPress={onContinue}
                variant="primary"
                icon="arrow-forward"
                iconPosition="right"
                style={{ marginTop: 16 }}
              />
              <Button
                title="Switch Account / Login"
                onPress={onGoToLogin}
                variant="outline"
                style={{ marginTop: 8 }}
              />
            </View>
          </View>
        ) : (
          <View style={styles.actionBox}>
            <Button
              title="Sign In to College ERP"
              onPress={onGoToLogin}
              variant="primary"
              size="lg"
              icon="log-in-outline"
            />
          </View>
        )}
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Phase 1 Prototype • Mock Data Mode</Text>
        <Text style={styles.versionText}>Single College Architecture v1.0.0</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'space-between',
    padding: 24,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  collegeName: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.primaryDark,
    letterSpacing: 1.5,
  },
  appTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  badgeContainer: {
    backgroundColor: Colors.primarySoft,
    borderColor: '#BFDBFE',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 14,
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.8,
  },
  description: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 340,
    marginBottom: 24,
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 20,
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  sessionBox: {
    width: '100%',
    backgroundColor: Colors.surface,
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  sessionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sessionUser: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 4,
  },
  sessionRole: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primaryLight,
    marginTop: 2,
    textAlign: 'center',
  },
  buttonGroup: {
    width: '100%',
  },
  actionBox: {
    width: '100%',
    marginTop: 12,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  versionText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
