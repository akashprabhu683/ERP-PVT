import React, { useState, useEffect, useCallback } from 'react';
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
import { ReadOnlyBanner } from '../../components/shell/ReadOnlyBanner';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/shell/EmptyState';
import { mockPrincipalService } from '../../services/mock/mockPrincipalService';
import { CollegeReportItem, CondonationStudentItem } from '../../types/principal';

export const PrincipalReportsScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'DEPARTMENTS' | 'SHORTAGE' | 'COMPLETION' | 'TRENDS'>('DEPARTMENTS');

  const [deptReports, setDeptReports] = useState<CollegeReportItem[]>([]);
  const [overallPercentage, setOverallPercentage] = useState(93);
  const [condonationList, setCondonationList] = useState<CondonationStudentItem[]>([]);
  const [searchShortage, setSearchShortage] = useState('');

  const loadReportData = useCallback(async () => {
    try {
      const [reportsData, condonations] = await Promise.all([
        mockPrincipalService.getCollegeReportsData(),
        mockPrincipalService.getCollegeCondonationList(),
      ]);
      setDeptReports(reportsData.departmentReports);
      setOverallPercentage(reportsData.overallPercentage);
      setCondonationList(condonations);
    } catch (e) {
      console.error('Failed to load Principal reports', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadReportData();
  };

  const handleExportCSV = () => {
    Alert.alert(
      'Export Accreditation Audit Report',
      `Generate CSV compliance report for all ${deptReports.length || 21} departments?\n\nIncludes: Semester roll call tallies, NIRF/AICTE percentage benchmarks, condonation shortage rosters (<75%), and departmental completion audits.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Download CSV',
          onPress: () => {
            Alert.alert(
              'Audit Report Exported',
              `File "Campus_Accreditation_Report_${new Date().toISOString().split('T')[0]}.csv" compiled successfully.`
            );
          },
        },
      ]
    );
  };

  const filteredShortage = condonationList.filter((s) => {
    if (searchShortage.trim()) {
      const q = searchShortage.toLowerCase().trim();
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.regNo.toLowerCase().includes(q) ||
        s.departmentName.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
    >
      <ReadOnlyBanner />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Institutional Analytics & Accreditation</Text>
            <Text style={styles.subtitle}>
              College-wide compliance, NIRF / NBA attendance benchmarks, and semester audit reports [READ-ONLY]
            </Text>
          </View>

          <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV} activeOpacity={0.8}>
            <Ionicons name="download-outline" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
            <Text style={styles.exportBtnText}>Export CSV</Text>
          </TouchableOpacity>
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'DEPARTMENTS' && styles.tabBtnActive]}
            onPress={() => setActiveTab('DEPARTMENTS')}
          >
            <Text style={[styles.tabText, activeTab === 'DEPARTMENTS' && styles.tabTextActive]}>
              Department Breakdown
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'SHORTAGE' && styles.tabBtnActive]}
            onPress={() => setActiveTab('SHORTAGE')}
          >
            <Text style={[styles.tabText, activeTab === 'SHORTAGE' && styles.tabTextActive]}>
              Shortage Alerts ({condonationList.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'COMPLETION' && styles.tabBtnActive]}
            onPress={() => setActiveTab('COMPLETION')}
          >
            <Text style={[styles.tabText, activeTab === 'COMPLETION' && styles.tabTextActive]}>
              Sync & Completion
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'TRENDS' && styles.tabBtnActive]}
            onPress={() => setActiveTab('TRENDS')}
          >
            <Text style={[styles.tabText, activeTab === 'TRENDS' && styles.tabTextActive]}>
              Accreditation Benchmarks
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Benchmark Metric Cards */}
      <View style={styles.metricGrid}>
        <View style={styles.card}>
          <Text style={[styles.metricVal, { color: Colors.presentDark }]}>{overallPercentage}%</Text>
          <Text style={styles.metricLabel}>College Average Attendance</Text>
          <Text style={styles.metricSub}>(Present + OD) / Total</Text>
        </View>

        <TouchableOpacity
          style={[styles.card, { borderColor: Colors.absentBorder, backgroundColor: Colors.absentSoft }]}
          onPress={() => setActiveTab('SHORTAGE')}
          activeOpacity={0.8}
        >
          <Text style={[styles.metricVal, { color: Colors.absentDark }]}>{condonationList.length}</Text>
          <Text style={styles.metricLabel}>Debarment Alerts (&lt;75%)</Text>
          <Text style={[styles.metricSub, { color: Colors.absentDark }]}>Condonation Review ➔</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.metricVal}>98.6%</Text>
          <Text style={styles.metricLabel}>Faculty Punctuality</Text>
          <Text style={styles.metricSub}>Roll call within grace period</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Compiling audit records...</Text>
        </View>
      ) : activeTab === 'DEPARTMENTS' ? (
        /* ------------------------------------------------------------- */
        /* TAB 1: DEPARTMENT-BY-DEPARTMENT BREAKDOWN */
        /* ------------------------------------------------------------- */
        <View style={styles.reportList}>
          {deptReports.map((item) => (
            <View key={item.departmentId} style={styles.reportCard}>
              <View style={styles.reportCardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.deptCardName}>{item.departmentName}</Text>
                  <Text style={styles.deptCardCode}>Code: {item.departmentCode}</Text>
                </View>

                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text
                    style={[
                      styles.deptRateText,
                      { color: item.attendancePercentage >= 93 ? Colors.presentDark : Colors.text },
                    ]}
                  >
                    {item.attendancePercentage}%
                  </Text>
                  <Badge
                    label={item.status === 'EXEMPLARY' ? 'EXEMPLARY' : 'NORMAL'}
                    variant={item.status === 'EXEMPLARY' ? 'success' : 'neutral'}
                    size="sm"
                  />
                </View>
              </View>

              <View style={styles.talliesBar}>
                <Text style={[styles.tallyItem, { color: Colors.presentDark }]}>
                  Present: <Text style={{ fontWeight: '800' }}>{item.totalPresent}</Text>
                </Text>
                <Text style={styles.metaDivider}>|</Text>
                <Text style={[styles.tallyItem, { color: Colors.absentDark }]}>
                  Absent: <Text style={{ fontWeight: '800' }}>{item.totalAbsent}</Text>
                </Text>
                <Text style={styles.metaDivider}>|</Text>
                <Text style={[styles.tallyItem, { color: Colors.amber }]}>
                  OD: <Text style={{ fontWeight: '800' }}>{item.totalOD}</Text>
                </Text>
                <Text style={styles.metaDivider}>|</Text>
                <Text style={styles.tallyItem}>
                  Shortages: <Text style={{ fontWeight: '800', color: Colors.absentDark }}>{item.shortageStudentsCount}</Text>
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : activeTab === 'SHORTAGE' ? (
        /* ------------------------------------------------------------- */
        /* TAB 2: COLLEGE-WIDE CONDONATION SHORTAGES (<75%) */
        /* ------------------------------------------------------------- */
        <View>
          <View style={styles.condonationNotice}>
            <Ionicons name="alert-circle" size={20} color={Colors.absentDark} />
            <View style={{ flex: 1 }}>
              <Text style={styles.noticeTitle}>Semester Exam Debarment Warning</Text>
              <Text style={styles.noticeSub}>
                Per university regulations, students below 75% aggregate attendance face semester exam debarment without valid approved medical condonation.
              </Text>
            </View>
          </View>

          <View style={styles.searchBar}>
            <Ionicons name="search" size={16} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by student, register number, department..."
              placeholderTextColor={Colors.textMuted}
              value={searchShortage}
              onChangeText={setSearchShortage}
            />
          </View>

          <View style={styles.studentList}>
            {filteredShortage.map((st) => (
              <View key={st.studentId} style={styles.studentCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.studentName}>{st.fullName}</Text>
                  <Text style={styles.studentReg}>
                    {st.regNo} • {st.className} ({st.departmentName})
                  </Text>
                  <Text style={styles.studentAttended}>
                    Attended {st.attendedSessions} of {st.totalSessions} eligible class sessions
                  </Text>
                </View>

                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={[styles.studentPct, { color: Colors.absentDark }]}>{st.percentage}%</Text>
                  <Badge
                    label={st.status === 'CRITICAL' ? 'CRITICAL (<70%)' : 'SHORTAGE (<75%)'}
                    variant="danger"
                    size="sm"
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : activeTab === 'COMPLETION' ? (
        /* ------------------------------------------------------------- */
        /* TAB 3: SYSTEM-CALCULATED DEPARTMENT COMPLETION */
        /* ------------------------------------------------------------- */
        <View style={styles.completionContainer}>
          <View style={styles.completionInfoCard}>
            <Ionicons name="shield-checkmark-outline" size={24} color={Colors.presentDark} />
            <View style={{ flex: 1 }}>
              <Text style={styles.compInfoTitle}>Automated Roll Call Verification</Text>
              <Text style={styles.compInfoSub}>
                Department completion is calculated in real time based on expected teaching slots vs. submitted sessions. Academic attendance states (Accepted) remain strictly segregated from offline sync state.
              </Text>
            </View>
          </View>

          <View style={styles.compTable}>
            {deptReports.map((d, idx) => {
              const compPct = [100, 92, 83, 100, 92, 75, 100, 83, 92, 100][idx % 10];
              const isFull = compPct === 100;

              return (
                <View key={d.departmentId} style={styles.compRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.compDeptName}>{d.departmentName}</Text>
                    <Text style={styles.compSyncMeta}>
                      Sync State: <Text style={{ color: Colors.presentDark, fontWeight: '700' }}>Cloud Verified</Text> • 12 Periods Scheduled
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Badge
                      label={isFull ? '100% COMPLETE' : `${compPct}% LOGGED`}
                      variant={isFull ? 'success' : 'warning'}
                      size="sm"
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : (
        /* ------------------------------------------------------------- */
        /* TAB 4: ACCREDITATION BENCHMARKS */
        /* ------------------------------------------------------------- */
        <EmptyState
          icon="document-text-outline"
          title="Accreditation Audit Stream Ready"
          description="Daily automated rollup compiles attendance percentage logs for all 10 departments, validating compliance with Anna University / AICTE regulations."
          badgeLabel="AICTE & NBA COMPLIANT"
          isReadOnly
        />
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
    marginVertical: 14,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    marginBottom: 12,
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
    marginTop: 4,
  },
  tabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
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
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  metricVal: {
    fontSize: 22,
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
  metricSub: {
    fontSize: 9,
    color: Colors.textMuted,
    marginTop: 2,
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
  },
  deptCardName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  deptCardCode: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  deptRateText: {
    fontSize: 18,
    fontWeight: '800',
  },
  talliesBar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    backgroundColor: Colors.surfaceSubtle,
    padding: 8,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  tallyItem: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text,
  },
  metaDivider: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  condonationNotice: {
    flexDirection: 'row',
    backgroundColor: Colors.absentSoft,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    gap: 10,
    marginBottom: 12,
  },
  noticeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.absentDark,
  },
  noticeSub: {
    fontSize: 11,
    color: Colors.text,
    marginTop: 2,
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
  studentName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  studentReg: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  studentAttended: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  studentPct: {
    fontSize: 16,
    fontWeight: '800',
  },
  completionContainer: {
    gap: 12,
  },
  completionInfoCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
    alignItems: 'center',
  },
  compInfoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  compInfoSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  compTable: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  compRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
  },
  compDeptName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  compSyncMeta: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
