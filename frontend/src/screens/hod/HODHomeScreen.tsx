import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/common/Badge';
import { ScreenId } from '../../utils/permissions';
import { mockHODService } from '../../services/mock/mockHODService';
import { mockAuthService } from '../../services/mock/mockAuthService';
import { PeriodScheduleService } from '../../utils/periodSchedule';

interface HODHomeScreenProps {
  onNavigateTo: (screenId: ScreenId) => void;
}

export const HODHomeScreen: React.FC<HODHomeScreenProps> = ({ onNavigateTo }) => {
  const { currentUser } = useAuth();
  const departmentId = currentUser?.departmentId || 'dept-cse';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [metrics, setMetrics] = useState({
    expectedSessions: 12,
    submittedSessions: 0,
    acceptedSessions: 0,
    pendingReviewCount: 0,
    resubmittedCount: 0,
    completionPercentage: 0,
    facultyOnDutyCount: 0,
    unavailabilityCount: 0,
    unassignedCoverageCount: 0,
    pendingMembershipRequestsCount: 0,
    pendingTransferRequestsCount: 0,
    pendingTimetableRequestsCount: 0,
  });

  const slotInfo = PeriodScheduleService.resolveCurrentSlot();

  const loadData = useCallback(async () => {
    try {
      const data = await mockHODService.getDashboardMetrics(departmentId);
      setMetrics(data);
    } catch (e) {
      console.error('Failed to load HOD dashboard metrics', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [departmentId]);

  useEffect(() => {
    loadData();
    const unsubHOD = mockHODService.subscribe(() => {
      loadData();
    });
    const unsubAuth = mockAuthService.subscribe(() => {
      loadData();
    });
    const unsubPeriod = PeriodScheduleService.subscribe(() => {
      loadData();
    });
    return () => {
      unsubHOD();
      unsubAuth();
      unsubPeriod();
    };
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
    >

      {/* Top Department Identity Header */}
      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <Badge label="HEAD OF DEPARTMENT" variant="purple" size="sm" />
          <Text style={styles.dateText}>📅 {formattedDate}</Text>
        </View>

        <Text style={styles.greeting}>Welcome, {currentUser?.fullName || 'Dr. K. Meenakshi'}</Text>
        <Text style={styles.departmentTitle}>
          {currentUser?.departmentName || 'Computer Science & Engineering'}
        </Text>
        <Text style={styles.subtitle}>
          Operational oversight for classroom roll calls, faculty duty substitutions, class sections, and academic timetables.
        </Text>

        {/* Current Live Slot Banner */}
        <View style={styles.slotBanner}>
          <View style={styles.slotIndicator}>
            <View style={[styles.liveDot, { backgroundColor: slotInfo.isTeachingPeriod ? Colors.presentDark : Colors.pending }]} />
            <Text style={styles.slotLabel}>Current Period:</Text>
          </View>
          <Text style={styles.slotValue}>{slotInfo.statusText}</Text>
        </View>
      </View>

      {/* Quick Metrics Grid */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Syncing departmental operations...</Text>
        </View>
      ) : (
        <>
          <View style={styles.metricsGrid}>
            {/* Daily Sessions Logged */}
            <View style={styles.metricCard}>
              <View style={[styles.metricIconBox, { backgroundColor: Colors.primarySoft }]}>
                <Ionicons name="checkbox" size={20} color={Colors.primary} />
              </View>
              <Text style={styles.metricValue}>
                {metrics.submittedSessions} / {metrics.expectedSessions}
              </Text>
              <Text style={styles.metricLabel}>Sessions Logged Today</Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressBar, { width: `${metrics.completionPercentage}%` }]} />
              </View>
              <Text style={styles.progressPercent}>{metrics.completionPercentage}% Complete</Text>
            </View>

            {/* Pending Attendance Reviews (Actionable) */}
            <TouchableOpacity
              style={[
                styles.metricCard,
                metrics.pendingReviewCount > 0 && styles.actionableMetric,
              ]}
              onPress={() => onNavigateTo('AttendanceReviews')}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.metricIconBox,
                  { backgroundColor: metrics.pendingReviewCount > 0 ? Colors.amberSoft : Colors.surfaceSubtle },
                ]}
              >
                <Ionicons
                  name="alert-circle"
                  size={20}
                  color={metrics.pendingReviewCount > 0 ? Colors.amber : Colors.textMuted}
                />
              </View>
              <Text
                style={[
                  styles.metricValue,
                  metrics.pendingReviewCount > 0 && { color: Colors.amber },
                ]}
              >
                {metrics.pendingReviewCount}
              </Text>
              <Text style={styles.metricLabel}>Pending Reviews ➔</Text>
              {metrics.resubmittedCount > 0 && (
                <Text style={styles.metricSubInfo}>({metrics.resubmittedCount} resubmissions)</Text>
              )}
            </TouchableOpacity>

            {/* Faculty on Duty */}
            <View style={styles.metricCard}>
              <View style={[styles.metricIconBox, { backgroundColor: Colors.presentSoft }]}>
                <Ionicons name="people" size={20} color={Colors.presentDark} />
              </View>
              <Text style={styles.metricValue}>{metrics.facultyOnDutyCount}</Text>
              <Text style={styles.metricLabel}>Faculty On Duty</Text>
              {metrics.unavailabilityCount > 0 && (
                <Text style={styles.metricSubInfo}>{metrics.unavailabilityCount} on Leave / Duty</Text>
              )}
            </View>

            {/* Substitution & Coverage Issues */}
            <TouchableOpacity
              style={[
                styles.metricCard,
                metrics.unassignedCoverageCount > 0 && styles.warningMetric,
              ]}
              onPress={() => onNavigateTo('Substitution')}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.metricIconBox,
                  { backgroundColor: metrics.unassignedCoverageCount > 0 ? Colors.absentSoft : Colors.purpleSoft },
                ]}
              >
                <Ionicons
                  name="swap-horizontal"
                  size={20}
                  color={metrics.unassignedCoverageCount > 0 ? Colors.absentDark : Colors.purple}
                />
              </View>
              <Text
                style={[
                  styles.metricValue,
                  metrics.unassignedCoverageCount > 0 && { color: Colors.absentDark },
                ]}
              >
                {metrics.unassignedCoverageCount}
              </Text>
              <Text style={styles.metricLabel}>
                {metrics.unassignedCoverageCount > 0 ? 'Unassigned Relief ➔' : 'Relief Covered'}
              </Text>
              <Text style={styles.metricSubInfo}>
                {metrics.unassignedCoverageCount > 0 ? 'Requires HOD assignment' : 'All slots allocated'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Actionable Alerts Bar (if pending items exist) */}
          {(metrics.pendingMembershipRequestsCount > 0 ||
            metrics.pendingTransferRequestsCount > 0 ||
            metrics.pendingTimetableRequestsCount > 0) && (
            <View style={styles.alertsContainer}>
              <Text style={styles.alertHeaderTitle}>Action Items Requiring HOD Approval</Text>

              {metrics.pendingMembershipRequestsCount > 0 && (
                <TouchableOpacity
                  style={styles.alertItem}
                  onPress={() => onNavigateTo('MembershipApproval')}
                  activeOpacity={0.7}
                >
                  <View style={[styles.alertDot, { backgroundColor: Colors.primary }]} />
                  <View style={styles.alertTextWrap}>
                    <Text style={styles.alertTitle}>New Faculty Registration Approval</Text>
                    <Text style={styles.alertDesc}>
                      {metrics.pendingMembershipRequestsCount} faculty member(s) awaiting department verification
                    </Text>
                  </View>
                  <Badge label="Review" variant="primary" size="sm" />
                </TouchableOpacity>
              )}

              {metrics.pendingTransferRequestsCount > 0 && (
                <TouchableOpacity
                  style={styles.alertItem}
                  onPress={() => onNavigateTo('TransferApproval')}
                  activeOpacity={0.7}
                >
                  <View style={[styles.alertDot, { backgroundColor: Colors.purple }]} />
                  <View style={styles.alertTextWrap}>
                    <Text style={styles.alertTitle}>Student Section Transfer Requests</Text>
                    <Text style={styles.alertDesc}>
                      {metrics.pendingTransferRequestsCount} pending transfer request(s) submitted by Class Coordinators
                    </Text>
                  </View>
                  <Badge label="Review" variant="purple" size="sm" />
                </TouchableOpacity>
              )}

              {metrics.pendingTimetableRequestsCount > 0 && (
                <TouchableOpacity
                  style={styles.alertItem}
                  onPress={() => onNavigateTo('Timetable')}
                  activeOpacity={0.7}
                >
                  <View style={[styles.alertDot, { backgroundColor: Colors.amber }]} />
                  <View style={styles.alertTextWrap}>
                    <Text style={styles.alertTitle}>Timetable Slot Modification Requests</Text>
                    <Text style={styles.alertDesc}>
                      {metrics.pendingTimetableRequestsCount} faculty request(s) for schedule slot swaps
                    </Text>
                  </View>
                  <Badge label="Review" variant="warning" size="sm" />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Department Management Operations Hub */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Department Management Operations</Text>
            <View style={styles.actionsGrid}>
              {/* Attendance Reviews */}
              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => onNavigateTo('AttendanceReviews')}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIconBox, { backgroundColor: Colors.amberSoft }]}>
                  <Ionicons name="checkmark-done-circle" size={24} color={Colors.amber} />
                </View>
                <View style={styles.actionInfo}>
                  <Text style={styles.actionTitle}>Review Submissions</Text>
                  <Text style={styles.actionSub}>Approve roll calls & student tallies within edit window</Text>
                </View>
                {metrics.pendingReviewCount > 0 && (
                  <Badge label={`${metrics.pendingReviewCount}`} variant="warning" size="sm" />
                )}
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Faculty Substitution */}
              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => onNavigateTo('Substitution')}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIconBox, { backgroundColor: Colors.purpleSoft }]}>
                  <Ionicons name="swap-horizontal" size={24} color={Colors.purple} />
                </View>
                <View style={styles.actionInfo}>
                  <Text style={styles.actionTitle}>Faculty Substitution & Relief</Text>
                  <Text style={styles.actionSub}>Manually assign cover with real-time conflict checking</Text>
                </View>
                {metrics.unassignedCoverageCount > 0 && (
                  <Badge label={`${metrics.unassignedCoverageCount} open`} variant="error" size="sm" />
                )}
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Classes & CC Assignment */}
              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => onNavigateTo('Classes')}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIconBox, { backgroundColor: Colors.primarySoft }]}>
                  <Ionicons name="school" size={24} color={Colors.primary} />
                </View>
                <View style={styles.actionInfo}>
                  <Text style={styles.actionTitle}>Classes & Class Coordinators</Text>
                  <Text style={styles.actionSub}>Batch sections, capacity & Class Coordinator appointments</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Master Timetable & Saturday */}
              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => onNavigateTo('Timetable')}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIconBox, { backgroundColor: Colors.surfaceSubtle }]}>
                  <Ionicons name="calendar" size={24} color={Colors.text} />
                </View>
                <View style={styles.actionInfo}>
                  <Text style={styles.actionTitle}>Master Timetable & Saturday</Text>
                  <Text style={styles.actionSub}>Version control, change approval & Saturday mapping</Text>
                </View>
                {metrics.pendingTimetableRequestsCount > 0 && (
                  <Badge label={`${metrics.pendingTimetableRequestsCount} req`} variant="warning" size="sm" />
                )}
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Faculty Registration Approvals */}
              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => onNavigateTo('MembershipApproval')}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIconBox, { backgroundColor: Colors.presentSoft }]}>
                  <Ionicons name="person-add" size={24} color={Colors.presentDark} />
                </View>
                <View style={styles.actionInfo}>
                  <Text style={styles.actionTitle}>Faculty Registrations</Text>
                  <Text style={styles.actionSub}>Approve or reject department membership requests</Text>
                </View>
                {metrics.pendingMembershipRequestsCount > 0 && (
                  <Badge label={`${metrics.pendingMembershipRequestsCount}`} variant="primary" size="sm" />
                )}
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Section Transfer Approvals */}
              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => onNavigateTo('TransferApproval')}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIconBox, { backgroundColor: '#EDE9FE' }]}>
                  <Ionicons name="git-branch" size={24} color="#7C3AED" />
                </View>
                <View style={styles.actionInfo}>
                  <Text style={styles.actionTitle}>Student Section Transfers</Text>
                  <Text style={styles.actionSub}>Approve with effective date or reject with reason</Text>
                </View>
                {metrics.pendingTransferRequestsCount > 0 && (
                  <Badge label={`${metrics.pendingTransferRequestsCount}`} variant="purple" size="sm" />
                )}
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Department Staff Directory */}
              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => onNavigateTo('HODStaff')}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIconBox, { backgroundColor: Colors.presentSoft }]}>
                  <Ionicons name="people" size={24} color={Colors.presentDark} />
                </View>
                <View style={styles.actionInfo}>
                  <Text style={styles.actionTitle}>Department Staff & Registration</Text>
                  <Text style={styles.actionSub}>Faculty directory, onboard new faculty & CC assignments</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Attendance Reports */}
              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => onNavigateTo('HODReports')}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIconBox, { backgroundColor: Colors.presentSoft }]}>
                  <Ionicons name="bar-chart" size={24} color={Colors.presentDark} />
                </View>
                <View style={styles.actionInfo}>
                  <Text style={styles.actionTitle}>Department Analytics & Reports</Text>
                  <Text style={styles.actionSub}>Daily statistics, subject audits & condonation shortages (&lt;75%)</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
};


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    maxWidth: 900,
    alignSelf: 'center',
    width: '100%',
  },
  demoNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  demoNoticeText: {
    fontSize: 12,
    color: Colors.primaryDark,
    fontWeight: '600',
    flex: 1,
  },
  header: {
    backgroundColor: Colors.surface,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dateText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  greeting: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  departmentTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
    marginVertical: 4,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  slotBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  slotIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  slotLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  slotValue: {
    fontSize: 12,
    color: Colors.text,
    fontWeight: '700',
  },
  loadingBox: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  metricCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionableMetric: {
    borderColor: Colors.pendingBorder,
    backgroundColor: Colors.pendingSoft,
  },
  warningMetric: {
    borderColor: Colors.absentBorder,
    backgroundColor: Colors.absentSoft,
  },
  metricIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  metricLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  metricSubInfo: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  progressTrack: {
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
  progressPercent: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 4,
    fontWeight: '600',
  },
  alertsContainer: {
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
    gap: 10,
  },
  alertHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: 12,
    borderRadius: 10,
    gap: 10,
  },
  alertDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  alertTextWrap: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  alertDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 12,
  },
  actionsGrid: {
    gap: 10,
  },
  actionTile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  actionIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionInfo: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  actionSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
