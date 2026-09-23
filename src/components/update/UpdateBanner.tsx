import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAttendance } from '../../context/AttendanceContext';

export const UpdateBanner: React.FC = () => {
  const { otaStatus, restartApp, dismissUpdate } = useAttendance();

  if (!otaStatus.updateAvailable) return null;

  // Case 1: Critical Update Overlay (Forced full-screen reload)
  if (otaStatus.isCritical) {
    return (
      <Modal visible={true} transparent={false} animationType="fade">
        <View style={styles.criticalOverlay}>
          <View style={styles.criticalCard}>
            <View style={styles.criticalIconBox}>
              <Ionicons name="shield-checkmark" size={36} color={Colors.primary} />
            </View>
            <Text style={styles.criticalTitle}>Applying Critical Update</Text>
            <Text style={styles.criticalSubtitle}>
              A mandatory attendance system update (v{otaStatus.version}) is required to ensure data integrity.
            </Text>

            {otaStatus.isReadyToRestart ? (
              <View style={styles.readyBox}>
                <Ionicons name="checkmark-circle" size={28} color={Colors.presentDark} />
                <Text style={styles.readyText}>Update ready to activate!</Text>
                <TouchableOpacity style={styles.restartCriticalBtn} onPress={restartApp} activeOpacity={0.85}>
                  <Text style={styles.restartCriticalBtnText}>Restart App Now</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.progressBox}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <View style={styles.progressBarBg}>
                  <View style={[styles.progressBarFill, { width: `${Math.round(otaStatus.downloadProgress * 100)}%` }]} />
                </View>
                <Text style={styles.progressPercent}>{Math.round(otaStatus.downloadProgress * 100)}% Downloaded</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    );
  }

  // Case 2: Normal Update Banner (Non-intrusive top banner)
  return (
    <View style={styles.normalBanner}>
      <View style={styles.bannerLeft}>
        <Ionicons name="sparkles" size={18} color="#8B5CF6" style={{ marginRight: 8 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle}>Update ready (v{otaStatus.version})</Text>
          <Text style={styles.bannerSubtitle} numberOfLines={1}>
            {otaStatus.isReadyToRestart ? 'Tap restart to apply' : 'Downloading silently in background...'}
          </Text>
        </View>
      </View>

      <View style={styles.bannerActions}>
        {otaStatus.isReadyToRestart ? (
          <TouchableOpacity style={styles.restartBtn} onPress={restartApp} activeOpacity={0.8}>
            <Text style={styles.restartBtnText}>Restart</Text>
          </TouchableOpacity>
        ) : (
          <ActivityIndicator size="small" color={Colors.primary} />
        )}
        <TouchableOpacity style={styles.dismissBtn} onPress={dismissUpdate}>
          <Ionicons name="close" size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  normalBanner: {
    backgroundColor: '#FAF5FF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9D5FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B21A8',
  },
  bannerSubtitle: {
    fontSize: 11,
    color: '#9333EA',
    marginTop: 1,
  },
  bannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 10,
  },
  restartBtn: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  restartBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.surface,
  },
  dismissBtn: {
    padding: 4,
  },
  criticalOverlay: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  criticalCard: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  criticalIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  criticalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
  },
  criticalSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
  },
  progressBox: {
    width: '100%',
    alignItems: 'center',
    marginTop: 24,
  },
  progressBarBg: {
    width: '100%',
    height: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 14,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
  progressPercent: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 8,
  },
  readyBox: {
    width: '100%',
    alignItems: 'center',
    marginTop: 20,
  },
  readyText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.presentDark,
    marginTop: 6,
  },
  restartCriticalBtn: {
    width: '100%',
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  restartCriticalBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.surface,
  },
});
