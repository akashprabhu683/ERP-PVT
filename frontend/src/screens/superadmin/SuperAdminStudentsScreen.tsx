import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { PageContainer } from '../../components/common/PageContainer';
import { Student, AcademicYear, Department } from '../../types/attendance';
import { superAdminService } from '../../services/superadmin/superAdminService';
import { AttendanceStorage } from '../../services/attendanceStorage';

export const SuperAdminStudentsScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<AcademicYear | 'ALL'>('ALL');
  const [selectedSec, setSelectedSec] = useState<string | 'ALL'>('ALL');
  const [attendanceFilter, setAttendanceFilter] = useState<'ALL' | 'BELOW_75' | 'ABOVE_75'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected student for detail / transfer modal
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [targetTransferDept, setTargetTransferDept] = useState('dept-cse');
  const [targetTransferYear, setTargetTransferYear] = useState<AcademicYear>(3);
  const [targetTransferSec, setTargetTransferSec] = useState('B');
  const [transferLoading, setTransferLoading] = useState(false);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const [list, depts] = await Promise.all([
        superAdminService.getAllStudentsMaster({
          departmentId: selectedDept,
          year: selectedYear,
          section: selectedSec,
          attendanceFilter,
          searchQuery,
        }),
        AttendanceStorage.getDepartments(),
      ]);
      setStudents(list);
      setDepartments(depts);
    } catch (e) {
      console.error('Failed to load students in super admin', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, [selectedDept, selectedYear, selectedSec, attendanceFilter, searchQuery]);

  const onRefresh = () => {
    setRefreshing(true);
    loadStudents();
  };

  const handleExecuteTransfer = async () => {
    if (!selectedStudent) return;
    try {
      setTransferLoading(true);
      const success = await AttendanceStorage.transferStudentSection(
        selectedStudent.id,
        selectedStudent.departmentId,
        selectedStudent.year as AcademicYear,
        selectedStudent.section,
        targetTransferDept,
        targetTransferYear,
        targetTransferSec
      );

      if (success) {
        Alert.alert(
          'Section Transfer Complete',
          `Student ${selectedStudent.fullName || selectedStudent.name} successfully transferred to ${targetTransferDept.replace('dept-', '').toUpperCase()} Year ${targetTransferYear} Section ${targetTransferSec}.`
        );
        setSelectedStudent(null);
        loadStudents();
      } else {
        Alert.alert('Transfer Error', 'Could not locate student in origin section.');
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Transfer failed');
    } finally {
      setTransferLoading(false);
    }
  };

  return (
    <PageContainer maxWidth={1200}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Master Student Directory</Text>
            <Text style={styles.subtitle}>
              College-wide student records, section allocations, roll calls, and section transfer management
            </Text>
          </View>
          <Badge label={`${students.length} STUDENTS FOUND`} variant="purple" size="md" />
        </View>

        {/* ── Filters Card ── */}
        <Card style={styles.filterCard}>
          {/* Search Input */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Student Name, Roll No, Reg No, or Parent Phone..."
              placeholderTextColor={Colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Department Filter */}
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Department:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <TouchableOpacity
                style={[styles.chip, selectedDept === 'ALL' && styles.chipActive]}
                onPress={() => setSelectedDept('ALL')}
              >
                <Text style={[styles.chipText, selectedDept === 'ALL' && styles.chipTextActive]}>
                  All (21)
                </Text>
              </TouchableOpacity>
              {departments.map((d) => (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.chip, selectedDept === d.id && styles.chipActive]}
                  onPress={() => setSelectedDept(d.id)}
                >
                  <Text style={[styles.chipText, selectedDept === d.id && styles.chipTextActive]}>
                    {d.code}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Academic Year Filter */}
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Year:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {(['ALL', 1, 2, 3, 4] as const).map((yr) => (
                <TouchableOpacity
                  key={String(yr)}
                  style={[styles.chip, selectedYear === yr && styles.chipActive]}
                  onPress={() => setSelectedYear(yr as any)}
                >
                  <Text style={[styles.chipText, selectedYear === yr && styles.chipTextActive]}>
                    {yr === 'ALL' ? 'All Years' : `Year ${yr}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Section Filter */}
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Section:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {(['ALL', 'A', 'B', 'C', 'D', 'E'] as const).map((sec) => (
                <TouchableOpacity
                  key={sec}
                  style={[styles.chip, selectedSec === sec && styles.chipActive]}
                  onPress={() => setSelectedSec(sec)}
                >
                  <Text style={[styles.chipText, selectedSec === sec && styles.chipTextActive]}>
                    {sec === 'ALL' ? 'All Sections' : `Sec ${sec}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Attendance Filter */}
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Attendance:</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <TouchableOpacity
                style={[styles.chip, attendanceFilter === 'ALL' && styles.chipActive]}
                onPress={() => setAttendanceFilter('ALL')}
              >
                <Text
                  style={[styles.chipText, attendanceFilter === 'ALL' && styles.chipTextActive]}
                >
                  All Ranges
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.chip,
                  attendanceFilter === 'BELOW_75' && [styles.chipActive, { backgroundColor: '#DC2626' }],
                ]}
                onPress={() => setAttendanceFilter('BELOW_75')}
              >
                <Text
                  style={[
                    styles.chipText,
                    attendanceFilter === 'BELOW_75' && styles.chipTextActive,
                  ]}
                >
                  ⚠️ Shortage (&lt;75%)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.chip,
                  attendanceFilter === 'ABOVE_75' && [styles.chipActive, { backgroundColor: '#059669' }],
                ]}
                onPress={() => setAttendanceFilter('ABOVE_75')}
              >
                <Text
                  style={[
                    styles.chipText,
                    attendanceFilter === 'ABOVE_75' && styles.chipTextActive,
                  ]}
                >
                  ✓ Eligible (≥75%)
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* ── Students Cards Grid ── */}
        {loading && !refreshing ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Filtering students across departments...</Text>
          </View>
        ) : students.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="people-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Students Matching Filter</Text>
            <Text style={styles.emptySubtitle}>Try changing department, year or search term.</Text>
          </Card>
        ) : (
          <View style={styles.studentGrid}>
            {students.map((st) => {
              const displayName = st.fullName || st.name || 'Student';
              const displayRoll = st.regNo || st.rollNumber || 'N/A';
              const att = st.attendancePercentage !== undefined ? st.attendancePercentage : 88;
              const isShortage = att < 75;

              return (
                <Card key={st.id} style={styles.studentCard}>
                  <View style={styles.cardHeader}>
                    <View style={styles.studentAvatar}>
                      <Text style={styles.studentInitials}>
                        {displayName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.studentName} numberOfLines={1}>
                        {displayName}
                      </Text>
                      <Text style={styles.studentSub}>
                        Reg: {displayRoll}
                      </Text>
                    </View>
                    <Badge
                      label={`${att}%`}
                      variant={att >= 85 ? 'success' : isShortage ? 'error' : 'warning'}
                      size="sm"
                    />
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.infoRow}>
                      <Ionicons name="business-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.infoText}>
                        Dept: <Text style={styles.infoBold}>{st.departmentId.replace('dept-', '').toUpperCase()}</Text>
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="school-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.infoText}>
                        Year: <Text style={styles.infoBold}>{st.year}</Text> • Section: <Text style={styles.infoBold}>{st.section}</Text>
                      </Text>
                    </View>
                    {st.parentPhone && (
                      <View style={styles.infoRow}>
                        <Ionicons name="call-outline" size={14} color={Colors.textMuted} />
                        <Text style={styles.infoText}>Parent: {st.parentPhone}</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => setSelectedStudent(st)}
                    >
                      <Ionicons name="swap-horizontal" size={14} color={Colors.primary} />
                      <Text style={styles.actionBtnText}>Transfer Section / Details</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              );
            })}
          </View>
        )}

        {/* ── Transfer / Profile Modal ── */}
        <Modal
          visible={!!selectedStudent}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedStudent(null)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setSelectedStudent(null)}
          >
            <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
              {selectedStudent && (
                <>
                  <View style={styles.modalHeader}>
                    <View style={styles.modalAvatar}>
                      <Text style={styles.modalInitials}>
                        {(selectedStudent.fullName || selectedStudent.name || 'S').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle}>{selectedStudent.fullName || selectedStudent.name}</Text>
                      <Text style={styles.modalSubtitle}>
                        Reg: {selectedStudent.regNo || selectedStudent.rollNumber}
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => setSelectedStudent(null)}>
                      <Ionicons name="close" size={24} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>

                  <ScrollView style={styles.modalBody}>
                    <View style={styles.modalSection}>
                      <Text style={styles.modalHeading}>CURRENT ALLOCATION</Text>
                      <Text style={styles.modalText}>
                        Department: <Text style={styles.boldText}>{selectedStudent.departmentId.toUpperCase()}</Text>
                      </Text>
                      <Text style={styles.modalText}>
                        Current Batch: <Text style={styles.boldText}>Year {selectedStudent.year} • Section {selectedStudent.section}</Text>
                      </Text>
                      <Text style={styles.modalText}>
                        Attendance: <Text style={styles.boldText}>{selectedStudent.attendancePercentage || 88}%</Text>
                      </Text>
                    </View>

                    <View style={[styles.modalSection, styles.transferBox]}>
                      <Text style={[styles.modalHeading, { color: Colors.primary }]}>
                        REALLOCATE / TRANSFER STUDENT SECTION
                      </Text>

                      <Text style={styles.fieldLabel}>Target Department:</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                        {departments.slice(0, 10).map((d) => (
                          <TouchableOpacity
                            key={d.id}
                            style={[
                              styles.chip,
                              targetTransferDept === d.id && styles.chipActive,
                            ]}
                            onPress={() => setTargetTransferDept(d.id)}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                targetTransferDept === d.id && styles.chipTextActive,
                              ]}
                            >
                              {d.code}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>

                      <Text style={styles.fieldLabel}>Target Year:</Text>
                      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
                        {([1, 2, 3, 4] as AcademicYear[]).map((y) => (
                          <TouchableOpacity
                            key={y}
                            style={[
                              styles.chip,
                              targetTransferYear === y && styles.chipActive,
                            ]}
                            onPress={() => setTargetTransferYear(y)}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                targetTransferYear === y && styles.chipTextActive,
                              ]}
                            >
                              Year {y}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      <Text style={styles.fieldLabel}>Target Section:</Text>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        {['A', 'B', 'C', 'D', 'E'].map((s) => (
                          <TouchableOpacity
                            key={s}
                            style={[
                              styles.chip,
                              targetTransferSec === s && styles.chipActive,
                            ]}
                            onPress={() => setTargetTransferSec(s)}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                targetTransferSec === s && styles.chipTextActive,
                              ]}
                            >
                              Section {s}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </ScrollView>

                  <View style={styles.modalFooter}>
                    <Button
                      title="Execute Section Transfer"
                      variant="primary"
                      size="md"
                      icon="swap-horizontal"
                      loading={transferLoading}
                      onPress={handleExecuteTransfer}
                    />
                  </View>
                </>
              )}
            </View>
          </TouchableOpacity>
        </Modal>
      </ScrollView>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  filterCard: {
    padding: 16,
    borderRadius: 14,
    gap: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    width: 85,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
    marginRight: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: '#FFF',
  },
  centerBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  emptyCard: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  studentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  studentCard: {
    flex: 1,
    minWidth: 300,
    maxWidth: 580,
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  studentAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  studentInitials: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  studentName: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  studentSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  cardBody: {
    backgroundColor: Colors.surfaceSubtle,
    padding: 8,
    borderRadius: 8,
    gap: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  infoBold: {
    fontWeight: '700',
    color: Colors.text,
  },
  cardActions: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 6,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
    gap: 4,
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 540,
    maxHeight: '85%',
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: 12,
  },
  modalAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalInitials: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  modalBody: {
    marginVertical: 14,
  },
  modalSection: {
    marginBottom: 14,
    gap: 4,
  },
  modalHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  modalText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  boldText: {
    fontWeight: '700',
    color: Colors.text,
  },
  transferBox: {
    backgroundColor: Colors.surfaceSubtle,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 6,
    marginBottom: 4,
  },
  modalFooter: {
    marginTop: 4,
  },
});
