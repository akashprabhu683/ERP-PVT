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
import { hodApi } from '../../services/api/hodApi';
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
      const pending = await hodApi.getPendingReviews().catch(() => []);
      setSessions(pending);
    } catch (e) {
      console.warn('Failed to load reviews:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  // Current session under review (First in the queue)
  const currentSession = sessions[0] || null;

  // Real Absentees derived from session records
  const absentStudents = (currentSession?.records || [])
    .filter((r) => r.status === 'A' || (r.status as any) === 'ABSENT')
    .map((r) => ({
      regNo: r.studentId,
      name: (r as any).studentName || r.studentId,
    }));

  const sessionPresent = currentSession?.presentCount ?? 0;
  const sessionAbsent = currentSession?.absentCount ?? absentStudents.length;
  const sessionOD = currentSession?.odCount ?? 0;
  const sessionTotal = currentSession?.totalStudents ?? (sessionPresent + sessionAbsent + sessionOD);
  const sessionRatePct = sessionTotal > 0
    ? Math.min(100, Math.max(0, Math.round(((sessionPresent + sessionOD) / sessionTotal) * 100)))
    : 0;

  const handleAccept = async () => {
    if (!currentSession) return;
    try {
      setActionLoading(true);
      await hodApi.acceptSession(currentSession.id);
      showSuccess(
        'Session Accepted',
        `${currentSession.className || 'Class Group'} roll call signed off.`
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
      await hodApi.rejectSession(
        currentSession.id,
        rejectionReason.trim()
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
      contentContainerStyle={[styles.contentContainer, { paddingBottom: 24 + bottomInset }]}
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
                {sessionPresent}
              </Text>
              <Text style={styles.statPillLabelPresent}>Present</Text>
            </View>

            {/* Absent */}
            <View style={styles.statPillAbsent}>
              <Text style={styles.statPillNumAbsent}>
                {sessionAbsent}
              </Text>
              <Text style={styles.statPillLabelAbsent}>Absent</Text>
            </View>

            {/* On Duty */}
            <View style={styles.statPillOD}>
              <Text style={styles.statPillNumOD}>
                {sessionOD}
              </Text>
              <Text style={styles.statPillLabelOD}>On duty</Text>
            </View>

            {/* Attendance Rate */}
            <View style={styles.statPillRate}>
              <Text style={styles.statPillNumRate}>{sessionRatePct}%</Text>
              <Text style={styles.statPillLabelRate}>Rate</Text>
            </View>
          </View>

          {/* Absent List Section */}
          <View style={styles.absentSection}>
            <Text style={styles.absentSectionHeader}>ABSENT ({absentStudents.length})</Text>

            {absentStudents.length === 0 ? (
              <Text style={styles.emptyNote}>No absent students recorded for this session.</Text>
            ) : (
              (expandedAbsentList ? absentStudents : absentStudents.slice(0, 2)).map((st, idx) => (
                <Text key={idx} style={styles.absentStudentText}>
                  {st.regNo} · {st.name}
                </Text>
              ))
            )}

            {absentStudents.length > 2 && (
              <TouchableOpacity
                onPress={() => setExpandedAbsentList(!expandedAbsentList)}
                style={{ marginTop: 4 }}
              >
                <Text style={styles.moreLink}>
                  {expandedAbsentList ? 'Show less' : `+ ${absentStudents.length - 2} more`}
                </Text>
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
    paddingHorizontal: 14,
    paddingTop: Platform.OS === 'web' ? 10 : 8,
    paddingBottom: 24,
  },
  header: {
    marginBottom: 8,
  },
  deptSubtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 2,
    letterSpacing: 0.2,
  },
  headline: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
  },

  /* Review Window Banner */
  windowBanner: {
    backgroundColor: '#EEF2FF', // soft periwinkle
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  windowBannerText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#3730A3', // deep indigo/blue
  },

  /* Session Review Card */
  sessionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 2,
  },
  classTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  sessionSubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
    marginBottom: 10,
  },

  /* Stat Pills Row */
  statPillsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  statPillPresent: {
    flex: 1,
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statPillNumPresent: {
    fontSize: 16,
    fontWeight: '800',
    color: '#166534',
  },
  statPillLabelPresent: {
    fontSize: 10,
    fontWeight: '600',
    color: '#166534',
    marginTop: 1,
  },

  statPillAbsent: {
    flex: 1,
    backgroundColor: '#FEE2E2',
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statPillNumAbsent: {
    fontSize: 16,
    fontWeight: '800',
    color: '#991B1B',
  },
  statPillLabelAbsent: {
    fontSize: 10,
    fontWeight: '600',
    color: '#991B1B',
    marginTop: 1,
  },

  statPillOD: {
    flex: 1,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statPillNumOD: {
    fontSize: 16,
    fontWeight: '800',
    color: '#92400E',
  },
  statPillLabelOD: {
    fontSize: 10,
    fontWeight: '600',
    color: '#92400E',
    marginTop: 1,
  },

  statPillRate: {
    flex: 1,
    backgroundColor: '#E0E7FF',
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statPillNumRate: {
    fontSize: 16,
    fontWeight: '800',
    color: '#3730A3',
  },
  statPillLabelRate: {
    fontSize: 10,
    fontWeight: '600',
    color: '#3730A3',
    marginTop: 1,
  },

  /* Absent Section */
  absentSection: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
  },
  absentSectionHeader: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  absentStudentText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 3,
  },
  moreLink: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 2,
  },
  showLessLink: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },

  /* Rejection Input */
  rejectionSection: {
    marginTop: 2,
  },
  rejectionLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  rejectionInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 10,
    height: 64,
    fontSize: 12.5,
    color: '#0F172A',
    marginBottom: 12,
  },

  /* Action Buttons */
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#B91C1C',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#B91C1C',
  },
  acceptBtn: {
    flex: 1,
    backgroundColor: '#15803D', // Dark emerald green
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#15803D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  acceptBtnText: {
    fontSize: 13.5,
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
  emptyNote: {
    fontSize: 13,
    color: '#64748B',
    fontStyle: 'italic',
    marginVertical: 6,
  },
});
