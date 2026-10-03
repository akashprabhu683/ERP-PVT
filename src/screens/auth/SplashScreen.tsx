import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/common/Badge';

interface SplashScreenProps {
  onContinue: () => void;
  onGoToLogin: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onContinue, onGoToLogin }) => {
  const { currentUser } = useAuth();
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  return (
    <View style={styles.container}>
      {/* Centered Main Branding & Action */}
      <View style={styles.centerContainer}>
        {/* App Squircle Icon */}
        <View style={styles.iconContainer}>
          <Ionicons name="school" size={56} color="#FFFFFF" />
        </View>

        {/* Titles & Taglines */}
        <Text style={styles.appName}>CAMPUS ERP</Text>
        <Text style={styles.appSubtitle}>Attendance Management System</Text>
        <Text style={styles.appDescription}>
          High-reliability, offline-first attendance tracking &{'\n'}department workflow engine
        </Text>

        {/* Primary Action Button */}
        <TouchableOpacity
          style={styles.signInButton}
          onPress={onGoToLogin}
          activeOpacity={0.88}
        >
          <Ionicons name="log-in-outline" size={22} color="#FFFFFF" style={styles.buttonIcon} />
          <Text style={styles.signInButtonText}>Sign In to College ERP</Text>
        </TouchableOpacity>

        {/* Optional Active Session Pill (if already signed in) */}
        {currentUser && (
          <TouchableOpacity
            style={styles.activeSessionPill}
            onPress={onContinue}
            activeOpacity={0.8}
          >
            <Ionicons name="person-circle-outline" size={18} color={Colors.primary} />
            <Text style={styles.activeSessionText}>
              Active: <Text style={{ fontWeight: '700' }}>{currentUser.fullName}</Text>
            </Text>
            <Ionicons name="arrow-forward" size={14} color={Colors.primary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Bottom Area: Settings Button & Footer */}
      <View style={styles.bottomBar}>
        {/* Floating Settings Gear Icon */}
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => setShowSettingsModal(true)}
          activeOpacity={0.75}
          accessibilityLabel="System Settings & Info"
        >
          <Ionicons name="settings-sharp" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Center Footer Text */}
        <View style={styles.footerContainer}>
          <Text style={styles.footerPrimary}>Phase 1 Prototype • Mock Data Mode</Text>
          <Text style={styles.footerSecondary}>Single College Architecture v1.0.0</Text>
        </View>
      </View>

      {/* Settings / System Info Modal */}
      <Modal
        visible={showSettingsModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Ionicons name="cog-outline" size={22} color={Colors.primary} />
                <Text style={styles.modalTitle}>System Diagnostics</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowSettingsModal(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>App Version</Text>
                <Badge label="v1.0.0" variant="primary" size="sm" />
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>System Engine</Text>
                <Text style={styles.infoValue}>Offline-First SQLite / Sync</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Data Pipeline</Text>
                <Badge label="Mock Data Mode" variant="success" size="sm" />
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Deployment Node</Text>
                <Text style={styles.infoValue}>Institutional Server 01</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Regulation</Text>
                <Text style={styles.infoValue}>Autonomous 2025 Standard</Text>
              </View>

              {currentUser && (
                <View style={styles.userInfoBox}>
                  <Text style={styles.userInfoTitle}>Active Session Info</Text>
                  <Text style={styles.userInfoDetail}>User: {currentUser.fullName} ({currentUser.staffId})</Text>
                  <Text style={styles.userInfoDetail}>Role: {currentUser.role} • {currentUser.departmentName}</Text>
                </View>
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.modalDoneButton}
              onPress={() => setShowSettingsModal(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.modalDoneButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 20,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  iconContainer: {
    width: 112,
    height: 112,
    borderRadius: 34,
    backgroundColor: '#1E3A8A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 26,
    // Soft drop shadow
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 10,
  },
  appName: {
    fontSize: 27,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: 2,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
  appSubtitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 6,
    textAlign: 'center',
  },
  appDescription: {
    fontSize: 13,
    fontWeight: '400',
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 34,
    paddingHorizontal: 12,
  },
  signInButton: {
    backgroundColor: '#1E3A8A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 15,
    paddingHorizontal: 24,
    borderRadius: 12,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonIcon: {
    marginRight: 10,
  },
  signInButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  activeSessionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    marginTop: 18,
    gap: 6,
  },
  activeSessionText: {
    fontSize: 12.5,
    color: Colors.primaryDark,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    position: 'relative',
    minHeight: 52,
    justifyContent: 'center',
  },
  settingsButton: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 3,
  },
  footerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerPrimary: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
  },
  footerSecondary: {
    fontSize: 10.5,
    color: '#CBD5E1',
    marginTop: 2,
    textAlign: 'center',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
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
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalBody: {
    marginVertical: 14,
    maxHeight: 280,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: '700',
  },
  userInfoBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  userInfoTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 4,
  },
  userInfoDetail: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  modalDoneButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  modalDoneButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

