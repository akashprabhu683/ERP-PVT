import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useAttendance } from '../context/AttendanceContext';
import { useAuth } from '../context/AuthContext';
import { AttendanceStorage } from '../services/attendanceStorage';
import { mockTeachingService } from '../services/mock/mockTeachingService';
import { Badge } from '../components/common/Badge';
import { ReadOnlyBanner } from '../components/shell/ReadOnlyBanner';

interface ProfileScreenProps {
  onNavigateToAvailability?: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ onNavigateToAvailability }) => {
  const { currentUser } = useAuth();
  const isPrincipal = currentUser?.role === 'PRINCIPAL';
  const {
    faculty,
    pendingSyncCount,
    isSyncing,
    syncNow,
    otaStatus,
    triggerMockUpdate,
    refreshData,
  } = useAttendance();

  const [availabilityType, setAvailabilityType] = React.useState<string>('AVAILABLE');

  React.useEffect(() => {
    if (currentUser?.staffId) {
      mockTeachingService.getAvailability(currentUser.staffId).then((avail) => {
        setAvailabilityType(avail.type);
      });
    }
  }, [currentUser?.staffId]);

  const handleSyncPress = async () => {
    const res = await syncNow();
    Alert.alert(res.success ? 'Sync Completed' : 'Sync Status', res.message);
  };

  const handleResetData = () => {
    Alert.alert(
      'Reset Demo Data',
      'This will reset all attendance records to the initial demo state. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
              await AttendanceStorage.resetData();
              await refreshData();
              Alert.alert('Reset Complete', 'Demo data has been restored.');
            },
        },
      ]
    );
  };

  const fullName = currentUser?.fullName || faculty.fullName;
  const designation = currentUser?.designation || faculty.title;
  const departmentName = currentUser?.departmentName || faculty.department;
  const staffId = currentUser?.staffId || faculty.employeeId;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {isPrincipal && <ReadOnlyBanner />}

      {/* Faculty Profile Card */}
      <View style={styles.profileCard}>
        <Image source={{ uri: faculty.avatarUrl }} style={styles.avatar} />
        <View style={styles.profileInfo}>
          <Text style={styles.name}>{fullName}</Text>
          <Text style={styles.title}>{designation}</Text>
          <Text style={styles.dept}>{departmentName}</Text>
          <View style={styles.empBadge}>
            <Text style={styles.empText}>Staff ID: {staffId}</Text>
          </View>
        </View>
      </View>

      {/* Executive Oversight Section for Principal or Teaching Availability for Faculty */}
      {isPrincipal ? (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="shield-checkmark-outline" size={20} color={Colors.primary} />
              <Text style={styles.cardTitle}>Institutional Leadership Authority</Text>
            </View>
            <Badge label="READ-ONLY OVERSIGHT" variant="primary" size="sm" />
          </View>
          <Text style={styles.cardDesc}>
            As Principal / Institutional Head, your profile grants read-only governance and accreditation oversight across all 10 academic departments, classes, and student registers. Departmental mutations and roll call submissions remain with assigned Faculty and HODs.
          </Text>
        </View>
      ) : (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
              <Text style={styles.cardTitle}>Daily Teaching Availability</Text>
            </View>
            <Badge
              label={
                availabilityType === 'AVAILABLE'
                  ? 'AVAILABLE'
                  : availabilityType === 'FULL_DAY_UNAVAILABLE'
                  ? 'ON LEAVE'
                  : 'PARTIAL LEAVE'
              }
              variant={
                availabilityType === 'AVAILABLE'
                  ? 'success'
                  : availabilityType === 'FULL_DAY_UNAVAILABLE'
                  ? 'danger'
                  : 'warning'
              }
              size="sm"
            />
          </View>

          <Text style={styles.cardDesc}>
            {availabilityType === 'AVAILABLE'
              ? 'You are active for all scheduled teaching slots today. No relief substitution needed.'
              : 'You have declared unavailability for today. Department HOD has been notified to assign substitute coverage.'}
          </Text>

          {onNavigateToAvailability && (
            <TouchableOpacity
              style={styles.availabilityBtn}
              onPress={onNavigateToAvailability}
              activeOpacity={0.8}
            >
              <Ionicons name="settings-outline" size={16} color={Colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.availabilityBtnText}>Manage Teaching Availability & Leave</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Cloud & Supabase Sync Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="cloud-done-outline" size={20} color={Colors.primary} />
            <Text style={styles.cardTitle}>Supabase Cloud Sync</Text>
          </View>
          <View style={[styles.statusBadge, pendingSyncCount > 0 ? styles.statusBadgePending : styles.statusBadgeSynced]}>
            <Text style={[styles.statusBadgeText, pendingSyncCount > 0 ? styles.statusBadgeTextPending : styles.statusBadgeTextSynced]}>
              {pendingSyncCount > 0 ? `${pendingSyncCount} Pending` : 'Synced'}
            </Text>
          </View>
        </View>

        <Text style={styles.cardDesc}>
          Attendance records are cached locally for offline reliability. Simulated sync queue demonstrates local, pending-sync, and synced states.
        </Text>

        <TouchableOpacity
          style={[styles.actionBtn, isSyncing && styles.btnDisabled]}
          onPress={handleSyncPress}
          disabled={isSyncing}
          activeOpacity={0.8}
        >
          {isSyncing ? (
            <ActivityIndicator size="small" color={Colors.surface} />
          ) : (
            <>
              <Ionicons name="sync-outline" size={18} color={Colors.surface} style={{ marginRight: 6 }} />
              <Text style={styles.actionBtnText}>Run Sync Simulation</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Dual-Mode OTA Updates Panel */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="phone-portrait-outline" size={20} color="#8B5CF6" />
          <Text style={styles.cardTitle}>Over-The-Air (OTA) Updates</Text>
        </View>

        <View style={styles.versionRow}>
          <Text style={styles.versionLabel}>Current App Version:</Text>
          <Text style={styles.versionVal}>v{otaStatus.version}</Text>
        </View>

        <Text style={styles.cardDesc}>
          Test the Dual-Mode update workflows without rebuilding native mobile packages:
        </Text>

        {/* Normal Update Trigger */}
        <TouchableOpacity
          style={styles.otaTestBtnNormal}
          onPress={() => triggerMockUpdate(false)}
          activeOpacity={0.8}
        >
          <Ionicons name="sparkles-outline" size={16} color="#6B21A8" style={{ marginRight: 6 }} />
          <Text style={styles.otaTestBtnTextNormal}>Simulate Normal Update (Silent Background)</Text>
        </TouchableOpacity>

        {/* Critical Update Trigger */}
        <TouchableOpacity
          style={styles.otaTestBtnCritical}
          onPress={() => triggerMockUpdate(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="alert-circle-outline" size={16} color={Colors.absentDark} style={{ marginRight: 6 }} />
          <Text style={styles.otaTestBtnTextCritical}>Simulate Critical Update (Forced Reload)</Text>
        </TouchableOpacity>
      </View>

      {/* Reset & Maintenance */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="construct-outline" size={20} color={Colors.textSecondary} />
          <Text style={styles.cardTitle}>Data Maintenance</Text>
        </View>

        <TouchableOpacity style={styles.resetBtn} onPress={handleResetData} activeOpacity={0.8}>
          <Ionicons name="trash-outline" size={18} color={Colors.absentDark} style={{ marginRight: 6 }} />
          <Text style={styles.resetBtnText}>Reset Demo Data to Initial</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    marginRight: 16,
    backgroundColor: Colors.surfaceSubtle,
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
    marginTop: 2,
  },
  dept: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  empBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 6,
  },
  empText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeSynced: {
    backgroundColor: Colors.presentSoft,
  },
  statusBadgePending: {
    backgroundColor: Colors.amberSoft,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadgeTextSynced: {
    color: Colors.presentDark,
  },
  statusBadgeTextPending: {
    color: Colors.amber,
  },
  cardDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 14,
  },
  versionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  versionLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  versionVal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  actionBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.surface,
  },
  otaTestBtnNormal: {
    backgroundColor: '#FAF5FF',
    borderWidth: 1,
    borderColor: '#E9D5FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 10,
    marginBottom: 8,
  },
  otaTestBtnTextNormal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B21A8',
  },
  otaTestBtnCritical: {
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 10,
  },
  otaTestBtnTextCritical: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.absentDark,
  },
  availabilityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceSubtle,
    marginTop: 4,
  },
  availabilityBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  resetBtn: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  resetBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.absentDark,
  },
});
