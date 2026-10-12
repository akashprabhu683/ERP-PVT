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
import { ReadOnlyBanner } from '../../components/shell/ReadOnlyBanner';
import { Badge } from '../../components/common/Badge';
import { ScreenId } from '../../utils/permissions';
import { mockPrincipalService } from '../../services/mock/mockPrincipalService';
import { CollegeDashboardMetrics, DepartmentSummaryItem, CollegeActivityItem } from '../../types/principal';
import { PeriodScheduleService } from '../../utils/periodSchedule';

interface PrincipalHomeScreenProps {
  onNavigateTo: (screenId: ScreenId) => void;
}

export const PrincipalHomeScreen: React.FC<PrincipalHomeScreenProps> = ({ onNavigateTo }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [metrics, setMetrics] = useState<CollegeDashboardMetrics | null>(null);
  const [deptSummaries, setDeptSummaries] = useState<DepartmentSummaryItem[]>([]);
  const [activities, setActivities] = useState<CollegeActivityItem[]>([]);

  const slotInfo = PeriodScheduleService.resolveCurrentSlot();

  const loadData = useCallback(async () => {
    try {
      const [m, depts, act] = await Promise.all([
        mockPrincipalService.getCollegeDashboardMetrics(),
        mockPrincipalService.getDepartmentSummaries(),
        mockPrincipalService.getCollegeActivityTimeline(),
      ]);
      setMetrics(m);
      setDeptSummaries(depts);
      setActivities(act);
    } catch (e) {
      console.error('Failed to load Principal dashboard metrics', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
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
      <ReadOnlyBanner />

      {/* Executive Header */}
      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <Badge label="CHIEF EXECUTIVE OVERSIGHT" variant="primary" size="sm" />
          <Text style={styles.dateText}>📅 {formattedDate}</Text>
        </View>
        <Text style={styles.greeting}>Welcome, Dr. R. Sundararajan</Text>
        <Text style={styles.title}>College Academic Dashboard</Text>
        <Text style={styles.subtitle}>
          Institutional operational oversight across all 10 engineering, technology & science departments.
        </Text>

        {/* Live Slot Status Bar */}
        <View style={styles.slotBanner}>
          <View style={styles.slotIndicator}>
            <View
              style={[
                styles.liveDot,
                { backgroundColor: slotInfo.isTeachingPeriod ? Colors.presentDark : Colors.pending },
              ]}
            />
            <Text style={styles.slotLabel}>Current College Slot:</Text>
          </View>
          <Text style={styles.slotValue}>{slotInfo.statusText}</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Compiling college-wide statistics...</Text>
        </View>
      ) : (
        <>
          {/* Top Institutional KPI Grid */}
          <View style={styles.kpiGrid}>
            {/* College Attendance Rate */}
            <View style={styles.kpiCard}>
              <View style={[styles.kpiIconBox, { backgroundColor: Colors.presentSoft }]}>
                <Ionicons name="pie-chart" size={20} color={Colors.presentDark} />
              </View>
              <Text style={[styles.kpiValue, { color: Colors.presentDark }]}>
                {metrics?.collegeAverageAttendanceRate || 93.4}%
              </Text>
              <Text style={styles.kpiLabel}>College-Wide Attendance</Text>
              <Text style={styles.kpiSub}>(Present + OD) / Total</Text>
            </View>

            {/* Sessions Completion */}
            <TouchableOpacity
              style={styles.kpiCard}
              onPress={() => onNavigateTo('PrincipalAttendance')}
              activeOpacity={0.8}
            >
              <View style={[styles.kpiIconBox, { backgroundColor: Colors.primarySoft }]}>
                <Ionicons name="checkbox" size={20} color={Colors.primary} />
              </View>
              <Text style={styles.kpiValue}>
                {metrics?.todaySubmittedSessions || 0} / {metrics?.todayExpectedSessions || 120}
              </Text>
              <Text style={styles.kpiLabel}>Sessions Logged Today ➔</Text>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressBar,
                    { width: `${metrics?.collegeCompletionPercentage || 0}%` },
                  ]}
                />
              </View>
              <Text style={styles.kpiSub}>{metrics?.collegeCompletionPercentage}% Completed</Text>
            </TouchableOpacity>

            {/* Departments Active */}
            <TouchableOpacity
              style={styles.kpiCard}
              onPress={() => onNavigateTo('Departments')}
              activeOpacity={0.8}
            >
              <View style={[styles.kpiIconBox, { backgroundColor: Colors.purpleSoft }]}>
                <Ionicons name="business" size={20} color={Colors.purple} />
              </View>
              <Text style={styles.kpiValue}>{metrics?.totalDepartments || 21} / {metrics?.totalDepartments || 21}</Text>
              <Text style={styles.kpiLabel}>Active Departments ➔</Text>
              <Text style={styles.kpiSub}>{metrics?.activeClassesCount || 84} Active Class Sections</Text>
            </TouchableOpacity>

            {/* Condonation Shortages */}
            <TouchableOpacity
              style={[styles.kpiCard, { borderColor: Colors.absentBorder, backgroundColor: Colors.absentSoft }]}
              onPress={() => onNavigateTo('PrincipalReports')}
              activeOpacity={0.8}
            >
              <View style={[styles.kpiIconBox, { backgroundColor: '#FEE2E2' }]}>
                <Ionicons name="alert-circle" size={20} color={Colors.absentDark} />
              </View>
              <Text style={[styles.kpiValue, { color: Colors.absentDark }]}>
                {metrics?.totalCondonationShortages || 18}
              </Text>
              <Text style={styles.kpiLabel}>Shortage Alerts (&lt;75%) ➔</Text>
              <Text style={[styles.kpiSub, { color: Colors.absentDark }]}>Condonation Review</Text>
            </TouchableOpacity>
          </View>

          {/* Department-Wise Roll Call Progress */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.sectionTitle}>Department Roll Call Completion Today</Text>
                <Text style={styles.sectionSub}>Calculated based on scheduled teaching sessions</Text>
              </View>
              <TouchableOpacity onPress={() => onNavigateTo('Departments')} activeOpacity={0.7}>
                <Text style={styles.viewAllText}>View All ({deptSummaries.length || 21}) ➔</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.deptList}>
              {deptSummaries.slice(0, 5).map((dept) => (
                <View key={dept.departmentId} style={styles.deptRow}>
                  <View style={[styles.deptColorDot, { backgroundColor: dept.color }]} />
                  <View style={styles.deptInfo}>
                    <Text style={styles.deptName}>{dept.name}</Text>
                    <Text style={styles.deptMeta}>
                      HOD: {dept.hodName} • Code {dept.deptCode}
                    </Text>
                    {/* Progress track */}
                    <View style={styles.deptProgressTrack}>
                      <View
                        style={[
                          styles.deptProgressBar,
                          {
                            width: `${dept.attendanceCompletionPercentage}%`,
                            backgroundColor:
                              dept.attendanceCompletionPercentage === 100
                                ? Colors.presentDark
                                : Colors.primary,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.deptStat}>
                    <Text
                      style={[
                        styles.statVal,
                        {
                          color:
                            dept.todayAttendanceRate >= 93
                              ? Colors.presentDark
                              : Colors.text,
                        },
                      ]}
                    >
                      {dept.todayAttendanceRate}%
                    </Text>
                    <Text style={styles.statLabel}>
                      {dept.todaySubmittedSessions}/{dept.todayExpectedSessions} Logged
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Quick Oversight Shortcuts */}
          <View style={styles.shortcutsRow}>
            <TouchableOpacity
              style={styles.shortcutTile}
              onPress={() => onNavigateTo('Departments')}
              activeOpacity={0.8}
            >
              <View style={[styles.shortcutIcon, { backgroundColor: Colors.primarySoft }]}>
                <Ionicons name="business" size={22} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.shortcutTitle}>Department Directory</Text>
                <Text style={styles.shortcutSub}>Inspect faculty, student counts & HODs</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shortcutTile}
              onPress={() => onNavigateTo('PrincipalAttendance')}
              activeOpacity={0.8}
            >
              <View style={[styles.shortcutIcon, { backgroundColor: Colors.presentSoft }]}>
                <Ionicons name="checkbox" size={22} color={Colors.presentDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.shortcutTitle}>Attendance Oversight</Text>
                <Text style={styles.shortcutSub}>College-wide roll calls & student tallies</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shortcutTile}
              onPress={() => onNavigateTo('PrincipalReports')}
              activeOpacity={0.8}
            >
              <View style={[styles.shortcutIcon, { backgroundColor: Colors.purpleSoft }]}>
                <Ionicons name="bar-chart" size={22} color={Colors.purple} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.shortcutTitle}>Accreditation Reports</Text>
                <Text style={styles.shortcutSub}>AICTE, NBA & university audit data</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* College-Wide Activity Timeline */}
          <View style={[styles.section, { marginTop: 14 }]}>
            <View style={styles.sectionHeader}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.sectionTitle}>College Operational Activity Stream</Text>
                <Text style={styles.sectionSub}>Live audit trail of submissions, approvals, and decisions</Text>
              </View>
              <Badge label="LIVE AUDIT" variant="neutral" size="sm" />
            </View>

            <View style={styles.activityList}>
              {activities.length === 0 ? (
                <Text style={{ textAlign: 'center', padding: 16, color: Colors.textMuted }}>
                  No recent audit activity recorded today.
                </Text>
              ) : (
                activities.slice(0, 6).map((act) => {
                  const isApproval = act.eventType === 'ATTENDANCE_APPROVED';
                  const isReject = act.eventType === 'ATTENDANCE_REJECTED';
                  const isSub = act.eventType === 'SUBSTITUTION_ASSIGNED';

                  return (
                    <View key={act.id} style={styles.activityRow}>
                      <View
                        style={[
                          styles.activityDot,
                          {
                            backgroundColor: isApproval
                              ? Colors.presentDark
                              : isReject
                              ? Colors.absentDark
                              : isSub
                              ? Colors.purple
                              : Colors.primary,
                          },
                        ]}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.activityDesc}>{act.description}</Text>
                        <Text style={styles.activityMeta}>
                          {act.actor} • {act.departmentName}
                        </Text>
                      </View>
                      <Text style={styles.activityTime}>
                        {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </View>
                  );
                })
              )}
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
  header: {
    backgroundColor: Colors.surface,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: 14,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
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
  title: {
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
    flexWrap: 'wrap',
    gap: 8,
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
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  kpiCard: {
    flex: 1,
    minWidth: 150,
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  kpiIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  kpiLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  kpiSub: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 4,
  },
  progressTrack: {
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    marginTop: 6,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  sectionSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  deptList: {
    gap: 10,
  },
  deptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
  },
  deptColorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  deptInfo: {
    flex: 1,
  },
  deptName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  deptMeta: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  deptProgressTrack: {
    height: 3,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 2,
    marginTop: 6,
    width: '90%',
    overflow: 'hidden',
  },
  deptProgressBar: {
    height: '100%',
  },
  deptStat: {
    alignItems: 'flex-end',
  },
  statVal: {
    fontSize: 15,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  shortcutsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  shortcutTile: {
    flex: 1,
    minWidth: 240,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  shortcutIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  shortcutSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  activityList: {
    gap: 10,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
    gap: 10,
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  activityDesc: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  activityMeta: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 1,
  },
  activityTime: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
  },
});
