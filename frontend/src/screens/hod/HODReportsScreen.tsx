import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/shell/EmptyState';
import { DailyAttendanceMetric, StudentAttendanceSummary } from '../../types/hod';
import { mockHODService } from '../../services/mock/mockHODService';
import { getTodayIST } from '../../utils/dateTime';

export const HODReportsScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const departmentId = currentUser?.departmentId || 'dept-cse';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reportTab, setReportTab] = useState<'DAILY' | 'SHORTAGE' | 'FACULTY_ACTIVITY' | 'SUBJECTS'>('DAILY');

  const [dailyMetrics, setDailyMetrics] = useState<DailyAttendanceMetric[]>([]);
  const [shortageList, setShortageList] = useState<StudentAttendanceSummary[]>([]);
  const [filterClass, setFilterClass] = useState<'ALL' | 'CSE III-A' | 'CSE II-A' | 'CSE IV-A'>('ALL');
  const [searchStudent, setSearchStudent] = useState('');

  const loadReportData = useCallback(async () => {
    try {
      const [daily, students] = await Promise.all([
        mockHODService.getDailyDepartmentMetrics(departmentId),
        mockHODService.getStudentShortageList(departmentId),
      ]);
      setDailyMetrics(daily);
      setShortageList(students);
    } catch (e) {
      console.error('Failed to load reports', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [departmentId]);

  useEffect(() => {
    loadReportData();
    const unsub = mockHODService.subscribe(() => {
      loadReportData();
    });
    return unsub;
  }, [loadReportData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadReportData();
  };

  // Calculations
  const totalDepartmentPresent = dailyMetrics.reduce((acc, m) => acc + m.present, 0);
  const totalDepartmentOD = dailyMetrics.reduce((acc, m) => acc + m.od, 0);
  const totalDepartmentAbsent = dailyMetrics.reduce((acc, m) => acc + m.absent, 0);
  const totalDepartmentEligible = dailyMetrics.reduce((acc, m) => acc + m.totalStudents, 0);

  const overallDepartmentPercentage =
    totalDepartmentEligible > 0
      ? Math.min(100, Math.round(((totalDepartmentPresent + totalDepartmentOD) / totalDepartmentEligible) * 100))
      : 0;

  const totalShortageStudents = shortageList.filter((s) => s.status === 'SHORTAGE').length;
  const totalExemplaryStudents = shortageList.filter((s) => s.status === 'EXEMPLARY').length;

  const filteredDaily = dailyMetrics.filter((m) => {
    if (filterClass !== 'ALL' && m.className !== filterClass) return false;
    return true;
  });

  const filteredShortage = shortageList.filter((s) => {
    if (searchStudent.trim()) {
      const q = searchStudent.toLowerCase();
      const matchName = s.fullName.toLowerCase().includes(q);
      const matchReg = s.regNo.toLowerCase().includes(q);
      if (!matchName && !matchReg) return false;
    }
    return true;
  });

  const subjectStats = useMemo(() => {
    const map = new Map<string, { totalSessions: number; totalPresent: number; totalStudents: number }>();
    dailyMetrics.forEach((m) => {
      const existing = map.get(m.subject) || { totalSessions: 0, totalPresent: 0, totalStudents: 0 };
      existing.totalSessions += 1;
      existing.totalPresent += (m.present + m.od);
      existing.totalStudents += m.totalStudents;
      map.set(m.subject, existing);
    });
    return Array.from(map.entries()).map(([subject, stat]) => ({
      subject,
      sessionsCount: stat.totalSessions,
      pct: stat.totalStudents > 0 ? Math.round((stat.totalPresent / stat.totalStudents) * 100) : 0,
    }));
  }, [dailyMetrics]);

  const handleExportCSV = () => {
    Alert.alert(
      'Export Department Attendance Report',
      `Generate CSV audit report for ${currentUser?.departmentName || 'Department'}?\n\nIncludes: Daily roll call tallies, session breakdown, student attendance percentages, and condonation shortage alerts (<75%).`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Export CSV',
          onPress: () => {
            Alert.alert(
              'Report Exported',
              `File "CSE_Attendance_Report_${getTodayIST()}.csv" compiled successfully.`
            );
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.title}>Department Analytics & Reports</Text>
            <Text style={styles.subtitle}>
              Verified attendance percentages, subject coverage, and condonation shortage tracking
            </Text>
          </View>

          <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV} activeOpacity={0.8}>
            <Ionicons name="download-outline" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
            <Text style={styles.exportBtnText}>Export CSV</Text>
          </TouchableOpacity>
        </View>

        {/* Report Category Tabs */}
        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tabBtn, reportTab === 'DAILY' && styles.tabBtnActive]}
            onPress={() => setReportTab('DAILY')}
          >
            <Text style={[styles.tabText, reportTab === 'DAILY' && styles.tabTextActive]}>
              Daily Sessions
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, reportTab === 'SHORTAGE' && styles.tabBtnActive]}
            onPress={() => setReportTab('SHORTAGE')}
          >
            <Text style={[styles.tabText, reportTab === 'SHORTAGE' && styles.tabTextActive]}>
              Shortage Alerts ({totalShortageStudents})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, reportTab === 'FACULTY_ACTIVITY' && styles.tabBtnActive]}
            onPress={() => setReportTab('FACULTY_ACTIVITY')}
          >
            <Text style={[styles.tabText, reportTab === 'FACULTY_ACTIVITY' && styles.tabTextActive]}>
              Faculty Activity
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, reportTab === 'SUBJECTS' && styles.tabBtnActive]}
            onPress={() => setReportTab('SUBJECTS')}
          >
            <Text style={[styles.tabText, reportTab === 'SUBJECTS' && styles.tabTextActive]}>
              Subject Distribution
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Metric Cards Top Overview */}
      <View style={styles.metricGrid}>
        <View style={styles.statCard}>
          <Text style={styles.metricVal}>{overallDepartmentPercentage}%</Text>
          <Text style={styles.metricLabel}>Dept Average</Text>
          <Text style={styles.statFormula}>(Present + OD) / Total</Text>
        </View>

        <TouchableOpacity
          style={[styles.statCard, { borderColor: Colors.absentBorder, backgroundColor: Colors.absentSoft }]}
          onPress={() => setReportTab('SHORTAGE')}
        >
          <Text style={[styles.metricVal, { color: Colors.absentDark }]}>{totalShortageStudents}</Text>
          <Text style={styles.metricLabel}>Shortage (&lt;75%)</Text>
          <Text style={[styles.statFormula, { color: Colors.absentDark }]}>Condonation Alert</Text>
        </TouchableOpacity>

        <View style={[styles.statCard, { borderColor: Colors.presentBorder, backgroundColor: Colors.presentSoft }]}>
          <Text style={[styles.metricVal, { color: Colors.presentDark }]}>{totalExemplaryStudents}</Text>
          <Text style={styles.metricLabel}>Exemplary (&gt;90%)</Text>
          <Text style={[styles.statFormula, { color: Colors.presentDark }]}>Honor Roll</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Compiling report calculations...</Text>
        </View>
      ) : reportTab === 'DAILY' ? (
        /* ------------------------------------------------------------- */
        /* TAB 1: DAILY SESSIONS REPORT */
        /* ------------------------------------------------------------- */
        <View>
          {/* Class Filter */}
          <View style={styles.filterChipRow}>
            {(['ALL', 'CSE III-A', 'CSE II-A', 'CSE IV-A'] as const).map((cls) => (
              <TouchableOpacity
                key={cls}
                style={[styles.chipBtn, filterClass === cls && styles.chipBtnActive]}
                onPress={() => setFilterClass(cls)}
              >
                <Text style={[styles.chipText, filterClass === cls && styles.chipTextActive]}>
                  {cls}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {filteredDaily.length === 0 ? (
            <EmptyState
              icon="calendar-outline"
              title="No Sessions Recorded"
              description="No attendance records found matching this class filter for today."
            />
          ) : (
            <View style={styles.reportList}>
              {filteredDaily.map((item, idx) => (
                <View key={idx} style={styles.reportCard}>
                  <View style={styles.reportCardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.reportClassName}>{item.className}</Text>
                      <Text style={styles.reportSubject}>{item.subject}</Text>
                    </View>
                    <View style={styles.pctBadge}>
                      <Text style={styles.pctBadgeText}>{item.attendancePercentage}%</Text>
                    </View>
                  </View>

                  <View style={styles.metaRow}>
                    <Text style={styles.metaText}>⏱ {item.periodId} ({item.timeSlot})</Text>
                    <Text style={styles.metaDivider}>•</Text>
                    <Text style={styles.metaText}>👤 {item.facultyName}</Text>
                    <Text style={styles.metaDivider}>•</Text>
                    <Text style={styles.metaText}>{item.academicStatus}</Text>
                  </View>

                  <View style={styles.talliesRow}>
                    <Text style={[styles.tallyItem, { color: Colors.presentDark }]}>
                      Present: <Text style={{ fontWeight: '800' }}>{item.present}</Text>
                    </Text>
                    <Text style={styles.metaDivider}>|</Text>
                    <Text style={[styles.tallyItem, { color: Colors.absentDark }]}>
                      Absent: <Text style={{ fontWeight: '800' }}>{item.absent}</Text>
                    </Text>
                    <Text style={styles.metaDivider}>|</Text>
                    <Text style={[styles.tallyItem, { color: Colors.amber }]}>
                      OD: <Text style={{ fontWeight: '800' }}>{item.od}</Text>
                    </Text>
                    <Text style={styles.metaDivider}>|</Text>
                    <Text style={styles.tallyItem}>
                      Total: <Text style={{ fontWeight: '800' }}>{item.totalStudents}</Text>
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      ) : reportTab === 'SHORTAGE' ? (
        /* ------------------------------------------------------------- */
        /* TAB 2: STUDENT CONDONATION & SHORTAGE ALERTS (<75%) */
        /* ------------------------------------------------------------- */
        <View>
          <View style={styles.shortageNotice}>
            <Ionicons name="alert-circle" size={18} color={Colors.absentDark} />
            <Text style={styles.shortageNoticeText}>
              Students below 75% aggregate attendance face semester exam debarment without valid approved medical condonation.
            </Text>
          </View>

          {/* Search */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={16} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by student name or register number..."
              placeholderTextColor={Colors.textMuted}
              value={searchStudent}
              onChangeText={setSearchStudent}
            />
          </View>

          <View style={styles.studentList}>
            {filteredShortage.map((st) => {
              const isShortage = st.status === 'SHORTAGE';
              const isExemplary = st.status === 'EXEMPLARY';

              return (
                <View key={st.studentId} style={styles.studentCard}>
                  <View style={styles.studentCardLeft}>
                    <Text style={styles.studentFullName}>{st.fullName}</Text>
                    <Text style={styles.studentRegNo}>{st.regNo} • {st.className}</Text>
                    <Text style={styles.studentAttendedCount}>
                      Attended {st.attendedSessions} of {st.totalSessions} eligible sessions
                    </Text>
                  </View>

                  <View style={styles.studentCardRight}>
                    <Text
                      style={[
                        styles.studentPct,
                        isShortage
                          ? { color: Colors.absentDark }
                          : isExemplary
                          ? { color: Colors.presentDark }
                          : { color: Colors.text },
                      ]}
                    >
                      {st.totalSessions > 0 ? `${st.percentage}%` : '—'}
                    </Text>
                    <Badge
                      label={
                        st.totalSessions === 0
                          ? 'NO SESSIONS'
                          : isShortage
                          ? 'SHORTAGE (<75%)'
                          : isExemplary
                          ? 'EXEMPLARY'
                          : 'NORMAL'
                      }
                      variant={isShortage ? 'error' : isExemplary ? 'success' : 'neutral'}
                      size="sm"
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : reportTab === 'FACULTY_ACTIVITY' ? (
        /* ------------------------------------------------------------- */
        /* TAB 3: FACULTY ACTIVITY & PUNCTUALITY */
        /* ------------------------------------------------------------- */
        <View style={styles.activityCard}>
          <Text style={styles.activityTitle}>Faculty Punctuality & Roll Call Verification</Text>
          <Text style={styles.activitySub}>
            Tracking session submission timestamps against scheduled 15-minute grace periods
          </Text>

          <View style={styles.activityItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.actName}>Prof. S. Arun Kumar</Text>
              <Text style={styles.actMeta}>3 sessions logged today • 100% on time (avg 12 min)</Text>
            </View>
            <Badge label="OPTIMAL" variant="success" size="sm" />
          </View>

          <View style={styles.activityItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.actName}>Prof. T. Priya (Class Coordinator)</Text>
              <Text style={styles.actMeta}>2 sessions logged today • 100% on time (avg 8 min)</Text>
            </View>
            <Badge label="EXEMPLARY" variant="success" size="sm" />
          </View>

          <View style={styles.activityItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.actName}>Prof. V. Divya</Text>
              <Text style={styles.actMeta}>On Medical Leave • Relief assigned to substitute</Text>
            </View>
            <Badge label="ON LEAVE" variant="neutral" size="sm" />
          </View>
        </View>
      ) : (
        /* ------------------------------------------------------------- */
        /* TAB 4: SUBJECT DISTRIBUTION */
        /* ------------------------------------------------------------- */
        <View style={styles.activityCard}>
          <Text style={styles.activityTitle}>Course Roll Call Distribution</Text>
          <Text style={styles.activitySub}>Semester progress per department syllabus unit</Text>

          {subjectStats.length === 0 ? (
            <View style={{ paddingVertical: 24, alignItems: 'center' }}>
              <Text style={{ fontSize: 13, color: Colors.textSecondary }}>
                No course roll call records conducted yet.
              </Text>
            </View>
          ) : (
            subjectStats.map((item, idx) => (
              <View key={idx} style={styles.subjectRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.subTitle}>{item.subject}</Text>
                  <Text style={styles.subMeta}>
                    {item.sessionsCount} session{item.sessionsCount === 1 ? '' : 's'} completed • {item.pct}% Attendance
                  </Text>
                </View>
                <Text
                  style={[
                    styles.subPct,
                    { color: item.pct >= 75 ? Colors.presentDark : Colors.amber },
                  ]}
                >
                  {item.pct}%
                </Text>
              </View>
            ))
          )}
        </View>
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
    marginBottom: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
    marginBottom: 14,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  exportBtnText: {
    color: Colors.textInverse,
    fontSize: 12,
    fontWeight: '700',
  },
  tabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  metricGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  metricVal: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  metricLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
    fontWeight: '600',
  },
  statFormula: {
    fontSize: 9,
    color: Colors.textMuted,
    marginTop: 2,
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
  filterChipRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  chipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  reportList: {
    gap: 10,
  },
  reportCard: {
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reportCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  reportClassName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  reportSubject: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  pctBadge: {
    backgroundColor: Colors.presentSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  pctBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.presentDark,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginVertical: 4,
  },
  metaText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  metaDivider: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  talliesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: 8,
    borderRadius: 8,
    gap: 8,
    marginTop: 6,
  },
  tallyItem: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text,
  },
  shortageNotice: {
    flexDirection: 'row',
    backgroundColor: Colors.absentSoft,
    padding: 10,
    borderRadius: 8,
    gap: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
  },
  shortageNoticeText: {
    fontSize: 11,
    color: Colors.absentDark,
    flex: 1,
    lineHeight: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: Colors.text,
    padding: 0,
  },
  studentList: {
    gap: 8,
  },
  studentCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  studentCardLeft: {
    flex: 1,
  },
  studentFullName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  studentRegNo: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  studentAttendedCount: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  studentCardRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  studentPct: {
    fontSize: 16,
    fontWeight: '800',
  },
  activityCard: {
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  activityTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  activitySub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    marginBottom: 12,
  },
  activityItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  actName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  actMeta: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  subjectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  subTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  subMeta: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  subPct: {
    fontSize: 15,
    fontWeight: '800',
  },
});
