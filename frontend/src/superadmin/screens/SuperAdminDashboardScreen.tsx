import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  useWindowDimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SuperAdminTheme } from '../theme';
import { ERPSummaryMetrics, DepartmentFullOverview } from '../types/superadmin';
import { superAdminService } from '../services/superAdminService';
import { AdminDonutChart } from '../components/AdminDonutChart';
import { AdminBarChart, BarChartItem } from '../components/AdminBarChart';
import { AdminLineChart, LineChartPoint } from '../components/AdminLineChart';
import { AttendanceSession } from '../../types/attendance';
import { useNow, formatWeekdayDateIST, getNow, getTodayIST } from '../../utils/dateTime';
import { ScreenId } from '../../utils/permissions';
import { DisabledTooltipButton } from '../components/DisabledTooltipButton';

export interface SuperAdminDashboardScreenProps {
  onNavigateTo?: (screen: ScreenId) => void;
  onNavigate?: (screen: any) => void;
}

export const SuperAdminDashboardScreen: React.FC<SuperAdminDashboardScreenProps> = ({
  onNavigateTo,
  onNavigate,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const { now, todayDateStr } = useNow();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [metrics, setMetrics] = useState<ERPSummaryMetrics | null>(null);
  const [departments, setDepartments] = useState<DepartmentFullOverview[]>([]);
  const [allSessions, setAllSessions] = useState<AttendanceSession[]>([]);
  const [pendingSessions, setPendingSessions] = useState<AttendanceSession[]>([]);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [actionErrorMsg, setActionErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setActionErrorMsg(null);

      const [m, depts, sessions] = await Promise.all([
        superAdminService.getSummaryMetrics(),
        superAdminService.getDepartmentsOverview(),
        superAdminService.getAllAttendanceSessions(),
      ]);
      setMetrics(m);
      setDepartments(depts);
      setAllSessions(sessions);

      // Pending submitted or resubmitted sessions awaiting review
      const pending = sessions.filter(
        (s) => s.status === 'PENDING' || s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED'
      );
      setPendingSessions(pending);
    } catch (e: any) {
      console.error('Failed to load super admin dashboard metrics', e);
      setActionErrorMsg(e.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Actions for Review Queue (with Super Admin 403 gap handling)
  const handleApproveSession = async (sessionId: string) => {
    try {
      setActionLoadingId(sessionId);
      setActionErrorMsg(null);
      await superAdminService.updateSessionStatus(sessionId, 'ACCEPTED');
      setPendingSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (e: any) {
      setActionErrorMsg(e.message || 'Failed to approve session. Role HOD required by backend.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectSession = async (sessionId: string) => {
    Alert.alert(
      'Confirm Rejection',
      'Are you sure you want to return this attendance session to faculty for correction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject Session',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoadingId(sessionId);
              setActionErrorMsg(null);
              await superAdminService.updateSessionStatus(sessionId, 'REJECTED');
              setPendingSessions((prev) => prev.filter((s) => s.id !== sessionId));
            } catch (e: any) {
              setActionErrorMsg(e.message || 'Failed to reject session. Role HOD required by backend.');
            } finally {
              setActionLoadingId(null);
            }
          },
        },
      ]
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={SuperAdminTheme.sidebarGreen} />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  // Real Database derived figures
  const todaySessions = allSessions.filter((s) => s.sessionDate === todayDateStr);
  const overallAttendance = metrics?.overallAttendancePercentage ?? 0;
  const sessionsTodayCount = todaySessions.length;
  const totalClassesCount = metrics?.totalClasses ?? departments.reduce((acc, d) => acc + d.classesCount, 0);
  const pendingCount = pendingSessions.length;
  const below75Count = departments.filter((d) => (d.attendancePercentage ?? 0) < 75).length;

  // Donut 1: Attendance Mix Today (OD strictly counted as Present)
  const todayPresent = todaySessions.reduce((sum, s) => sum + (s.presentCount || 0), 0);
  const todayAbsent = todaySessions.reduce((sum, s) => sum + (s.absentCount || 0), 0);
  const todayOD = todaySessions.reduce((sum, s) => sum + (s.odCount || 0), 0);
  const todayMarked = todayPresent + todayAbsent + todayOD;

  const attendanceMixSegments =
    todayMarked > 0
      ? [
          {
            percent: Math.round((todayPresent / todayMarked) * 100),
            color: SuperAdminTheme.successGreen,
            label: 'Present',
          },
          {
            percent: Math.round((todayAbsent / todayMarked) * 100),
            color: SuperAdminTheme.brick,
            label: 'Absent',
          },
          {
            percent: Math.round((todayOD / todayMarked) * 100),
            color: SuperAdminTheme.marigold,
            label: 'On duty',
          },
        ]
      : [
          { percent: 0, color: SuperAdminTheme.successGreen, label: 'Present' },
          { percent: 0, color: SuperAdminTheme.brick, label: 'Absent' },
          { percent: 0, color: SuperAdminTheme.marigold, label: 'On duty' },
        ];

  // Donut 2: Session Lifecycle
  const totalSessionsCount = allSessions.length;
  const finalCount = allSessions.filter((s) => s.status === 'FINAL' || s.academicStatus === 'FINAL').length;
  const acceptedCount = allSessions.filter((s) => s.status === 'ACCEPTED' || s.academicStatus === 'ACCEPTED').length;
  const submittedCount = allSessions.filter(
    (s) => s.status === 'PENDING' || s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED'
  ).length;
  const rejectedCount = allSessions.filter((s) => s.status === 'REJECTED' || s.academicStatus === 'REJECTED').length;
  const draftCount = allSessions.filter((s) => s.status === 'DRAFT' || s.academicStatus === 'DRAFT').length;

  const sessionLifecycleSegments =
    totalSessionsCount > 0
      ? [
          {
            percent: Math.round((finalCount / totalSessionsCount) * 100),
            color: SuperAdminTheme.sidebarGreen,
            label: 'Final',
          },
          {
            percent: Math.round((acceptedCount / totalSessionsCount) * 100),
            color: '#2D6B58',
            label: 'Accepted',
          },
          {
            percent: Math.round((submittedCount / totalSessionsCount) * 100),
            color: '#5FA391',
            label: 'Submitted',
          },
          {
            percent: Math.round((rejectedCount / totalSessionsCount) * 100),
            color: SuperAdminTheme.brick,
            label: 'Rejected',
          },
          {
            percent: Math.round((draftCount / totalSessionsCount) * 100),
            color: '#D8CEBC',
            label: 'Draft',
          },
        ]
      : [
          { percent: 0, color: SuperAdminTheme.sidebarGreen, label: 'Final' },
          { percent: 0, color: '#2D6B58', label: 'Accepted' },
          { percent: 0, color: '#5FA391', label: 'Submitted' },
          { percent: 0, color: SuperAdminTheme.brick, label: 'Rejected' },
          { percent: 0, color: '#D8CEBC', label: 'Draft' },
        ];

  // Bar Chart: Top departments
  const barChartData: BarChartItem[] = departments.slice(0, 6).map((d) => ({
    id: d.department.id,
    label: d.department.code,
    value: d.attendancePercentage ?? 0,
  }));

  // Line Chart: Last 5 teaching days
  const lineChartData: LineChartPoint[] =
    metrics?.dailyTrend && metrics.dailyTrend.length > 0
      ? metrics.dailyTrend.slice(-5).map((t: { date: string; percentage: number }) => ({
          date: t.date,
          value: t.percentage,
        }))
      : [];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {actionErrorMsg ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{actionErrorMsg}</Text>
        </View>
      ) : null}

      {/* 5 Top KPI Cards Row */}
      <View style={styles.kpiRow}>
        {/* KPI 1 */}
        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Institution attendance</Text>
          <Text style={styles.kpiValue}>{overallAttendance}%</Text>
          <Text style={[styles.kpiSub, { color: SuperAdminTheme.successGreen }]}>Present + OD</Text>
        </View>

        {/* KPI 2 */}
        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Sessions today</Text>
          <Text style={styles.kpiValue}>{sessionsTodayCount}</Text>
          <Text style={[styles.kpiSub, { color: SuperAdminTheme.marigold }]}>
            of {totalClassesCount > 0 ? totalClassesCount * 2 : 168} scheduled
          </Text>
        </View>

        {/* KPI 3 */}
        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Academic classes</Text>
          <Text style={styles.kpiValue}>{totalClassesCount}</Text>
          <Text style={styles.kpiSub}>{departments.length} departments</Text>
        </View>

        {/* KPI 4 */}
        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Pending reviews</Text>
          <Text style={styles.kpiValue}>{pendingCount}</Text>
          <Text style={styles.kpiSub}>Waiting for review</Text>
        </View>

        {/* KPI 5 */}
        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Below 75%</Text>
          <Text style={styles.kpiValue}>{below75Count}</Text>
          <Text style={[styles.kpiSub, { color: SuperAdminTheme.brick }]}>Departments</Text>
        </View>
      </View>

      {/* Charts Grid: 2x2 */}
      <View style={styles.chartsGrid}>
        {/* Row 1, Left: Attendance Mix */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Attendance mix today</Text>
          <AdminDonutChart
            segments={attendanceMixSegments}
            centerValue={todayMarked > 0 ? `${overallAttendance}%` : '0%'}
          />
        </View>

        {/* Row 1, Right: Session Lifecycle */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Session lifecycle</Text>
          <AdminDonutChart
            segments={sessionLifecycleSegments}
            centerValue={totalSessionsCount.toString()}
          />
        </View>

        {/* Row 2, Left: Top Departments */}
        <View style={styles.chartCard}>
          <AdminBarChart
            title="Top departments"
            subtitle="Line marks the 75% requirement"
            data={barChartData}
            benchmark={75}
          />
        </View>

        {/* Row 2, Right: Last 5 teaching days */}
        <View style={styles.chartCard}>
          <AdminLineChart
            title="Last 5 teaching days"
            data={lineChartData}
            benchmark={75}
          />
        </View>
      </View>

      {/* Waiting for review Section Card */}
      <View style={styles.reviewCard}>
        <Text style={styles.reviewCardTitle}>Waiting for review</Text>

        {pendingSessions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Nothing here yet</Text>
          </View>
        ) : (
          <View style={styles.reviewList}>
            {pendingSessions.slice(0, 5).map((session) => (
              <View key={session.id} style={styles.reviewRow}>
                <View style={styles.reviewLeft}>
                  <Text style={styles.reviewClass}>
                    {session.className || 'CSE · Year 2 · A'} · {session.periodId || 'P1'}
                  </Text>
                  <Text style={styles.reviewFaculty}>
                    {session.facultyName || 'Dr. Rajesh Sharma'}
                  </Text>
                </View>

                <View style={styles.reviewActions}>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusPillText}>{session.academicStatus || 'Submitted'}</Text>
                  </View>

                  <DisabledTooltipButton
                    label="Reject"
                    variant="danger"
                    size="sm"
                    tooltipText="Not available for this account yet"
                    disabled={true}
                    onPress={() => handleRejectSession(session.id)}
                  />

                  <DisabledTooltipButton
                    label="Accept"
                    variant="primary"
                    size="sm"
                    tooltipText="Not available for this account yet"
                    disabled={true}
                    onPress={() => handleApproveSession(session.id)}
                    style={{ marginLeft: 8 }}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: SuperAdminTheme.paper,
  },
  scrollContent: {
    paddingHorizontal: 32,
    paddingBottom: 48,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: SuperAdminTheme.paper,
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  errorBanner: {
    backgroundColor: '#FDE8E4',
    borderColor: SuperAdminTheme.brick,
    borderWidth: 1,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorBannerText: {
    color: SuperAdminTheme.brick,
    fontSize: 13,
    fontFamily: SuperAdminTheme.fontBody,
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 20,
  },
  kpiCard: {
    flex: 1,
    minWidth: 170,
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 18,
    justifyContent: 'space-between',
  },
  kpiTitle: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    fontWeight: '500',
    marginBottom: 8,
  },
  kpiValue: {
    fontSize: 34,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    marginBottom: 6,
  },
  kpiSub: {
    fontSize: 12,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    fontWeight: '500',
  },
  chartsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    marginBottom: 24,
  },
  chartCard: {
    flex: 1,
    minWidth: 440,
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 20,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    marginBottom: 4,
  },
  reviewCard: {
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 24,
  },
  reviewCardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    marginBottom: 16,
  },
  reviewList: {
    gap: 12,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#EFEBE3',
  },
  reviewLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 32,
  },
  reviewClass: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
    minWidth: 160,
  },
  reviewFaculty: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  reviewActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    backgroundColor: '#FCE9C8',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 8,
  },
  statusPillText: {
    color: '#8D5B00',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
});
