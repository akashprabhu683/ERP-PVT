import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/shell/EmptyState';
import { HODClassStudentsModal } from '../../components/hod/HODClassStudentsModal';
import { DepartmentClassItem } from '../../types/hod';
import { AcademicYear } from '../../types/attendance';
import { User } from '../../types/auth';
import { mockHODService } from '../../services/mock/mockHODService';

export const ClassesScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const departmentId = currentUser?.departmentId || 'dept-cse';
  const hodStaffId = currentUser?.staffId || 'HOD001';
  const hodName = currentUser?.fullName || 'Dr. K. Meenakshi';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [classes, setClasses] = useState<DepartmentClassItem[]>([]);
  const [eligibleFaculty, setEligibleFaculty] = useState<User[]>([]);

  // Filter
  const [yearFilter, setYearFilter] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Create Class Modal
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newYear, setNewYear] = useState<AcademicYear>(1);
  const [newSection, setNewSection] = useState('A');
  const [newRoom, setNewRoom] = useState('');
  const [newCapacity, setNewCapacity] = useState('50');

  // CC Assignment Modal
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [classToAssign, setClassToAssign] = useState<DepartmentClassItem | null>(null);
  const [selectedFacultyId, setSelectedFacultyId] = useState('');
  const [actionInProgress, setActionInProgress] = useState(false);

  // Student Details Modal
  const [studentsModalVisible, setStudentsModalVisible] = useState(false);
  const [selectedClassForStudents, setSelectedClassForStudents] = useState<DepartmentClassItem | null>(null);

  const openStudentsModal = (cls: DepartmentClassItem) => {
    setSelectedClassForStudents(cls);
    setStudentsModalVisible(true);
  };

  // Edit Class Modal
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [classToEdit, setClassToEdit] = useState<DepartmentClassItem | null>(null);
  const [editRoom, setEditRoom] = useState('');
  const [editCapacity, setEditCapacity] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [classList, facultyList] = await Promise.all([
        mockHODService.getDepartmentClasses(departmentId),
        mockHODService.getEligibleFaculty(departmentId),
      ]);
      setClasses(classList);
      setEligibleFaculty(facultyList);
    } catch (e) {
      console.error('Failed to load class management data', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [departmentId]);

  useEffect(() => {
    loadData();
    const unsub = mockHODService.subscribe(() => {
      loadData();
    });
    return unsub;
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Filtered classes
  const filteredClasses = classes.filter((c) => {
    if (yearFilter !== 'ALL' && c.year !== yearFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchLabel = c.label.toLowerCase().includes(q);
      const matchRoom = c.room.toLowerCase().includes(q);
      const matchCC = (c.classCoordinatorName || '').toLowerCase().includes(q);
      if (!matchLabel && !matchRoom && !matchCC) return false;
    }
    return true;
  });

  // Handle Create Class
  const handleCreateClass = async () => {
    if (!newSection.trim()) {
      Alert.alert('Validation Error', 'Section letter (e.g. A, B, C) is required.');
      return;
    }

    try {
      setActionInProgress(true);
      await mockHODService.createClass(
        {
          departmentId,
          departmentName: currentUser?.departmentName || 'Computer Science & Engineering',
          year: newYear,
          section: newSection.trim().toUpperCase(),
          room: newRoom.trim() || 'TBD',
          capacity: parseInt(newCapacity, 10) || 50,
        },
        hodStaffId,
        hodName
      );
      setCreateModalVisible(false);
      setNewSection('A');
      setNewRoom('');
      Alert.alert('Class Created', 'New class batch has been registered in departmental records.');
      loadData();
    } catch (err: any) {
      Alert.alert('Creation Failed', err.message || 'Could not create class.');
    } finally {
      setActionInProgress(false);
    }
  };

  // Handle Assign CC
  const openAssignModal = (cls: DepartmentClassItem) => {
    setClassToAssign(cls);
    setSelectedFacultyId(cls.classCoordinatorId || '');
    setAssignModalVisible(true);
  };

  const handleConfirmAssignCC = async () => {
    if (!selectedFacultyId) {
      Alert.alert('Validation Error', 'Please select a faculty member to appoint as Class Coordinator.');
      return;
    }
    if (!classToAssign) return;

    try {
      setActionInProgress(true);
      await mockHODService.assignClassCoordinator(classToAssign.id, selectedFacultyId, hodStaffId, hodName);
      setAssignModalVisible(false);
      Alert.alert('Coordinator Appointed', `Class Coordinator updated for ${classToAssign.label}.`);
      loadData();
    } catch (err: any) {
      Alert.alert('Assignment Conflict', err.message || 'Could not assign Class Coordinator.');
    } finally {
      setActionInProgress(false);
    }
  };

  // Handle Edit Class Details
  const openEditModal = (cls: DepartmentClassItem) => {
    setClassToEdit(cls);
    setEditRoom(cls.room);
    setEditCapacity(cls.capacity.toString());
    setEditModalVisible(true);
  };

  const handleSaveClassEdit = async () => {
    if (!classToEdit) return;

    try {
      setActionInProgress(true);
      await mockHODService.updateClass(
        classToEdit.id,
        {
          room: editRoom.trim() || classToEdit.room,
          capacity: parseInt(editCapacity, 10) || classToEdit.capacity,
        },
        hodStaffId,
        hodName
      );
      setEditModalVisible(false);
      Alert.alert('Class Updated', `Details for ${classToEdit.label} have been saved.`);
      loadData();
    } catch (err: any) {
      Alert.alert('Update Failed', err.message || 'Could not update class details.');
    } finally {
      setActionInProgress(false);
    }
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
            <Text style={styles.title}>Department Classes & Batches</Text>
            <Text style={styles.subtitle}>
              Manage sections, rooms, capacity, and Class Coordinator assignments
            </Text>
          </View>

          <TouchableOpacity
            style={styles.newClassBtn}
            onPress={() => setCreateModalVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={18} color={Colors.textInverse} style={{ marginRight: 4 }} />
            <Text style={styles.newClassBtnText}>New Class</Text>
          </TouchableOpacity>
        </View>

        {/* Year Filter Tabs */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterBtn, yearFilter === 'ALL' && styles.filterBtnActive]}
            onPress={() => setYearFilter('ALL')}
          >
            <Text style={[styles.filterText, yearFilter === 'ALL' && styles.filterTextActive]}>
              All Years ({classes.length})
            </Text>
          </TouchableOpacity>

          {[1, 2, 3, 4].map((yr) => (
            <TouchableOpacity
              key={yr}
              style={[styles.filterBtn, yearFilter === yr && styles.filterBtnActive]}
              onPress={() => setYearFilter(yr as AcademicYear)}
            >
              <Text style={[styles.filterText, yearFilter === yr && styles.filterTextActive]}>
                Year {yr}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Search Input */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by class label, room, or coordinator..."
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
      </View>

      {/* Grid of Classes */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading class batches...</Text>
        </View>
      ) : filteredClasses.length === 0 ? (
        <EmptyState
          icon="school-outline"
          title="No Classes Found"
          description="No department batches match the current filter or search criteria."
          actionLabel="Create Class"
          onAction={() => setCreateModalVisible(true)}
        />
      ) : (
        <View style={styles.grid}>
          {filteredClasses.map((item) => {
            const hasCC = !!item.classCoordinatorId;

            return (
              <View key={item.id} style={styles.card}>
                <TouchableOpacity
                  style={styles.cardHeader}
                  onPress={() => openStudentsModal(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.labelRow}>
                    <Text style={styles.cardClassLabel}>{item.label}</Text>
                    <Badge label={`Year ${item.year}`} variant="primary" size="sm" />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TouchableOpacity onPress={() => openEditModal(item)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                      <Ionicons name="create-outline" size={18} color={Colors.textMuted} />
                    </TouchableOpacity>
                    <Ionicons name="chevron-forward" size={18} color={Colors.primary} />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cardBody}
                  onPress={() => openStudentsModal(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.infoRow}>
                    <Ionicons name="people-outline" size={15} color={Colors.textMuted} />
                    <Text style={styles.infoLabel}>Enrolled / Capacity:</Text>
                    <Text style={styles.infoVal}>
                      {item.enrolledStudentsCount} / {item.capacity} Students
                    </Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons name="business-outline" size={15} color={Colors.textMuted} />
                    <Text style={styles.infoLabel}>Lecture Hall:</Text>
                    <Text style={styles.infoVal}>{item.room}</Text>
                  </View>

                  <View style={[styles.infoRow, { alignItems: 'flex-start' }]}>
                    <Ionicons name="ribbon-outline" size={15} color={hasCC ? Colors.primary : Colors.textMuted} style={{ marginTop: 2 }} />
                    <Text style={styles.infoLabel}>Coordinator:</Text>
                    <Text
                      style={[styles.infoVal, hasCC ? { color: Colors.primaryDark, fontWeight: '700' } : { color: Colors.textMuted }]}
                      numberOfLines={1}
                    >
                      {item.classCoordinatorName || 'Unassigned'}
                    </Text>
                  </View>

                  {/* View Students CTA */}
                  <View style={styles.viewStudentsBtn}>
                    <Ionicons name="people" size={14} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.viewStudentsBtnText}>
                      View Student Roster ({item.enrolledStudentsCount} Students)
                    </Text>
                    <Ionicons name="arrow-forward" size={13} color={Colors.primary} style={{ marginLeft: 'auto' }} />
                  </View>
                </TouchableOpacity>

                {/* CC Assignment Button */}
                <TouchableOpacity
                  style={[styles.assignCCBtn, hasCC ? styles.assignCCBtnOutline : styles.assignCCBtnFilled]}
                  onPress={() => openAssignModal(item)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={15}
                    color={hasCC ? Colors.primary : Colors.textInverse}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.assignCCText, hasCC ? styles.assignCCTextOutline : styles.assignCCTextFilled]}>
                    {hasCC ? 'Change Coordinator' : 'Appoint Coordinator'}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}

      {/* ------------------------------------------------------------- */}
      {/* CREATE CLASS MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={createModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Register New Class</Text>
                <Text style={styles.modalSub}>Add course batch section to {currentUser?.departmentName}</Text>
              </View>
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {/* Year Selector */}
            <Text style={styles.inputLabel}>Academic Year</Text>
            <View style={styles.modalYearRow}>
              {[1, 2, 3, 4].map((yr) => (
                <TouchableOpacity
                  key={yr}
                  style={[styles.yearChoiceBtn, newYear === yr && styles.yearChoiceBtnActive]}
                  onPress={() => setNewYear(yr as AcademicYear)}
                >
                  <Text style={[styles.yearChoiceText, newYear === yr && styles.yearChoiceTextActive]}>
                    Year {yr}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Section Input */}
            <Text style={styles.inputLabel}>Section Letter (e.g. A, B, C)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. A"
              placeholderTextColor={Colors.textMuted}
              value={newSection}
              onChangeText={setNewSection}
              maxLength={2}
              autoCapitalize="characters"
            />

            {/* Room Input */}
            <Text style={styles.inputLabel}>Allocated Hall / Lab</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Hall 301, Lab CSE-1"
              placeholderTextColor={Colors.textMuted}
              value={newRoom}
              onChangeText={setNewRoom}
            />

            {/* Capacity Input */}
            <Text style={styles.inputLabel}>Student Capacity</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="50"
              placeholderTextColor={Colors.textMuted}
              value={newCapacity}
              onChangeText={setNewCapacity}
              keyboardType="numeric"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setCreateModalVisible(false)}
                disabled={actionInProgress}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleCreateClass}
                disabled={actionInProgress}
              >
                <Text style={styles.modalConfirmBtnText}>
                  {actionInProgress ? 'Creating...' : 'Create Class'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* CC APPOINTMENT MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={assignModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '85%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Appoint Class Coordinator</Text>
                <Text style={styles.modalSub}>{classToAssign?.label} • Select verified faculty</Text>
              </View>
              <TouchableOpacity onPress={() => setAssignModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Eligible Department Faculty Members</Text>
            <ScrollView style={{ maxHeight: 300, marginVertical: 8 }}>
              {eligibleFaculty.length === 0 ? (
                <Text style={{ textAlign: 'center', padding: 20, color: Colors.textMuted }}>
                  No verified faculty members available.
                </Text>
              ) : (
                eligibleFaculty.map((f, idx) => {
                  const isSelected = selectedFacultyId === f.staffId || selectedFacultyId === f.id;
                  const alreadyCCForOther =
                    f.isCC && f.ccClassId && f.ccClassId !== classToAssign?.label;

                  return (
                    <TouchableOpacity
                      key={`${f.id || f.staffId || 'faculty'}-${idx}`}
                      style={[
                        styles.facultySelectTile,
                        isSelected && styles.facultySelectTileActive,
                        alreadyCCForOther && styles.facultySelectTileDisabled,
                      ]}
                      onPress={() => {
                        if (alreadyCCForOther) {
                          Alert.alert('Conflicting Assignment', `${f.fullName} is already coordinator for ${f.ccClassId}.`);
                          return;
                        }
                        setSelectedFacultyId(f.staffId);
                      }}
                    >
                      <View style={[styles.avatarCircle, isSelected && { backgroundColor: Colors.primary }]}>
                        <Text style={[styles.avatarText, isSelected && { color: Colors.textInverse }]}>
                          {f.fullName.charAt(0)}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.facultyTileName}>{f.fullName}</Text>
                        <Text style={styles.facultyTileMeta}>
                          {f.staffId} • {f.designation}
                        </Text>
                        {alreadyCCForOther && (
                          <Text style={styles.facultyConflictText}>
                            ⚠️ Assigned to {f.ccClassId}
                          </Text>
                        )}
                      </View>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAssignModalVisible(false)}
                disabled={actionInProgress}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleConfirmAssignCC}
                disabled={!selectedFacultyId || actionInProgress}
              >
                <Text style={styles.modalConfirmBtnText}>
                  {actionInProgress ? 'Updating...' : 'Confirm Appointment'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* EDIT CLASS DETAILS MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={editModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Edit Class Details</Text>
                <Text style={styles.modalSub}>{classToEdit?.label}</Text>
              </View>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Allocated Hall / Lab</Text>
            <TextInput
              style={styles.modalInput}
              value={editRoom}
              onChangeText={setEditRoom}
            />

            <Text style={styles.inputLabel}>Student Capacity</Text>
            <TextInput
              style={styles.modalInput}
              value={editCapacity}
              onChangeText={setEditCapacity}
              keyboardType="numeric"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditModalVisible(false)}
                disabled={actionInProgress}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleSaveClassEdit}
                disabled={actionInProgress}
              >
                <Text style={styles.modalConfirmBtnText}>
                  {actionInProgress ? 'Saving...' : 'Save Changes'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* STUDENT DETAILS MODAL */}
      <HODClassStudentsModal
        visible={studentsModalVisible}
        classItem={selectedClassForStudents}
        onClose={() => setStudentsModalVisible(false)}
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
    marginBottom: 12,
  },
  newClassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  newClassBtnText: {
    color: Colors.textInverse,
    fontSize: 13,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  filterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardClassLabel: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  cardBody: {
    gap: 8,
    marginBottom: 14,
  },
  viewStudentsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 6,
  },
  viewStudentsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  infoVal: {
    fontSize: 12,
    color: Colors.text,
    fontWeight: '700',
    flex: 1,
  },
  assignCCBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 8,
  },
  assignCCBtnFilled: {
    backgroundColor: Colors.primary,
  },
  assignCCBtnOutline: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  assignCCText: {
    fontSize: 12,
    fontWeight: '700',
  },
  assignCCTextFilled: {
    color: Colors.textInverse,
  },
  assignCCTextOutline: {
    color: Colors.primaryDark,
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
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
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
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
    marginTop: 8,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: Colors.text,
    backgroundColor: Colors.surfaceSubtle,
  },
  modalYearRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  yearChoiceBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  yearChoiceBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  yearChoiceText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  yearChoiceTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  modalConfirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  facultySelectTile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
    gap: 10,
  },
  facultySelectTileActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  facultySelectTileDisabled: {
    opacity: 0.6,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  facultyTileName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  facultyTileMeta: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  facultyConflictText: {
    fontSize: 10,
    color: Colors.absentDark,
    fontWeight: '600',
    marginTop: 2,
  },
});
