import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AttendanceSession } from '../../types/attendance';
import { mockHODService } from '../../services/mock/mockHODService';
import { getMobileBottomInset } from '../../utils/safeArea';

export const AttendanceReviewsScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const { showSuccess, showWarning, showInfo } = useToast();
  const insets = useSafeAreaInsets();
  const bottomInset = getMobileBottomInset(insets.bottom);
  const departmentId = currentUser?.departmentId || 'dept-cse';
  const hodStaffId = currentUser?.staffId || 'HOD001';
  const hodName = currentUser?.fullName || 'Dr. K. Meenakshi';

  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [expandedAbsentList, setExpandedAbsentList] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      setLoading(true);
      const data = await mockHODService.getDepartmentSessions(departmentId);
      // Filter for submitted / pending sessions
      const pending = data.filter(
        (s) => s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED'
      );
      setSessions(pending);
    } catch (e) {
      console.warn('Failed to load reviews:', e);
    } finally {
      setLoading(false);
    }
  }, [departmentId]);

  useEffect(() => {
    loadSessions();
    const unsub = mockHODService.subscribe(() => {
      loadSessions();
    });
    return unsub;
  }, [loadSessions]);

  // Current session under review (First in the queue)
  const currentSession = sessions[0] || null;

  // Absentees preview (Matching Image 1: 22CS002 Divya S, 22CS009 Hari V, etc.)
  const absentStudents = [
    { regNo: '22CS002', name: 'Divya S' },
    { regNo: '22CS009', name: 'Hari V' },
    { regNo: '22CS014', name: 'Karan Singhania' },
    { regNo: '22CS020', name: 'Sneha Kulkarni' },
  ];

  const handleAccept = async () => {
    if (!currentSession) return;
    try {
      setActionLoading(true);
      await mockHODService.acceptSession(currentSession.id, hodStaffId, hodName);
      showSuccess(
        'Session Accepted',
        `${currentSession.className || 'CSE Year 2 Section A'} roll call signed off.`
      );
      setRejectionReason('');
      await loadSessions();
    } catch (e: any) {
      showWarning('Action Failed', e.message || 'Could not accept session.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!currentSession) return;
    if (!rejectionReason.trim()) {
      showWarning(
        'Reason Required',
        'Please enter a reason for rejection to tell the faculty what to fix.'
      );
      return;
    }

    try {
      setActionLoading(true);
      await mockHODService.rejectSession(
        currentSession.id,
        rejectionReason.trim(),
        hodStaffId,
        hodName
      );
      showInfo(
        'Session Rejected',
        `Returned to ${currentSession.facultyName || 'faculty'} with note: "${rejectionReason.trim()}"`
      );
      setRejectionReason('');
      await loadSessions();
    } catch (e: any) {
      showWarning('Action Failed', e.message || 'Could not reject session.');
    } finally {
      setActionLoading(false);
    }
  };

  const deptCode = currentUser?.departmentId
    ? currentUser.departmentId.replace('dept-', '').toUpperCase()
    : 'CSE';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Header */}
      <View style={styles.header}>
        <Text style={styles.deptSubtitle}>HOD · {deptCode}</Text>
        <Text style={styles.headline}>Review queue</Text>
      </View>

      {/* 2. Review Window Alert Banner */}
      <View style={styles.windowBanner}>
        <Text style={styles.windowBannerText}>
          Review window closes in 38 min (end of P4)
        </Text>
      </View>

      {/* Loading state */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color="#1D4ED8" />
          <Text style={styles.loadingText}>Fetching submitted attendance...</Text>
        </View>
      ) : !currentSession ? (
        /* Empty State: All reviews done */
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="checkmark-done" size={32} color="#15803D" />
          </View>
          <Text style={styles.emptyTitle}>Queue is all clear!</Text>
          <Text style={styles.emptyDesc}>
            All submitted roll calls for today have been reviewed and verified.
          </Text>
        </View>
      ) : (
        /* 3. Review Session Card */
        <View style={styles.sessionCard}>
          <Text style={styles.classTitle}>
            {currentSession.className || 'CSE · Year 2 · Section A'}
          </Text>
          <Text style={styles.sessionSubtitle}>
            {currentSession.periodId || 'P3'} · {currentSession.facultyName || 'Dr. Rajesh Sharma'} · Submitted 11:02
          </Text>

          {/* 4 Stat Pills */}
          <View style={styles.statPillsRow}>
            {/* Present */}
            <View style={styles.statPillPresent}>
              <Text style={styles.statPillNumPresent}>
                {currentSession.presentCount ?? 38}
              </Text>
              <Text style={styles.statPillLabelPresent}>Present</Text>
            </View>

            {/* Absent */}
            <View style={styles.statPillAbsent}>
              <Text style={styles.statPillNumAbsent}>
                {currentSession.absentCount ?? 4}
              </Text>
              <Text style={styles.statPillLabelAbsent}>Absent</Text>
            </View>

            {/* On Duty */}
            <View style={styles.statPillOD}>
              <Text style={styles.statPillNumOD}>
                {currentSession.odCount ?? 2}
              </Text>
              <Text style={styles.statPillLabelOD}>On duty</Text>
            </View>

            {/* Attendance Rate */}
            <View style={styles.statPillRate}>
              <Text style={styles.statPillNumRate}>91%</Text>
              <Text style={styles.statPillLabelRate}>Rate</Text>
            </View>
          </View>

          {/* Absent List Section */}
          <View style={styles.absentSection}>
            <Text style={styles.absentSectionHeader}>ABSENT (4)</Text>

            <Text style={styles.absentStudentText}>
              {absentStudents[0].regNo} · {absentStudents[0].name}
            </Text>
            <Text style={styles.absentStudentText}>
              {absentStudents[1].regNo} · {absentStudents[1].name}
            </Text>

            {expandedAbsentList ? (
              <>
                <Text style={styles.absentStudentText}>
                  {absentStudents[2].regNo} · {absentStudents[2].name}
                </Text>
                <Text style={styles.absentStudentText}>
                  {absentStudents[3].regNo} · {absentStudents[3].name}
                </Text>
                <TouchableOpacity
                  onPress={() => setExpandedAbsentList(false)}
                  style={{ marginTop: 4 }}
                >
                  <Text style={styles.showLessLink}>Show less</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                onPress={() => setExpandedAbsentList(true)}
                style={{ marginTop: 4 }}
              >
                <Text style={styles.moreLink}>+ 2 more</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* 4. Rejection Reason Input Section */}
      {currentSession && (
        <View style={styles.rejectionSection}>
          <Text style={styles.rejectionLabel}>
            Reason for rejection (required to reject)
          </Text>
          <TextInput
            style={styles.rejectionInput}
            placeholder="Tell the faculty what to fix"
            placeholderTextColor="#94A3B8"
            value={rejectionReason}
            onChangeText={setRejectionReason}
            multiline
            textAlignVertical="top"
          />

          {/* 5. Action Buttons (Reject / Accept) */}
          <View style={styles.actionButtonsRow}>
            {/* Reject Button */}
            <TouchableOpacity
              style={styles.rejectBtn}
              onPress={handleReject}
              disabled={actionLoading}
              activeOpacity={0.8}
            >
              <Text style={styles.rejectBtnText}>
                {actionLoading ? '...' : 'Reject'}
              </Text>
            </TouchableOpacity>

            {/* Accept Button */}
            <TouchableOpacity
              style={styles.acceptBtn}
              onPress={handleAccept}
              disabled={actionLoading}
              activeOpacity={0.88}
            >
              <Text style={styles.acceptBtnText}>
                {actionLoading ? '...' : 'Accept'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'web' ? 24 : 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 16,
  },
  deptSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  headline: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },

  /* Review Window Banner */
  windowBanner: {
    backgroundColor: '#EEF2FF', // soft periwinkle
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  windowBannerText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3730A3', // deep indigo/blue
  },

  /* Session Review Card */
  sessionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    marginBottom: 24,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  classTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  sessionSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 4,
    marginBottom: 16,
  },

  /* Stat Pills Row */
  statPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  statPillPresent: {
    flex: 1,
    backgroundColor: '#DCFCE7',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statPillNumPresent: {
    fontSize: 18,
    fontWeight: '800',
    color: '#166534',
  },
  statPillLabelPresent: {
    fontSize: 11,
    fontWeight: '600',
    color: '#166534',
    marginTop: 2,
  },

  statPillAbsent: {
    flex: 1,
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statPillNumAbsent: {
    fontSize: 18,
    fontWeight: '800',
    color: '#991B1B',
  },
  statPillLabelAbsent: {
    fontSize: 11,
    fontWeight: '600',
    color: '#991B1B',
    marginTop: 2,
  },

  statPillOD: {
    flex: 1,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statPillNumOD: {
    fontSize: 18,
    fontWeight: '800',
    color: '#92400E',
  },
  statPillLabelOD: {
    fontSize: 11,
    fontWeight: '600',
    color: '#92400E',
    marginTop: 2,
  },

  statPillRate: {
    flex: 1,
    backgroundColor: '#E0E7FF',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statPillNumRate: {
    fontSize: 18,
    fontWeight: '800',
    color: '#3730A3',
  },
  statPillLabelRate: {
    fontSize: 11,
    fontWeight: '600',
    color: '#3730A3',
    marginTop: 2,
  },

  /* Absent Section */
  absentSection: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 16,
  },
  absentSectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.4,
    marginBottom: 10,
  },
  absentStudentText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  moreLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 4,
  },
  showLessLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 4,
  },

  /* Rejection Input */
  rejectionSection: {
    marginTop: 4,
  },
  rejectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  rejectionInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 14,
    height: 96,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 18,
  },

  /* Action Buttons */
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#B91C1C',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#B91C1C',
  },
  acceptBtn: {
    flex: 1,
    backgroundColor: '#15803D', // Dark emerald green
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#15803D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  acceptBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Loading & Empty */
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#64748B',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
  },
});
