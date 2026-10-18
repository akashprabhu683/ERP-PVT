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
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../theme/colors';
import { Badge } from '../../components/common/Badge';
import { ClassSectionOverview } from '../types/superadmin';
import { Student, AcademicYear, Department } from '../../types/attendance';
import { User } from '../../types/auth';
import { superAdminService } from '../services/superAdminService';
import { AttendanceStorage } from '../../services/attendanceStorage';

type ViewMode = 'SECTIONS' | 'IMPORT_WIZARD';

interface ColumnMapping {
  csvHeader: string;
  erpField: string;
  exampleValue: string;
  status: 'MATCHED' | 'OPTIONAL' | 'UNMATCHED';
}

export const SuperAdminClassesScreen: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('SECTIONS');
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

  // Class Coordinator modal state
  const [ccModalVisible, setCcModalVisible] = useState(false);
  const [selectedSectionForCc, setSelectedSectionForCc] = useState<ClassSectionOverview | null>(null);
  const [facultyOptions, setFacultyOptions] = useState<User[]>([]);
  const [facultyLoading, setFacultyLoading] = useState(false);
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>('');
  const [ccAssigning, setCcAssigning] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Wizard state (Timetable CSV Ingestion)
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [importing, setImporting] = useState(false);

  const columnMappings: ColumnMapping[] = [
    { csvHeader: 'department_code', erpField: 'Department Code', exampleValue: 'CSE', status: 'MATCHED' },
    { csvHeader: 'academic_year', erpField: 'Year (1-4)', exampleValue: '3', status: 'MATCHED' },
    { csvHeader: 'section_name', erpField: 'Section (A-D)', exampleValue: 'A', status: 'MATCHED' },
    { csvHeader: 'day_of_week', erpField: 'Day of Week', exampleValue: 'Monday', status: 'MATCHED' },
    { csvHeader: 'period_id', erpField: 'Period Slot', exampleValue: 'P2 (09:45 - 10:40)', status: 'MATCHED' },
    { csvHeader: 'subject_code', erpField: 'Subject Code', exampleValue: 'CS301', status: 'MATCHED' },
    { csvHeader: 'subject_name', erpField: 'Subject Name', exampleValue: 'Operating Systems', status: 'MATCHED' },
    { csvHeader: 'faculty_staff_id', erpField: 'Faculty ID', exampleValue: 'staff-01', status: 'MATCHED' },
    { csvHeader: 'room_number', erpField: 'Room / Hall', exampleValue: 'CSE Lab 2', status: 'OPTIONAL' },
  ];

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
      const students = await superAdminService.getClassRoster(item.id);
      setSectionStudents(students);
    } catch (e) {
      console.error('Failed to load students for section', e);
    } finally {
      setRosterLoading(false);
    }
  };

  const openCcModal = async (section: ClassSectionOverview) => {
    setSelectedSectionForCc(section);
    setSelectedFacultyId(section.ccUser?.staffId || section.ccUser?.id || '');
    setStatusMessage(null);
    setCcModalVisible(true);
    setFacultyLoading(true);
    try {
      const staff = await superAdminService.getAllStaff({
        departmentId: section.departmentId,
      });
      setFacultyOptions(staff);
    } catch (err) {
      console.warn('Failed to load faculty for CC assignment:', err);
    } finally {
      setFacultyLoading(false);
    }
  };

  const handleAssignCc = async () => {
    if (!selectedSectionForCc || !selectedFacultyId) {
      setStatusMessage({ type: 'error', text: 'Please select a faculty member to assign.' });
      return;
    }
    setCcAssigning(true);
    setStatusMessage(null);
    try {
      const res = await superAdminService.assignClassCoordinator(selectedSectionForCc.id, selectedFacultyId);
      setStatusMessage({ type: 'success', text: res.message });
      await loadClasses();
      setTimeout(() => {
        setCcModalVisible(false);
      }, 1500);
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err?.message || 'Failed to assign coordinator.' });
    } finally {
      setCcAssigning(false);
    }
  };

  const handleSimulateImport = () => {
    Alert.alert(
      'Backend Route Pending',
      'Timetable batch CSV ingestion (POST /api/v1/classes/timetable/import) is not yet supported by the server API. Timetables are assigned and maintained via individual Class Coordinator bindings.'
    );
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
    <ScrollView
      style={styles.mainContainer}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* ── Top Header matching 28-Web-Timetable-import.png ── */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.pageTitle}>Timetable & classes</Text>
          <Text style={styles.pageSubtitle}>
            Import timetable CSV, manage class sections, and assign coordinators.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.primaryAmberBtn}
          onPress={() => setViewMode(viewMode === 'SECTIONS' ? 'IMPORT_WIZARD' : 'SECTIONS')}
          activeOpacity={0.8}
        >
          <Ionicons
            name={viewMode === 'SECTIONS' ? 'cloud-upload-outline' : 'grid-outline'}
            size={16}
            color="#132B23"
          />
          <Text style={styles.primaryAmberBtnText}>
            {viewMode === 'SECTIONS' ? 'Import Timetable Wizard' : 'View Class Sections'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Toggle Pills: [ Class Sections ] [ Timetable Import ] ── */}
      <View style={styles.togglePillRow}>
        <TouchableOpacity
          style={[styles.togglePill, viewMode === 'SECTIONS' && styles.togglePillActive]}
          onPress={() => setViewMode('SECTIONS')}
          activeOpacity={0.8}
        >
          <Text style={[styles.togglePillText, viewMode === 'SECTIONS' && styles.togglePillTextActive]}>
            Class Sections ({sections.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.togglePill, viewMode === 'IMPORT_WIZARD' && styles.togglePillActive]}
          onPress={() => setViewMode('IMPORT_WIZARD')}
          activeOpacity={0.8}
        >
          <Text style={[styles.togglePillText, viewMode === 'IMPORT_WIZARD' && styles.togglePillTextActive]}>
            Timetable Import Wizard
          </Text>
        </TouchableOpacity>
      </View>

      {viewMode === 'IMPORT_WIZARD' ? (
        /* ── Timetable Import 4-Step Wizard (28-Web-Timetable-import.png) ── */
        <View style={styles.wizardCard}>
          {/* 4-Step Progress Indicator */}
          <View style={styles.wizardStepsRow}>
            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, wizardStep >= 1 && styles.stepCircleDone]}>
                <Ionicons name="checkmark" size={13} color="#FFFFFF" />
              </View>
              <Text style={[styles.stepLabel, wizardStep >= 1 && styles.stepLabelDone]}>
                1. Upload file
              </Text>
            </View>

            <View style={[styles.stepLine, wizardStep >= 2 && styles.stepLineActive]} />

            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, wizardStep === 2 ? styles.stepCircleActive : wizardStep > 2 ? styles.stepCircleDone : null]}>
                <Text style={styles.stepNumText}>2</Text>
              </View>
              <Text style={[styles.stepLabel, wizardStep === 2 && styles.stepLabelActive]}>
                2. Match columns
              </Text>
            </View>

            <View style={[styles.stepLine, wizardStep >= 3 && styles.stepLineActive]} />

            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, wizardStep >= 3 ? styles.stepCircleActive : null]}>
                <Text style={styles.stepNumText}>3</Text>
              </View>
              <Text style={[styles.stepLabel, wizardStep >= 3 && styles.stepLabelActive]}>
                3. Review
              </Text>
            </View>

            <View style={[styles.stepLine, wizardStep >= 4 && styles.stepLineActive]} />

            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, wizardStep >= 4 ? styles.stepCircleActive : null]}>
                <Text style={styles.stepNumText}>4</Text>
              </View>
              <Text style={[styles.stepLabel, wizardStep >= 4 && styles.stepLabelActive]}>
                4. Done
              </Text>
            </View>
          </View>

          {wizardStep === 1 ? (
            <View style={styles.wizardUploadContainer}>
              <View style={styles.amberAlertBanner}>
                <Ionicons name="information-circle" size={18} color="#8D5B00" />
                <Text style={styles.amberAlertText}>
                  Backend Route Pending: Bulk timetable CSV ingestion (POST /api/v1/classes/timetable/import) is not yet supported by the server API. Timetables are assigned and maintained via individual Class Coordinator bindings.
                </Text>
              </View>
              <View style={styles.dropZoneBox}>
                <Ionicons name="cloud-upload-outline" size={44} color="#16533D" />
                <Text style={styles.dropZoneTitle}>Upload Timetable CSV File</Text>
                <Text style={styles.dropZoneSub}>
                  Expected schema: department_code, academic_year, section_name, day_of_week, period_id, subject_code, faculty_staff_id.
                </Text>
                <TouchableOpacity
                  style={styles.wizardProceedBtn}
                  onPress={() => setWizardStep(2)}
                >
                  <Text style={styles.wizardProceedBtnText}>Inspect Required Schema Headers →</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              {/* Amber Alert Banner */}
              <View style={styles.amberAlertBanner}>
                <Ionicons name="information-circle" size={18} color="#8D5B00" />
                <Text style={styles.amberAlertText}>
                  Institutional Schema Requirements: Verify that CSV columns conform to expected ERP field mappings before attempting import.
                </Text>
              </View>

              {/* Column Mapping Table */}
              <View style={styles.mappingTable}>
                <View style={styles.mappingTableHeader}>
                  <Text style={[styles.th, { flex: 2 }]}>CSV HEADER / COLUMN</Text>
                  <Text style={[styles.th, { flex: 2.2 }]}>MAPS TO ERP FIELD</Text>
                  <Text style={[styles.th, { flex: 2.2 }]}>EXAMPLE VALUE</Text>
                  <Text style={[styles.th, { flex: 1.2, textAlign: 'right' }]}>STATUS</Text>
                </View>

                {columnMappings.map((col, idx) => (
                  <View key={idx} style={styles.mappingTableRow}>
                    {/* CSV Header */}
                    <View style={{ flex: 2 }}>
                      <Text style={styles.monoColText}>{col.csvHeader}</Text>
                    </View>

                    {/* ERP Field */}
                    <View style={{ flex: 2.2 }}>
                      <View style={styles.fieldDropdownPill}>
                        <Text style={styles.fieldNameText}>{col.erpField}</Text>
                        <Ionicons name="chevron-down" size={12} color="#78716C" />
                      </View>
                    </View>

                    {/* Example Value */}
                    <View style={{ flex: 2.2 }}>
                      <Text style={styles.sampleValText}>{col.exampleValue}</Text>
                    </View>

                    {/* Status */}
                    <View style={{ flex: 1.2, alignItems: 'flex-end' }}>
                      <View style={col.status === 'MATCHED' ? styles.statusGreenBadge : styles.statusGrayBadge}>
                        <Ionicons
                          name={col.status === 'MATCHED' ? 'checkmark-circle' : 'ellipsis-horizontal-circle'}
                          size={12}
                          color={col.status === 'MATCHED' ? '#16533D' : '#78716C'}
                        />
                        <Text style={col.status === 'MATCHED' ? styles.statusGreenBadgeText : styles.statusGrayBadgeText}>
                          {col.status}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>

              {/* Wizard Footer Controls */}
              <View style={styles.wizardFooter}>
                <TouchableOpacity
                  style={styles.wizardBackBtn}
                  onPress={() => setWizardStep(1)}
                >
                  <Text style={styles.wizardBackBtnText}>← Back to File Upload</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.wizardProceedBtn}
                  onPress={handleSimulateImport}
                  disabled={importing}
                >
                  <Text style={styles.wizardProceedBtnText}>Confirm Ingestion</Text>
                  <Ionicons name="arrow-forward" size={14} color="#132B23" />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      ) : (
        /* ── Class Sections List View ── */
        <View style={styles.sectionsContainer}>
          {/* Filter Bar */}
          <View style={styles.filterCard}>
            <View style={styles.searchBar}>
              <Ionicons name="search" size={16} color="#78716C" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by class name, section, department, or CC..."
                placeholderTextColor="#A8A29E"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color="#78716C" />
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.chipRow}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <TouchableOpacity
                  style={[styles.filterChip, selectedDept === 'ALL' && styles.filterChipActive]}
                  onPress={() => setSelectedDept('ALL')}
                >
                  <Text style={[styles.filterChipText, selectedDept === 'ALL' && styles.filterChipTextActive]}>
                    All Departments
                  </Text>
                </TouchableOpacity>
                {departments.map((d) => (
                  <TouchableOpacity
                    key={d.id}
                    style={[styles.filterChip, selectedDept === d.id && styles.filterChipActive]}
                    onPress={() => setSelectedDept(d.id)}
                  >
                    <Text style={[styles.filterChipText, selectedDept === d.id && styles.filterChipTextActive]}>
                      {d.code}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>

          {/* Sections Table */}
          <View style={styles.tableCard}>
            <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ minWidth: 760 }}>
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.th, { flex: 2.2 }]}>CLASS & SECTION</Text>
                  <Text style={[styles.th, { flex: 1.8 }]}>DEPARTMENT</Text>
                  <Text style={[styles.th, { flex: 2.0 }]}>CLASS COORDINATOR</Text>
                  <Text style={[styles.th, { flex: 1, textAlign: 'center' }]}>STUDENTS</Text>
                  <Text style={[styles.th, { flex: 1.2, textAlign: 'right' }]}>AVG ATTD</Text>
                  <Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>ACTION</Text>
                </View>

                {filteredSections.length === 0 ? (
                  <View style={styles.emptyTableBox}>
                    <Ionicons name="grid-outline" size={32} color="#78716C" />
                    <Text style={styles.emptyTableTitle}>No class sections found</Text>
                    <Text style={styles.emptyTableSub}>Nothing here yet for the selected filters.</Text>
                  </View>
                ) : (
                  filteredSections.map((sec) => (
                    <View key={sec.id} style={styles.tableRow}>
                      {/* Class Name */}
                      <View style={{ flex: 2.2 }}>
                        <Text style={styles.rowMainText}>{sec.name}</Text>
                        <Text style={styles.rowSubText}>{sec.code}</Text>
                      </View>

                      {/* Department */}
                      <View style={{ flex: 1.8 }}>
                        <Text style={styles.rowBodyText} numberOfLines={1}>{sec.departmentName}</Text>
                      </View>

                      {/* Class Coordinator */}
                      <TouchableOpacity
                        style={{ flex: 2.0, minHeight: 44, justifyContent: 'center' }}
                        onPress={() => openCcModal(sec)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.rowMainText} numberOfLines={1}>
                          {sec.ccUser ? sec.ccUser.fullName : 'Vacant / Not Set'}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                          <Text style={[styles.rowSubText, { color: sec.ccUser ? '#5B6660' : '#1E5E4F', fontWeight: '600' }]}>
                            {sec.ccUser ? sec.ccUser.staffId : '+ Assign CC'}
                          </Text>
                          <Ionicons name="pencil" size={11} color="#1E5E4F" />
                        </View>
                      </TouchableOpacity>

                      {/* Students Count */}
                      <Text style={[styles.rowBodyText, { flex: 1, textAlign: 'center' }]}>
                        {sec.studentsCount}
                      </Text>

                      {/* Average Attendance */}
                      <View style={{ flex: 1.2, alignItems: 'flex-end' }}>
                        <Badge
                          label={`${sec.averageAttendance}%`}
                          variant={
                            sec.averageAttendance >= 85
                              ? 'success'
                              : sec.averageAttendance >= 75
                              ? 'warning'
                              : 'error'
                          }
                          size="sm"
                        />
                      </View>

                      {/* Action */}
                      <View style={{ flex: 1, alignItems: 'flex-end' }}>
                        <TouchableOpacity
                          style={styles.rosterViewBtn}
                          onPress={() => openStudentRoster(sec)}
                        >
                          <Ionicons name="people-outline" size={13} color="#16533D" />
                          <Text style={styles.rosterViewBtnText}>Roster</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>

            <View style={styles.paginationFooter}>
              <Text style={styles.paginationText}>
                {filteredSections.length === 0
                  ? 'Showing 0 class sections'
                  : `Showing 1-${filteredSections.length} of ${filteredSections.length} class sections`}
              </Text>
              <View style={styles.pageBtnActive}>
                <Text style={styles.pageBtnTextActive}>1</Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* ── Student Roster Modal ── */}
      <Modal visible={rosterModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {selectedSectionItem?.name} Roster
                </Text>
                <Text style={styles.modalSub}>
                  {selectedSectionItem?.departmentName} · {sectionStudents.length} Students
                </Text>
              </View>
              <TouchableOpacity onPress={() => setRosterModalVisible(false)}>
                <Ionicons name="close" size={20} color="#1C1917" />
              </TouchableOpacity>
            </View>

            {rosterLoading ? (
              <ActivityIndicator size="large" color="#16533D" style={{ padding: 24 }} />
            ) : (
              <ScrollView style={{ maxHeight: 380 }}>
                {sectionStudents.map((st, i) => (
                  <View key={st.id || i} style={styles.rosterStudentRow}>
                    <Text style={styles.rosterIndex}>{i + 1}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rosterName}>{st.fullName || st.name}</Text>
                      <Text style={styles.rosterReg}>{st.regNo || st.rollNumber}</Text>
                    </View>
                    <Badge
                      label={`${st.attendancePercentage ?? 0}%`}
                      variant={(st.attendancePercentage ?? 0) >= 75 ? 'success' : 'error'}
                      size="sm"
                    />
                  </View>
                ))}
              </ScrollView>
            )}

            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setRosterModalVisible(false)}
            >
              <Text style={styles.modalCloseBtnText}>Close Roster</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Class Coordinator Assignment Modal ── */}
      <Modal visible={ccModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Assign Class Coordinator</Text>
                <Text style={styles.modalSub}>
                  {selectedSectionForCc?.name} ({selectedSectionForCc?.code}) · {selectedSectionForCc?.departmentName}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setCcModalVisible(false)}
                accessibilityLabel="Close CC modal"
                style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name="close" size={22} color="#1C1917" />
              </TouchableOpacity>
            </View>

            {statusMessage && (
              <View
                style={[
                  styles.statusAlertBanner,
                  statusMessage.type === 'success' ? styles.statusAlertSuccess : styles.statusAlertError,
                ]}
              >
                <Ionicons
                  name={statusMessage.type === 'success' ? 'checkmark-circle' : 'alert-circle'}
                  size={18}
                  color={statusMessage.type === 'success' ? '#1E5E4F' : '#A63A2B'}
                />
                <Text
                  style={[
                    styles.statusAlertText,
                    { color: statusMessage.type === 'success' ? '#1E5E4F' : '#A63A2B' },
                  ]}
                >
                  {statusMessage.text}
                </Text>
              </View>
            )}

            <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.ink, marginTop: 4 }}>
              Select Teaching Faculty Member:
            </Text>

            {facultyLoading ? (
              <ActivityIndicator size="large" color="#1E5E4F" style={{ padding: 24 }} />
            ) : facultyOptions.length === 0 ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: Colors.muted, fontSize: 13 }}>No faculty found for this department.</Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 300 }}>
                {facultyOptions.map((fac) => {
                  const isSelected = selectedFacultyId === fac.staffId || selectedFacultyId === fac.id;
                  return (
                    <TouchableOpacity
                      key={fac.id || fac.staffId}
                      style={[styles.facultyPickRow, isSelected && styles.facultyPickRowSelected]}
                      onPress={() => setSelectedFacultyId(fac.staffId || fac.id)}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                        {isSelected && <View style={styles.radioInnerDot} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.facultyPickName}>{fac.fullName}</Text>
                        <Text style={styles.facultyPickMeta}>
                          {fac.staffId} · {fac.designation || fac.role}
                        </Text>
                      </View>
                      {fac.isCC && (
                        <Badge label="Active CC" variant="info" size="sm" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <View style={styles.modalActionRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setCcModalVisible(false)}
                disabled={ccAssigning}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSubmitBtn, ccAssigning && { opacity: 0.6 }]}
                onPress={handleAssignCc}
                disabled={ccAssigning || !selectedFacultyId}
              >
                {ccAssigning ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSubmitBtnText}>Assign Coordinator</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 60,
    gap: 18,
    maxWidth: 1340,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerLeft: {
    gap: 4,
  },
  pageTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#1C1917',
    fontFamily: Typography.fontFamilySerif,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    color: '#78716C',
    fontWeight: '500',
  },
  primaryAmberBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EAA338',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  primaryAmberBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#132B23',
  },
  togglePillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  togglePill: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: Radius.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
  },
  togglePillActive: {
    backgroundColor: '#132B23',
    borderColor: '#132B23',
  },
  togglePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#78716C',
  },
  togglePillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionsContainer: {
    gap: 16,
  },
  filterCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1C1917',
    outlineStyle: 'none' as any,
  },
  chipRow: {
    flexDirection: 'row',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: '#16533D',
    borderColor: '#16533D',
  },
  filterChipText: {
    fontSize: 12,
    color: '#78716C',
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  table: {
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F8F5EE',
    borderRadius: Radius.sm,
    marginBottom: 4,
  },
  th: {
    fontSize: 11,
    fontWeight: '700',
    color: '#78716C',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F4EFE6',
  },
  rowMainText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1C1917',
  },
  rowSubText: {
    fontSize: 11,
    color: '#78716C',
    marginTop: 2,
  },
  rowBodyText: {
    fontSize: 12,
    color: '#44403C',
    fontWeight: '500',
  },
  rosterViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    backgroundColor: '#E2F2E9',
  },
  rosterViewBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16533D',
  },

  // ── Timetable Wizard Styles (28-Web-Timetable-import.png) ──
  wizardCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    padding: 24,
    gap: 20,
  },
  wizardUploadContainer: {
    gap: 16,
  },
  dropZoneBox: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D0C8B8',
    borderRadius: Radius.lg,
    padding: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF7F2',
    gap: 12,
  },
  dropZoneTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1C1917',
  },
  dropZoneSub: {
    fontSize: 12,
    color: '#78716C',
    textAlign: 'center',
    maxWidth: 480,
    lineHeight: 18,
  },
  emptyTableBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyTableTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1C1917',
    marginTop: 8,
  },
  emptyTableSub: {
    fontSize: 12,
    color: '#78716C',
    marginTop: 2,
    textAlign: 'center',
  },
  wizardStepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F4EFE6',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: '#132B23',
    borderColor: '#132B23',
  },
  stepCircleDone: {
    backgroundColor: '#16533D',
    borderColor: '#16533D',
  },
  stepNumText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#78716C',
  },
  stepLabelActive: {
    color: '#1C1917',
    fontWeight: '800',
  },
  stepLabelDone: {
    color: '#16533D',
    fontWeight: '700',
  },
  stepLine: {
    flex: 1,
    maxWidth: 60,
    height: 2,
    backgroundColor: '#E8E2D8',
    marginHorizontal: 10,
  },
  stepLineActive: {
    backgroundColor: '#16533D',
  },
  amberAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FCE9C8',
    borderWidth: 1,
    borderColor: '#EAA338',
    borderRadius: Radius.md,
    padding: 12,
  },
  amberAlertText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#8D5B00',
    lineHeight: 18,
  },
  mappingTable: {
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  mappingTableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: '#F8F5EE',
  },
  mappingTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: '#F4EFE6',
  },
  monoColText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Typography.fontFamilyMono,
    color: '#1C1917',
  },
  fieldDropdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    maxWidth: 190,
  },
  fieldNameText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#16533D',
  },
  sampleValText: {
    fontSize: 12,
    color: '#78716C',
    fontStyle: 'italic',
  },
  statusGreenBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D8ECE4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  statusGreenBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#16533D',
  },
  statusGrayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F4EFE6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  statusGrayBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#78716C',
  },
  wizardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F4EFE6',
  },
  wizardBackBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#E8E2D8',
  },
  wizardBackBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#78716C',
  },
  wizardProceedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EAA338',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  wizardProceedBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#132B23',
  },

  // Pagination Footer
  paginationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F4EFE6',
  },
  paginationText: {
    fontSize: 12,
    color: '#78716C',
  },
  pageBtnActive: {
    width: 26,
    height: 26,
    borderRadius: Radius.xs,
    backgroundColor: '#132B23',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnTextActive: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F4EFE6',
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1C1917',
    fontFamily: Typography.fontFamilySerif,
  },
  modalSub: {
    fontSize: 12,
    color: '#78716C',
    marginTop: 2,
  },
  rosterStudentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#FAF7F2',
  },
  rosterIndex: {
    width: 22,
    fontSize: 11,
    fontWeight: '700',
    color: '#78716C',
  },
  rosterName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1C1917',
  },
  rosterReg: {
    fontSize: 11,
    color: '#78716C',
  },
  modalCloseBtn: {
    backgroundColor: '#132B23',
    paddingVertical: 10,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statusAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  statusAlertSuccess: {
    backgroundColor: '#E8F5E9',
    borderColor: Colors.linkGreen,
  },
  statusAlertError: {
    backgroundColor: '#FFEBEE',
    borderColor: Colors.brick,
  },
  statusAlertText: {
    flex: 1,
    fontSize: Typography.xs,
    fontWeight: '600',
    lineHeight: 18,
  },
  facultyPickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    minHeight: 48,
  },
  facultyPickRowSelected: {
    backgroundColor: Colors.sand,
    borderRadius: Radius.xs,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: Colors.linkGreen,
  },
  radioInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.linkGreen,
  },
  facultyPickName: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: Colors.ink,
  },
  facultyPickMeta: {
    fontSize: Typography.xs,
    color: Colors.muted,
    marginTop: 1,
  },
  modalActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  modalCancelBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.sand,
  },
  modalCancelBtnText: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: Colors.muted,
  },
  modalSubmitBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.sm,
    backgroundColor: Colors.marigold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubmitBtnText: {
    fontSize: Typography.sm,
    fontWeight: '800',
    color: Colors.chalkboard,
  },
});
