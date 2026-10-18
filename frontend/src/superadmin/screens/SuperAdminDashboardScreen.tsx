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
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../theme/colors';
import { ERPSummaryMetrics, DepartmentFullOverview } from '../types/superadmin';
import { superAdminService } from '../services/superAdminService';
import { ScreenId } from '../../utils/permissions';
import { AdminDonutChart } from '../components/AdminDonutChart';
import { AdminBarChart } from '../components/AdminBarChart';
import { AdminLineChart } from '../components/AdminLineChart';
import { AttendanceSession } from '../../types/attendance';
import {
  useNow,
  formatTimeIST,
  formatWeekdayDateIST,
  formatWeekdayShortDateIST,
  getTodayIST,
  getNow,
} from '../../utils/dateTime';

interface SuperAdminDashboardScreenProps {
  onNavigateTo: (screen: ScreenId) => void;
}

export const SuperAdminDashboardScreen: React.FC<SuperAdminDashboardScreenProps> = ({
  onNavigateTo,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const { now, formattedDate, greeting, todayDateStr } = useNow();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [metrics, setMetrics] = useState<ERPSummaryMetrics | null>(null);
  const [departments, setDepartments] = useState<DepartmentFullOverview[]>([]);
  const [allSessions, setAllSessions] = useState<AttendanceSession[]>([]);
  const [pendingSessions, setPendingSessions] = useState<AttendanceSession[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date>(getNow());
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [actionErrorMsg, setActionErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setActionSuccessMsg(null);
      setActionErrorMsg(null);

      const [m, depts, sessions] = await Promise.all([
        superAdminService.getSummaryMetrics(),
        superAdminService.getDepartmentsOverview(),
        superAdminService.getAllAttendanceSessions(),
      ]);
      setMetrics(m);
      setDepartments(depts);
      setAllSessions(sessions);
      setLastUpdated(getNow());

      // Pending submitted or resubmitted sessions awaiting review
      const pending = sessions.filter(
        (s) => s.status === 'PENDING' || s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED'
      );
      setPendingSessions(pending);
    } catch (e: any) {
      console.error('Failed to load super admin dashboard metrics', e);
      setActionErrorMsg(e.message || 'Unable to load dashboard data. Retrying may resolve the issue.');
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

  const handleApproveSession = async (sessionId: string) => {
    try {
      setActionLoadingId(sessionId);
      setActionSuccessMsg(null);
      setActionErrorMsg(null);
      await superAdminService.updateSessionStatus(sessionId, 'ACCEPTED');
      setPendingSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setActionSuccessMsg(`Session ${sessionId} successfully accepted and moved to ACCEPTED lifecycle state.`);
    } catch (e: any) {
      setActionErrorMsg(e.message || 'Failed to approve session');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectSession = async (sessionId: string) => {
    try {
      setActionLoadingId(sessionId);
      setActionSuccessMsg(null);
      setActionErrorMsg(null);
      await superAdminService.updateSessionStatus(sessionId, 'REJECTED');
      setPendingSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setActionSuccessMsg(`Session ${sessionId} marked REJECTED and returned to faculty for correction.`);
    } catch (e: any) {
      setActionErrorMsg(e.message || 'Failed to reject session');
    } finally {
      setActionLoadingId(null);
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.chalkboardGreen} />
        <Text style={styles.loadingText}>Loading Admin Command Center...</Text>
        <Text style={styles.loadingSub}>Retrieving campus metrics, departments, and attendance rates.</Text>
      </View>
    );
  }

  // Derived metrics strictly from real database records (Asia/Kolkata)
  const todaySessions = allSessions.filter((s) => s.sessionDate === todayDateStr);
  const overallAttendance = metrics?.overallAttendancePercentage ?? 0;
  const sessionsCount = todaySessions.length;
  const totalClasses = metrics?.totalClasses ?? departments.reduce((acc, d) => acc + d.classesCount, 0);
  const pendingCount = pendingSessions.length;
  const below75Count = departments.filter((d) => (d.attendancePercentage ?? 0) < 75).length;

  // Donut chart segments for Attendance Mix Today (OD strictly counted as Present)
  const todayPresent = todaySessions.reduce((sum, s) => sum + (s.presentCount || 0), 0);
  const todayAbsent = todaySessions.reduce((sum, s) => sum + (s.absentCount || 0), 0);
  const todayOD = todaySessions.reduce((sum, s) => sum + (s.odCount || 0), 0);
  const todayMarked = todayPresent + todayAbsent + todayOD;

  const attendanceMixSegments =
    todayMarked > 0
      ? [
          {
            percent: Math.round((todayPresent / todayMarked) * 100),
            color: Colors.linkGreen,
            label: 'Present',
            count: todayPresent,
          },
          {
            percent: Math.round((todayAbsent / todayMarked) * 100),
            color: Colors.brick,
            label: 'Absent',
            count: todayAbsent,
          },
          {
            percent: Math.max(
              0,
              100 -
                Math.round((todayPresent / todayMarked) * 100) -
                Math.round((todayAbsent / todayMarked) * 100)
            ),
            color: Colors.marigold,
            label: 'On duty (P)',
            count: todayOD,
          },
        ]
      : [
          { percent: 0, color: Colors.linkGreen, label: 'Present', count: 0 },
          { percent: 0, color: Colors.brick, label: 'Absent', count: 0 },
          { percent: 0, color: Colors.marigold, label: 'On duty (P)', count: 0 },
        ];

  // Donut chart segments for Session Lifecycle (Sum of legend counts strictly equals centerValue)
  const lockedCount = todaySessions.filter((s) => (s as any).status === 'LOCKED' || s.academicStatus === 'FINAL').length;
  const acceptedCount = todaySessions.filter((s) => s.status === 'ACCEPTED' || s.academicStatus === 'ACCEPTED').length;
  const submittedCount = todaySessions.filter(
    (s) => s.status === 'PENDING' || s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED'
  ).length;
  const rejectedCount = todaySessions.filter((s) => s.status === 'REJECTED' || s.academicStatus === 'REJECTED').length;
  const draftCount = todaySessions.filter((s) => s.status === 'DRAFT' || s.academicStatus === 'DRAFT').length;
  const totalTodaySessions = todaySessions.length;

  const sessionLifecycleSegments =
    totalTodaySessions > 0
      ? [
          {
            percent: Math.round((lockedCount / totalTodaySessions) * 100),
            color: Colors.linkGreen,
            label: 'Final (Locked)',
            count: lockedCount,
          },
          {
            percent: Math.round((acceptedCount / totalTodaySessions) * 100),
            color: '#2D6B58',
            label: 'Accepted',
            count: acceptedCount,
          },
          {
            percent: Math.round((submittedCount / totalTodaySessions) * 100),
            color: Colors.marigold,
            label: 'Submitted',
            count: submittedCount,
          },
          {
            percent: Math.round((rejectedCount / totalTodaySessions) * 100),
            color: Colors.brick,
            label: 'Rejected',
            count: rejectedCount,
          },
          {
            percent: Math.max(
              0,
              100 -
                Math.round((lockedCount / totalTodaySessions) * 100) -
                Math.round((acceptedCount / totalTodaySessions) * 100) -
                Math.round((submittedCount / totalTodaySessions) * 100) -
                Math.round((rejectedCount / totalTodaySessions) * 100)
            ),
            color: '#A8A29E',
            label: 'Draft',
            count: draftCount,
          },
        ]
      : [
          { percent: 0, color: Colors.linkGreen, label: 'Final (Locked)', count: 0 },
          { percent: 0, color: '#2D6B58', label: 'Accepted', count: 0 },
          { percent: 0, color: Colors.marigold, label: 'Submitted', count: 0 },
          { percent: 0, color: Colors.brick, label: 'Rejected', count: 0 },
          { percent: 0, color: '#A8A29E', label: 'Draft', count: 0 },
        ];

  // Bar chart items for top departments attendance comparison
  const barChartData = departments.slice(0, 6).map((d) => ({
    id: d.department.id,
    label: d.department.code,
    sublabel: d.department.name,
    value: d.attendancePercentage ?? 0,
  }));

  // Line chart trend points (Past 5 days in Asia/Kolkata computed strictly from session records)
  const trendLineData = [4, 3, 2, 1, 0].map((offset) => {
    const d = new Date(now.getTime() - offset * 86400000);
    const dateStr = getTodayIST(d);
    const dayLabel = formatWeekdayShortDateIST(d);
    const daySessions = allSessions.filter((s) => s.sessionDate === dateStr);
    let dayPresent = 0;
    let dayMarked = 0;
    daySessions.forEach((s) => {
      dayPresent += (s.presentCount || 0) + (s.odCount || 0);
      dayMarked += s.totalStudents || (s.presentCount || 0) + (s.absentCount || 0) + (s.odCount || 0);
    });
    const rate = dayMarked > 0 ? Math.min(100, Math.max(0, Math.round((dayPresent / dayMarked) * 100))) : 0;
    return {
      date: dayLabel,
      value: rate,
    };
  });

  return (
    <ScrollView
      style={styles.mainContainer}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* ── Top Header Row ── */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.greetingTitle}>{greeting}</Text>
          <Text style={styles.headerDateSubtitle}>
            {formattedDate} · All {departments.length} academic departments (Asia/Kolkata)
          </Text>
          <Text style={styles.lastUpdatedText}>
            Last updated {formatTimeIST(lastUpdated)} (Asia/Kolkata)
          </Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.actionBtnOutline}
            onPress={() => onNavigateTo('SuperAdminStorage')}
            activeOpacity={0.75}
            accessibilityLabel="Open storage engine"
          >
            <Ionicons name="server-outline" size={15} color={Colors.ink} />
            <Text style={styles.actionBtnOutlineText}>Storage Engine</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtnPrimary}
            onPress={loadData}
            activeOpacity={0.8}
            accessibilityLabel="Refresh campus metrics"
          >
            <Ionicons name="refresh" size={15} color="#132B23" />
            <Text style={styles.actionBtnPrimaryText}>Refresh</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Notifications / Alerts */}
      {actionSuccessMsg ? (
        <View style={styles.bannerSuccess}>
          <Ionicons name="checkmark-circle" size={18} color={Colors.linkGreen} />
          <Text style={styles.bannerSuccessText}>{actionSuccessMsg}</Text>
        </View>
      ) : null}

      {actionErrorMsg ? (
        <View style={styles.bannerError}>
          <Ionicons name="alert-circle" size={18} color={Colors.brick} />
          <Text style={styles.bannerErrorText}>{actionErrorMsg}</Text>
        </View>
      ) : null}

      {/* ── Row 1: Top 4 Primary Stat Cards ── */}
      <View style={[styles.statRow, isDesktop ? styles.statRowDesktop : styles.statRowMobile]}>
        {/* Card 1: Overall Attendance */}
        <TouchableOpacity
          style={styles.statCard}
          onPress={() => onNavigateTo('SuperAdminStudents')}
          activeOpacity={0.85}
          accessibilityLabel={`Overall attendance ${overallAttendance} percent`}
        >
          <View style={styles.statCardHeader}>
            <Text style={styles.statCardLabel}>Overall attendance</Text>
            <View style={styles.badgeGreen}>
              <Text style={styles.badgeGreenText}>OD = Present</Text>
            </View>
          </View>
          <Text style={styles.statCardValue}>{overallAttendance}%</Text>
          <Text style={styles.statCardSub}>Across all {departments.length} departments</Text>
        </TouchableOpacity>

        {/* Card 2: Sessions Submitted */}
        <TouchableOpacity
          style={styles.statCard}
          onPress={() => onNavigateTo('SuperAdminAttendance')}
          activeOpacity={0.85}
          accessibilityLabel={`Sessions recorded: ${sessionsCount}`}
        >
          <View style={styles.statCardHeader}>
            <Text style={styles.statCardLabel}>Sessions today</Text>
            <View style={styles.badgeAmber}>
              <Text style={styles.badgeAmberText}>{submittedCount + acceptedCount + lockedCount} recorded</Text>
            </View>
          </View>
          <Text style={styles.statCardValue}>{sessionsCount}</Text>
          <Text style={styles.statCardSub}>{sessionsCount} conducted today across {totalClasses} classes</Text>
        </TouchableOpacity>

        {/* Card 3: Pending Reviews */}
        <TouchableOpacity
          style={styles.statCard}
          onPress={() => onNavigateTo('SuperAdminAttendance')}
          activeOpacity={0.85}
          accessibilityLabel={`Pending reviews: ${pendingCount}`}
        >
          <View style={styles.statCardHeader}>
            <Text style={styles.statCardLabel}>Pending reviews</Text>
            <View style={styles.badgeRed}>
              <Text style={styles.badgeRedText}>{pendingCount} in queue</Text>
            </View>
          </View>
          <Text style={styles.statCardValue}>{pendingCount}</Text>
          <Text style={styles.statCardSub}>Submitted & awaiting clearance</Text>
        </TouchableOpacity>

        {/* Card 4: Below 75% */}
        <TouchableOpacity
          style={styles.statCard}
          onPress={() => onNavigateTo('SuperAdminDepartments')}
          activeOpacity={0.85}
          accessibilityLabel={`Departments below 75% threshold: ${below75Count}`}
        >
          <View style={styles.statCardHeader}>
            <Text style={styles.statCardLabel}>Departments below 75%</Text>
            <View style={styles.badgeRed}>
              <Text style={styles.badgeRedText}>Shortage</Text>
            </View>
          </View>
          <Text style={styles.statCardValue}>{below75Count}</Text>
          <Text style={styles.statCardSub}>{below75Count} of {departments.length} departments below cutoff</Text>
        </TouchableOpacity>
      </View>

      {/* ── Row 2: Analytics Cards (Donuts + Bar Comparison) ── */}
      <View style={[styles.analyticsGrid, isDesktop ? styles.analyticsGridDesktop : styles.analyticsGridStacked]}>
        {/* Card A: Attendance mix today */}
        <View style={styles.analyticsCard}>
          <View style={styles.cardHeaderGroup}>
            <Text style={styles.analyticsCardTitle}>Attendance mix today</Text>
            <Text style={styles.analyticsCardSubtitle}>Distribution of roll calls marked (OD counted as present)</Text>
          </View>

          <View style={styles.donutContainer}>
            <AdminDonutChart
              size={150}
              strokeWidth={15}
              segments={attendanceMixSegments}
              centerValue={String(todayMarked)}
              centerLabel="Marked"
              showLegend={true}
            />
          </View>
        </View>

        {/* Card B: Session lifecycle */}
        <View style={styles.analyticsCard}>
          <View style={styles.cardHeaderGroup}>
            <Text style={styles.analyticsCardTitle}>Session lifecycle</Text>
            <Text style={styles.analyticsCardSubtitle}>Status of scheduled sessions (Final is permanently locked)</Text>
          </View>

          <View style={styles.donutContainer}>
            <AdminDonutChart
              size={150}
              strokeWidth={15}
              segments={sessionLifecycleSegments}
              centerValue={String(totalTodaySessions)}
              centerLabel="Sessions"
              showLegend={true}
            />
          </View>
        </View>

        {/* Card C: Horizontal Bar Comparison */}
        <View style={styles.analyticsCard}>
          <AdminBarChart
            title="Department attendance comparison"
            subtitle="Comparing branch rates against 75% minimum threshold"
            data={barChartData}
            benchmark={75}
            benchmarkLabel="75% Statutory Cutoff"
            isCard={false}
          />
          <TouchableOpacity
            style={styles.viewAllDeptsLink}
            onPress={() => onNavigateTo('SuperAdminDepartments')}
            accessibilityLabel={`View all ${departments.length} departments`}
          >
            <Text style={styles.viewAllDeptsLinkText}>View all {departments.length} departments →</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Row 3: Temporal Attendance Trend Line Chart ── */}
      <View style={styles.trendChartSection}>
        <AdminLineChart
          title="Collegiate Attendance Trend (Past 5 Days)"
          subtitle="Real-time daily percentage aggregated across all departments in Asia/Kolkata timezone"
          data={trendLineData}
          benchmark={75}
          strokeColor={Colors.linkGreen}
          height={170}
        />
      </View>

      {/* ── Row 4: Waiting for Approval Queue ── */}
      <View style={styles.approvalCard}>
        <View style={styles.cardHeaderFlex}>
          <View>
            <Text style={styles.analyticsCardTitle}>Waiting for review & approval</Text>
            <Text style={styles.analyticsCardSubtitle}>
              {pendingSessions.length} session(s) pending administrative clearance
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => onNavigateTo('SuperAdminAttendance')}
            accessibilityLabel="View all sessions in reviews"
          >
            <Text style={styles.viewAllLink}>View all sessions →</Text>
          </TouchableOpacity>
        </View>

        {pendingSessions.length === 0 ? (
          <View style={styles.emptyApprovalBox}>
            <Ionicons name="checkmark-circle-outline" size={36} color={Colors.linkGreen} />
            <Text style={styles.emptyApprovalTitle}>Queue clear</Text>
            <Text style={styles.emptyApprovalSubtitle}>
              All submitted attendance sessions have been reviewed and accepted.
            </Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.horizontalScroll}>
            <View style={styles.tableContent}>
              {/* Table Header */}
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.thText, { width: 180 }]}>SESSION / SUBJECT</Text>
                <Text style={[styles.thText, { width: 160 }]}>FACULTY</Text>
                <Text style={[styles.thText, { width: 140 }]}>DEPT & CLASS</Text>
                <Text style={[styles.thText, { width: 120 }]}>PERIOD</Text>
                <Text style={[styles.thText, { width: 150, textAlign: 'right' }]}>ACTIONS</Text>
              </View>

              {/* Table Rows */}
              {pendingSessions.map((session) => (
                <View key={session.id} style={styles.tableBodyRow}>
                  <View style={{ width: 180, paddingRight: Spacing.sm }}>
                    <Text style={styles.sessionCodeText}>{session.subjectCode}</Text>
                    <Text style={styles.sessionNameText} numberOfLines={1}>
                      {session.subjectName}
                    </Text>
                  </View>

                  <View style={{ width: 160, paddingRight: Spacing.sm }}>
                    <Text style={styles.facultyNameText} numberOfLines={1}>
                      {session.facultyName}
                    </Text>
                    <Text style={styles.facultySubText}>Teaching Faculty</Text>
                  </View>

                  <View style={{ width: 140 }}>
                    <Text style={styles.classText}>
                      {session.departmentId.replace('dept-', '').toUpperCase()} Yr-{session.year} Sec-{session.section}
                    </Text>
                    <Text style={styles.statsMiniText}>
                      {session.presentCount + (session.odCount || 0)}/{session.totalStudents} Present (OD={session.odCount || 0})
                    </Text>
                  </View>

                  <View style={{ width: 120 }}>
                    <Text style={styles.timeText}>{session.periodId || 'Period'}</Text>
                    <Text style={styles.dateSubText}>{session.sessionDate}</Text>
                  </View>

                  <View style={[styles.actionBtnRow, { width: 150, justifyContent: 'flex-end' }]}>
                    {actionLoadingId === session.id ? (
                      <ActivityIndicator size="small" color={Colors.linkGreen} />
                    ) : (
                      <>
                        <TouchableOpacity
                          style={styles.rejectBtn}
                          onPress={() => handleRejectSession(session.id)}
                          activeOpacity={0.7}
                          accessibilityLabel={`Reject session ${session.id}`}
                        >
                          <Text style={styles.rejectBtnText}>Reject</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.approveBtn}
                          onPress={() => handleApproveSession(session.id)}
                          activeOpacity={0.8}
                          accessibilityLabel={`Approve session ${session.id}`}
                        >
                          <Text style={styles.approveBtnText}>Approve</Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        )}
      </View>

      {/* ── Row 5: Super Admin Quick Module Shortcuts ── */}
      <View style={styles.quickModulesCard}>
        <Text style={styles.quickModulesTitle}>Institutional Modules</Text>
        <View style={styles.quickModulesGrid}>
          <TouchableOpacity
            style={styles.moduleTile}
            onPress={() => onNavigateTo('SuperAdminStaff')}
            activeOpacity={0.75}
            accessibilityLabel="Navigate to Students and Faculty directory"
          >
            <View style={[styles.moduleIconBox, { backgroundColor: '#E2F2E9' }]}>
              <Ionicons name="people" size={20} color="#16533D" />
            </View>
            <View>
              <Text style={styles.moduleTileTitle}>Students & Faculty</Text>
              <Text style={styles.moduleTileSub}>Manage rosters & credentials</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.moduleTile}
            onPress={() => onNavigateTo('SuperAdminTransfers')}
            activeOpacity={0.75}
            accessibilityLabel="Navigate to Section Transfers"
          >
            <View style={[styles.moduleIconBox, { backgroundColor: '#FCE9C8' }]}>
              <Ionicons name="swap-horizontal" size={20} color="#8D5B00" />
            </View>
            <View>
              <Text style={styles.moduleTileTitle}>Section Transfers</Text>
              <Text style={styles.moduleTileSub}>Approve student class reallocations</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.moduleTile}
            onPress={() => onNavigateTo('SuperAdminSubstitutions')}
            activeOpacity={0.75}
            accessibilityLabel="Navigate to Faculty Substitutions"
          >
            <View style={[styles.moduleIconBox, { backgroundColor: '#EDE6F6' }]}>
              <Ionicons name="git-branch" size={20} color="#5B3B8C" />
            </View>
            <View>
              <Text style={styles.moduleTileTitle}>Faculty Substitutions</Text>
              <Text style={styles.moduleTileSub}>Manage period cover allocations</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.moduleTile}
            onPress={() => onNavigateTo('SuperAdminClasses')}
            activeOpacity={0.75}
            accessibilityLabel="Navigate to Timetable and Classes"
          >
            <View style={[styles.moduleIconBox, { backgroundColor: '#EFE7D6' }]}>
              <Ionicons name="calendar" size={20} color="#1F2A27" />
            </View>
            <View>
              <Text style={styles.moduleTileTitle}>Timetable & Classes</Text>
              <Text style={styles.moduleTileSub}>Import CSV & allocate CCs</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.moduleTile}
            onPress={() => onNavigateTo('SuperAdminStudents')}
            activeOpacity={0.75}
            accessibilityLabel="Navigate to Live Attendance"
          >
            <View style={[styles.moduleIconBox, { backgroundColor: '#D8ECE4' }]}>
              <Ionicons name="pulse" size={20} color="#1E5E4F" />
            </View>
            <View>
              <Text style={styles.moduleTileTitle}>Live Attendance & Shortage</Text>
              <Text style={styles.moduleTileSub}>75% threshold tracking</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.moduleTile}
            onPress={() => onNavigateTo('SuperAdminStorage')}
            activeOpacity={0.75}
            accessibilityLabel="Navigate to Audit Log and Storage"
          >
            <View style={[styles.moduleIconBox, { backgroundColor: '#EDE6F6' }]}>
              <Ionicons name="shield-checkmark" size={20} color="#5B3B8C" />
            </View>
            <View>
              <Text style={styles.moduleTileTitle}>Audit Log & Storage</Text>
              <Text style={styles.moduleTileSub}>Immutable audit trace & JSON</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: Colors.paper,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.paper,
    padding: Spacing.xxxl,
  },
  loadingText: {
    fontSize: Typography.md,
    fontWeight: '700',
    color: Colors.ink,
    marginTop: Spacing.md,
  },
  loadingSub: {
    fontSize: Typography.xs,
    color: Colors.muted,
    marginTop: 4,
    textAlign: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    gap: Spacing.md,
    flexWrap: 'wrap',
  },
  headerLeft: {
    flex: 1,
    minWidth: 260,
  },
  greetingTitle: {
    fontSize: Typography.headline,
    fontWeight: '700',
    fontFamily: Typography.fontFamilyHeading,
    color: Colors.ink,
    letterSpacing: -0.5,
  },
  headerDateSubtitle: {
    fontSize: Typography.sm,
    color: Colors.muted,
    fontFamily: Typography.fontFamilyBody,
    marginTop: 4,
  },
  lastUpdatedText: {
    fontSize: Typography.xs,
    color: Colors.muted,
    fontFamily: Typography.fontFamilyMono,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  actionBtnOutline: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.sand,
    borderWidth: 1,
    borderColor: Colors.landingBorder,
    borderRadius: Radius.sm,
  },
  actionBtnOutlineText: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.ink,
  },
  actionBtnPrimary: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.marigold,
    borderRadius: Radius.sm,
  },
  actionBtnPrimaryText: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: '#132B23',
  },
  bannerSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    backgroundColor: '#D8ECE4',
    borderWidth: 1,
    borderColor: Colors.linkGreen,
    borderRadius: Radius.sm,
    marginBottom: Spacing.md,
  },
  bannerSuccessText: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.linkGreen,
    flex: 1,
  },
  bannerError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    backgroundColor: '#FCE8E2',
    borderWidth: 1,
    borderColor: Colors.brick,
    borderRadius: Radius.sm,
    marginBottom: Spacing.md,
  },
  bannerErrorText: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.brick,
    flex: 1,
  },
  statRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  statRowDesktop: {
    flexDirection: 'row',
  },
  statRowMobile: {
    flexWrap: 'wrap',
  },
  statCard: {
    flex: 1,
    minWidth: 170,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 110,
    justifyContent: 'space-between',
  },
  statCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statCardLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  badgeGreen: {
    backgroundColor: '#D8ECE4',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  badgeGreenText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.linkGreen,
  },
  badgeAmber: {
    backgroundColor: '#FCE9C8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  badgeAmberText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#7D4E00',
  },
  badgeRed: {
    backgroundColor: '#FCE8E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  badgeRedText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.brick,
  },
  statCardValue: {
    fontSize: 28,
    fontWeight: '800',
    fontFamily: Typography.fontFamilyHeading,
    color: Colors.ink,
    marginTop: 6,
    marginBottom: 2,
  },
  statCardSub: {
    fontSize: 11,
    color: Colors.muted,
  },
  analyticsGrid: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  analyticsGridDesktop: {
    flexDirection: 'row',
  },
  analyticsGridStacked: {
    flexDirection: 'column',
  },
  analyticsCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 320,
    justifyContent: 'flex-start',
  },
  cardHeaderGroup: {
    marginBottom: Spacing.sm,
  },
  analyticsCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.ink,
    letterSpacing: -0.2,
  },
  analyticsCardSubtitle: {
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
    lineHeight: 16,
  },
  donutContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xs,
  },
  viewAllDeptsLink: {
    marginTop: Spacing.md,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  viewAllDeptsLinkText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.linkGreen,
  },
  trendChartSection: {
    marginBottom: Spacing.lg,
  },
  approvalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  cardHeaderFlex: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  viewAllLink: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.linkGreen,
  },
  emptyApprovalBox: {
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  emptyApprovalTitle: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: Colors.ink,
  },
  emptyApprovalSubtitle: {
    fontSize: Typography.xs,
    color: Colors.muted,
    textAlign: 'center',
  },
  horizontalScroll: {
    width: '100%',
  },
  tableContent: {
    minWidth: 760,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.sand,
    paddingHorizontal: Spacing.sm,
  },
  thText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: 0.6,
  },
  tableBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    minHeight: 52,
  },
  sessionCodeText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.ink,
  },
  sessionNameText: {
    fontSize: 11,
    color: Colors.muted,
  },
  facultyNameText: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.ink,
  },
  facultySubText: {
    fontSize: 10,
    color: Colors.muted,
  },
  classText: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.ink,
  },
  statsMiniText: {
    fontSize: 10,
    color: Colors.muted,
  },
  timeText: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.ink,
  },
  dateSubText: {
    fontSize: 10,
    color: Colors.muted,
  },
  actionBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rejectBtn: {
    minHeight: 38,
    minWidth: 60,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.sand,
    borderWidth: 1,
    borderColor: Colors.brick,
    borderRadius: Radius.xs,
  },
  rejectBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.brick,
  },
  approveBtn: {
    minHeight: 38,
    minWidth: 66,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.linkGreen,
    borderRadius: Radius.xs,
  },
  approveBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickModulesCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  quickModulesTitle: {
    fontSize: Typography.md,
    fontWeight: '700',
    color: Colors.ink,
    marginBottom: Spacing.md,
  },
  quickModulesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  moduleTile: {
    flex: 1,
    minWidth: 220,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.sand,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 64,
  },
  moduleIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleTileTitle: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: Colors.ink,
  },
  moduleTileSub: {
    fontSize: 11,
    color: Colors.muted,
    marginTop: 1,
  },
});
