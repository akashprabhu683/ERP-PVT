import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { PageContainer } from '../../components/common/PageContainer';
import { ClassSectionOverview } from '../../types/superadmin';
import { Student, AcademicYear, Department } from '../../types/attendance';
import { superAdminService } from '../../services/superadmin/superAdminService';
import { AttendanceStorage } from '../../services/attendanceStorage';

export const SuperAdminClassesScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sections, setSections] = useState<ClassSectionOverview[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | 'ALL'>('ALL');
  const [selectedSec, setSelectedSec] = useState<string | 'ALL'>('ALL');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Student roster modal state
  const [rosterModalVisible, setRosterModalVisible] = useState(false);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [selectedSectionItem, setSelectedSectionItem] = useState<ClassSectionOverview | null>(null);
  const [sectionStudents, setSectionStudents] = useState<Student[]>([]);

  const loadClasses = async () => {
    try {
      setLoading(true);
      const [data, depts] = await Promise.all([
        superAdminService.getClassSectionsOverview(
          selectedDept !== 'ALL' ? selectedDept : undefined,
          selectedYear !== 'ALL' ? (selectedYear as number) : undefined
        ),
        AttendanceStorage.getDepartments(),
      ]);
      setSections(data);
      setDepartments(depts);
    } catch (e) {
      console.error('Failed to load class sections in super admin', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, [selectedDept, selectedYear]);

  const onRefresh = () => {
    setRefreshing(true);
    loadClasses();
  };

  const openStudentRoster = async (item: ClassSectionOverview) => {
    try {
      setSelectedSectionItem(item);
      setRosterModalVisible(true);
      setRosterLoading(true);
      const students = await AttendanceStorage.getStudentsForSection(
        item.departmentId,
        item.year as AcademicYear,
        item.section
      );
      setSectionStudents(students);
    } catch (e) {
      console.error('Failed to load students for section', e);
    } finally {
      setRosterLoading(false);
    }
  };

  const filteredSections = sections.filter((s) => {
    if (selectedSec !== 'ALL' && s.section.toUpperCase() !== selectedSec.toUpperCase()) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.departmentName.toLowerCase().includes(q) ||
        (s.ccUser && s.ccUser.fullName.toLowerCase().includes(q))
      );
    }
    return true;
  });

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
            <Text style={styles.title}>Classes, Batches & Sections Directory</Text>
            <Text style={styles.subtitle}>
              Master allocation of Academic Years (I–IV), Sections (A–E), Class Coordinators, and Students
            </Text>
          </View>
          <Badge label={`${filteredSections.length} SECTIONS`} variant="purple" size="md" />
        </View>

        {/* ── Filters Card ── */}
        <Card style={styles.filterCard}>
          {/* Search Bar */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Class code, Department, or Coordinator..."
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

          {/* Academic Year Filter */}
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Academic Year:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {(['ALL', 1, 2, 3, 4] as const).map((yr) => (
                <TouchableOpacity
                  key={String(yr)}
                  style={[styles.chip, selectedYear === yr && styles.chipActive]}
                  onPress={() => setSelectedYear(yr)}
                >
                  <Text style={[styles.chipText, selectedYear === yr && styles.chipTextActive]}>
                    {yr === 'ALL' ? 'All Years' : `Year ${yr}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Section Filter (A, B, C, D, E) */}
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
        </Card>

        {/* ── Sections Grid ── */}
        {loading && !refreshing ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading class sections...</Text>
          </View>
        ) : filteredSections.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="school-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Class Sections Match Filter</Text>
            <Text style={styles.emptySubtitle}>Try changing selected year or section filter.</Text>
          </Card>
        ) : (
          <View style={styles.grid}>
            {filteredSections.map((sec) => (
              <Card key={sec.id} style={styles.sectionCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.yearSecBadge}>
                    <Text style={styles.yearSecText}>
                      Yr {sec.year} • Sec {sec.section}
                    </Text>
                  </View>
                  <Badge
                    label={`${sec.averageAttendance}% AVG`}
                    variant={sec.averageAttendance >= 85 ? 'success' : 'warning'}
                    size="sm"
                  />
                </View>

                <Text style={styles.deptNameText}>{sec.departmentName}</Text>
                <Text style={styles.batchNameText}>{sec.name}</Text>

                <View style={styles.cardBody}>
                  {/* Coordinator */}
                  <View style={styles.infoRow}>
                    <Ionicons name="person-circle-outline" size={16} color={Colors.primary} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.infoLabelText}>Class Coordinator (CC):</Text>
                      <Text style={styles.infoValueText}>
                        {sec.ccUser ? sec.ccUser.fullName : 'Assigned by HOD'}
                      </Text>
                    </View>
                  </View>

                  {/* Student Count */}
                  <View style={styles.infoRow}>
                    <Ionicons name="people-outline" size={16} color={Colors.textMuted} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.infoLabelText}>Enrolled Students:</Text>
                      <Text style={styles.infoValueText}>
                        {sec.studentsCount} Students (Section {sec.section})
                      </Text>
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.rosterBtn}
                  onPress={() => openStudentRoster(sec)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="list-outline" size={16} color={Colors.primary} />
                  <Text style={styles.rosterBtnText}>View Student Name List & Attendance</Text>
                </TouchableOpacity>
              </Card>
            ))}
          </View>
        )}

        {/* ── Section Student Roster Modal ── */}
        <Modal
          visible={rosterModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setRosterModalVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setRosterModalVisible(false)}
          >
            <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
              {selectedSectionItem && (
                <>
                  <View style={styles.modalHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle}>
                        {selectedSectionItem.departmentName}
                      </Text>
                      <Text style={styles.modalSubtitle}>
                        Year {selectedSectionItem.year} • Section {selectedSectionItem.section} (
                        {sectionStudents.length} Students)
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => setRosterModalVisible(false)}>
                      <Ionicons name="close" size={24} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>

                  {rosterLoading ? (
                    <View style={styles.modalCenterBox}>
                      <ActivityIndicator size="large" color={Colors.primary} />
                      <Text style={styles.loadingText}>Loading student list...</Text>
                    </View>
                  ) : (
                    <ScrollView style={styles.modalScroll}>
                      <View style={styles.studentList}>
                        {sectionStudents.map((st, idx) => {
                          const displayName = st.fullName || st.name || 'Student';
                          const displayRoll = st.regNo || st.rollNumber || 'N/A';
                          const attRate = st.attendancePercentage !== undefined ? st.attendancePercentage : 88;

                          return (
                            <View key={st.id || idx} style={styles.studentItem}>
                              <View style={styles.studentAvatar}>
                                <Text style={styles.studentInitial}>
                                  {displayName.charAt(0).toUpperCase()}
                                </Text>
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.studentName}>{displayName}</Text>
                                <Text style={styles.studentRoll}>
                                  Reg: {displayRoll} • Sec {st.section}
                                </Text>
                                {st.parentPhone && (
                                  <Text style={styles.studentParent}>Parent: {st.parentPhone}</Text>
                                )}
                              </View>
                              <Badge
                                label={`${attRate}%`}
                                variant={
                                  attRate >= 85 ? 'success' : attRate >= 75 ? 'warning' : 'error'
                                }
                                size="sm"
                              />
                            </View>
                          );
                        })}
                      </View>
                    </ScrollView>
                  )}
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
    width: 95,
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  sectionCard: {
    flex: 1,
    minWidth: 320,
    maxWidth: 580,
    padding: 16,
    borderRadius: 14,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  yearSecBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  yearSecText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  deptNameText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  batchNameText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  cardBody: {
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 8,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoLabelText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  infoValueText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  rosterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  rosterBtnText: {
    fontSize: 12,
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
    maxWidth: 600,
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
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  modalCenterBox: {
    padding: 40,
    alignItems: 'center',
  },
  modalScroll: {
    marginTop: 10,
  },
  studentList: {
    gap: 8,
  },
  studentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 8,
    gap: 10,
  },
  studentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  studentInitial: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
  },
  studentName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  studentRoll: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  studentParent: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
});
