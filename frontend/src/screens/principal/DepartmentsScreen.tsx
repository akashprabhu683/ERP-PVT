import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { ReadOnlyBanner } from '../../components/shell/ReadOnlyBanner';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/shell/EmptyState';
import { DepartmentSummaryItem, DepartmentDetailData } from '../../types/principal';
import { DepartmentClassItem } from '../../types/hod';
import { mockPrincipalService } from '../../services/mock/mockPrincipalService';
import { AttendanceSession } from '../../types/attendance';
import { AttendanceStorage } from '../../services/attendanceStorage';
import { HODClassStudentsModal } from '../../components/hod/HODClassStudentsModal';

export const DepartmentsScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [departments, setDepartments] = useState<DepartmentSummaryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'completion' | 'name' | 'attendance' | 'shortage'>('completion');

  // Detail Modal state
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);
  const [deptDetail, setDeptDetail] = useState<DepartmentDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  // Class Students Roster & Attendance Modal
  const [classStudentsModalVisible, setClassStudentsModalVisible] = useState(false);
  const [selectedClassForStudents, setSelectedClassForStudents] = useState<DepartmentClassItem | null>(null);

  // Student Roll Call Audit Modal inside Department Detail
  const [sessionToInspect, setSessionToInspect] = useState<AttendanceSession | null>(null);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [inspectedStudents, setInspectedStudents] = useState<any[]>([]);

  const loadData = useCallback(async () => {
    try {
      const depts = await mockPrincipalService.getDepartmentSummaries(searchQuery, sortBy);
      setDepartments(depts);
    } catch (e) {
      console.error('Failed to load departments', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchQuery, sortBy]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Open Department Detail
  const openDepartmentDetail = async (deptId: string) => {
    setSelectedDeptId(deptId);
    setDetailLoading(true);
    setDetailModalVisible(true);

    try {
      const detail = await mockPrincipalService.getDepartmentDetail(deptId);
      setDeptDetail(detail);
    } catch (e) {
      console.error('Failed to load department detail', e);
    } finally {
      setDetailLoading(false);
    }
  };

  // Open Student Roster Audit Modal for a session
  const openSessionAudit = async (session: AttendanceSession) => {
    setSessionToInspect(session);
    setInspectModalVisible(true);
    try {
      const studs = await AttendanceStorage.getStudentsForSection(
        session.departmentId || 'dept-cse',
        session.year,
        session.section
      );
      setInspectedStudents(studs);
    } catch {
      setInspectedStudents([]);
    }
  };

  // Open Full Class Student Roster & Attendance Modal
  const handleOpenClassStudents = (cls: any) => {
    const classItem: DepartmentClassItem = {
      id: cls.id,
      departmentId: cls.departmentId || deptDetail?.summary.departmentId || selectedDeptId || 'dept-cse',
      departmentName: cls.departmentName || deptDetail?.summary.name || 'Department',
      year: cls.year,
      section: cls.section,
      label: cls.label,
      room: cls.room,
      capacity: 60,
      enrolledStudentsCount: cls.enrolledCount,
      classCoordinatorName: cls.coordinatorName || 'Assigned Coordinator',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    setSelectedClassForStudents(classItem);
    setClassStudentsModalVisible(true);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
    >
      <ReadOnlyBanner />

      <View style={styles.header}>
        <Text style={styles.title}>College Academic Departments Directory</Text>
        <Text style={styles.subtitle}>
          {departments.length > 0 ? departments.length : 21} active UG & PG departments • Faculty strength, enrollment, completion rates & HOD oversight [READ-ONLY]
        </Text>

        {/* Search & Sort Controls */}
        <View style={styles.controlRow}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={16} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search department by name, code or HOD..."
              placeholderTextColor={Colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.sortRow}>
            <Text style={styles.sortLabel}>Sort By:</Text>
            {(['completion', 'attendance', 'name'] as const).map((key) => (
              <TouchableOpacity
                key={key}
                style={[styles.sortBtn, sortBy === key && styles.sortBtnActive]}
                onPress={() => setSortBy(key)}
              >
                <Text style={[styles.sortBtnText, sortBy === key && styles.sortBtnTextActive]}>
                  {key === 'completion' ? 'Completion' : key === 'attendance' ? 'Rate' : 'Name'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Department Cards Grid */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading academic departments...</Text>
        </View>
      ) : departments.length === 0 ? (
        <EmptyState
          icon="business-outline"
          title="No Departments Match"
          description="Try refining your search keyword."
          isReadOnly
        />
      ) : (
        <View style={styles.grid}>
          {departments.map((dept) => (
            <TouchableOpacity
              key={dept.departmentId}
              style={styles.card}
              onPress={() => openDepartmentDetail(dept.departmentId)}
              activeOpacity={0.8}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.iconBox, { backgroundColor: `${dept.color}15` }]}>
                  <Ionicons name={dept.icon as any} size={22} color={dept.color} />
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Badge label={`CODE ${dept.deptCode}`} variant="primary" size="sm" />
                  <Badge
                    label={`${dept.attendanceCompletionPercentage}% DONE`}
                    variant={dept.attendanceCompletionPercentage === 100 ? 'success' : 'warning'}
                    size="sm"
                  />
                </View>
              </View>

              <Text style={styles.deptName} numberOfLines={2}>{dept.name}</Text>
              <Text style={styles.deptHeadText}>HOD: {dept.hodName}</Text>

              {/* Stats Bar */}
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{dept.studentCount}</Text>
                  <Text style={styles.statDesc}>Students</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{dept.facultyCount}</Text>
                  <Text style={styles.statDesc}>Faculty</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={[styles.statNumber, { color: Colors.presentDark }]}>
                    {dept.todayAttendanceRate}%
                  </Text>
                  <Text style={styles.statDesc}>Today Rate</Text>
                </View>
              </View>

              {/* Progress & Pending Review Status */}
              <View style={styles.cardFooter}>
                <Text style={styles.footerInfo}>
                  Sessions: {dept.todaySubmittedSessions}/{dept.todayExpectedSessions} Logged
                  {dept.pendingReviewsCount > 0 && ` • ${dept.pendingReviewsCount} Pending`}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.primary} />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 1. READ-ONLY DEPARTMENT DETAIL MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={detailModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{deptDetail?.summary.name}</Text>
                <Text style={styles.modalSub}>
                  HOD: {deptDetail?.summary.hodName} • Department Code: {deptDetail?.summary.deptCode} [READ-ONLY]
                </Text>
              </View>
              <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {detailLoading ? (
              <View style={{ padding: 40, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={styles.loadingText}>Fetching department details...</Text>
              </View>
            ) : (
              <ScrollView style={{ marginVertical: 6 }}>
                {/* Metric Summary Banner */}
                <View style={styles.detailMetricBanner}>
                  <View style={styles.detailChip}>
                    <Text style={styles.detailChipVal}>{deptDetail?.summary.todayAttendanceRate}%</Text>
                    <Text style={styles.detailChipLabel}>Avg Attendance</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.detailChip}>
                    <Text style={styles.detailChipVal}>{deptDetail?.summary.studentCount}</Text>
                    <Text style={styles.detailChipLabel}>Students</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.detailChip}>
                    <Text style={styles.detailChipVal}>{deptDetail?.summary.facultyCount}</Text>
                    <Text style={styles.detailChipLabel}>Staff on Duty</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.detailChip}>
                    <Text style={[styles.detailChipVal, { color: Colors.pending }]}>
                      {deptDetail?.pendingReviews.length || 0}
                    </Text>
                    <Text style={styles.detailChipLabel}>Pending Sign-Off</Text>
                  </View>
                </View>

                {/* Section 1: Active Classes & Class Coordinators */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, marginTop: 4 }}>
                  <Text style={styles.detailSectionTitle}>Active Batches & Coordinators</Text>
                  <Text style={styles.tapHintText}>Tap class to view students & attendance ➔</Text>
                </View>
                <View style={styles.detailGrid}>
                  {deptDetail?.classes.map((cls) => (
                    <TouchableOpacity
                      key={cls.id}
                      style={styles.classMiniCard}
                      onPress={() => handleOpenClassStudents(cls)}
                      activeOpacity={0.75}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={styles.classLabel}>{cls.label}</Text>
                        <Badge label={`Year ${cls.year}`} variant="primary" size="sm" />
                      </View>
                      <Text style={styles.classMeta}>📍 {cls.room} • {cls.enrolledCount} Students</Text>
                      <Text style={styles.classCC}>
                        CC: <Text style={{ fontWeight: '700', color: Colors.text }}>{cls.coordinatorName || 'Assigned Coordinator'}</Text>
                      </Text>
                      <View style={styles.viewStudentsRow}>
                        <Ionicons name="people" size={13} color={Colors.primary} />
                        <Text style={styles.viewStudentsText}>Student List & Attendance</Text>
                        <Ionicons name="chevron-forward" size={12} color={Colors.primary} />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Section 2: Recent Attendance Sessions */}
                <Text style={[styles.detailSectionTitle, { marginTop: 14 }]}>
                  Recent Attendance Roll Calls
                </Text>
                {deptDetail?.recentSessions.length === 0 ? (
                  <Text style={{ color: Colors.textMuted, padding: 12 }}>No roll calls logged today.</Text>
                ) : (
                  <View style={{ gap: 8 }}>
                    {deptDetail?.recentSessions.slice(0, 5).map((sess) => (
                      <View key={sess.id} style={styles.sessionRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.sessionClass}>{sess.className || 'Class Batch'}</Text>
                          <Text style={styles.sessionSubject}>{sess.subjectName || sess.subjectCode}</Text>
                          <Text style={styles.sessionMeta}>
                            👤 {sess.facultyName} • ⏱ {sess.periodId} ({sess.timeSlot})
                          </Text>
                        </View>

                        <View style={{ alignItems: 'flex-end', gap: 4 }}>
                          <Badge
                            label={sess.academicStatus}
                            variant={sess.academicStatus === 'ACCEPTED' ? 'success' : 'warning'}
                            size="sm"
                          />
                          <TouchableOpacity
                            style={styles.inspectBtn}
                            onPress={() => openSessionAudit(sess)}
                          >
                            <Text style={styles.inspectBtnText}>Inspect Roster</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>
            )}

            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setDetailModalVisible(false)}>
              <Text style={styles.modalCloseBtnText}>Close Department Detail</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* 2. READ-ONLY STUDENT ROSTER AUDIT MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={inspectModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Session Roll Call Audit</Text>
                <Text style={styles.modalSub}>
                  {sessionToInspect?.className} • {sessionToInspect?.subjectName} [READ-ONLY]
                </Text>
              </View>
              <TouchableOpacity onPress={() => setInspectModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 360 }}>
              {inspectedStudents.length === 0 ? (
                <Text style={{ textAlign: 'center', padding: 20, color: Colors.textMuted }}>
                  Loading enrolled student roster...
                </Text>
              ) : (
                inspectedStudents.map((stud, idx) => {
                  const isPresent = idx < (sessionToInspect?.presentCount || 40);
                  const isOD = !isPresent && idx === (sessionToInspect?.presentCount || 40);
                  const status = isPresent ? 'P' : isOD ? 'OD' : 'A';

                  return (
                    <View key={stud.id || idx} style={styles.studentAuditRow}>
                      <Text style={styles.studentAuditRoll}>{stud.regNo.slice(-3)}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.studentAuditName}>{stud.fullName}</Text>
                        <Text style={styles.studentAuditReg}>{stud.regNo}</Text>
                      </View>
                      <Badge
                        label={status === 'P' ? 'Present' : status === 'OD' ? 'On Duty' : 'Absent'}
                        variant={status === 'P' ? 'success' : status === 'OD' ? 'warning' : 'danger'}
                        size="sm"
                      />
                    </View>
                  );
                })
              )}
            </ScrollView>

            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setInspectModalVisible(false)}>
              <Text style={styles.modalCloseBtnText}>Close Audit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* 3. CLASS STUDENTS ROSTER & ATTENDANCE MODAL */}
      {/* ------------------------------------------------------------- */}
      <HODClassStudentsModal
        visible={classStudentsModalVisible}
        classItem={selectedClassForStudents}
        onClose={() => setClassStudentsModalVisible(false)}
      />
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
  controlRow: {
    gap: 10,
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
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
    padding: 0,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sortLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  sortBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sortBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  sortBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  sortBtnTextActive: {
    color: Colors.textInverse,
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    flex: 1,
    minWidth: 260,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    justifyContent: 'space-between',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deptName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    lineHeight: 22,
    minHeight: 44,
  },
  deptHeadText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 8,
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  statDesc: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: Colors.border,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSubtle,
  },
  footerInfo: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
  },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  modalCloseBtn: {
    marginTop: 14,
    backgroundColor: Colors.surfaceSubtle,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalCloseBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  detailMetricBanner: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 10,
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailChip: {
    alignItems: 'center',
  },
  detailChipVal: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  detailChipLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
  detailSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 8,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  classMiniCard: {
    flex: 1,
    minWidth: 160,
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 2,
  },
  classLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  classMeta: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  classCC: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 8,
  },
  sessionClass: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  sessionSubject: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  sessionMeta: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
  inspectBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: Colors.primarySoft,
  },
  inspectBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  studentAuditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
    gap: 10,
  },
  studentAuditRoll: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    width: 30,
  },
  studentAuditName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  studentAuditReg: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  tapHintText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primary,
  },
  viewStudentsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  viewStudentsText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
    flex: 1,
  },
});
