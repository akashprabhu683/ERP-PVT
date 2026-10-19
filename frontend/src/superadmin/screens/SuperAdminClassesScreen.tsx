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
  useWindowDimensions,
} from 'react-native';
import { SuperAdminTheme } from '../theme';
import { ClassSectionOverview } from '../types/superadmin';
import { Student, Department } from '../../types/attendance';
import { User } from '../../types/auth';
import { superAdminService } from '../services/superAdminService';
import { AttendanceStorage } from '../../services/attendanceStorage';
import { DisabledTooltipButton } from '../components/DisabledTooltipButton';

type ViewMode = 'SECTIONS' | 'IMPORT_WIZARD';

interface WizardMappingRow {
  fileColumn: string;
  mappedField: string;
  example: string;
}

export const SuperAdminClassesScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const [viewMode, setViewMode] = useState<ViewMode>('SECTIONS');
  const [wizardStep, setWizardStep] = useState<number>(2);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sections, setSections] = useState<ClassSectionOverview[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  // Filters
  const [selectedDeptCode, setSelectedDeptCode] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<number | 'ALL'>('ALL');
  const [selectedSec, setSelectedSec] = useState<string | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Assign Coordinator Side Panel state
  const [selectedClassForCc, setSelectedClassForCc] = useState<ClassSectionOverview | null>(null);
  const [facultyCandidates, setFacultyCandidates] = useState<User[]>([]);
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>('');
  const [assignError, setAssignError] = useState<string | null>(null);

  // Roster modal state
  const [rosterModalVisible, setRosterModalVisible] = useState(false);
  const [rosterClass, setRosterClass] = useState<ClassSectionOverview | null>(null);
  const [rosterStudents, setRosterStudents] = useState<Student[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);

  // Wizard Mapping Data
  const [mappingRows, setMappingRows] = useState<WizardMappingRow[]>([
    { fileColumn: 'Day', mappedField: 'Day', example: 'Monday' },
    { fileColumn: 'Slot', mappedField: 'Period (P1-P8)', example: 'P3' },
    { fileColumn: 'Class', mappedField: 'Year • Dept • Section', example: 'II CSE A' },
    { fileColumn: 'Staff', mappedField: 'Faculty', example: 'Dr. Rajesh Sharma' },
    { fileColumn: 'Type', mappedField: 'Lab or theory', example: 'Theory' },
  ]);

  const loadClasses = async () => {
    try {
      setLoading(true);
      const [data, depts] = await Promise.all([
        superAdminService.getClassSectionsOverview(
          selectedDeptCode !== 'ALL' ? selectedDeptCode : undefined,
          selectedYear !== 'ALL' ? (selectedYear as number) : undefined
        ),
        AttendanceStorage.getDepartments(),
      ]);
      setSections(data);
      setDepartments(depts);

      // Pre-select second class for side panel showcase if unselected
      if (data.length > 1 && !selectedClassForCc) {
        const target = data.find((c) => !c.classCoordinator) || data[1];
        setSelectedClassForCc(target);
      }
    } catch (e) {
      console.error('Failed to load classes in super admin', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, [selectedDeptCode, selectedYear]);

  // Load faculty candidates when selectedClassForCc changes
  useEffect(() => {
    const fetchFaculty = async () => {
      if (!selectedClassForCc) return;
      try {
        const staff = await superAdminService.getAllStaff({
          departmentId: selectedClassForCc.departmentId,
        });
        setFacultyCandidates(staff);
        if (staff.length > 0 && !selectedFacultyId) {
          setSelectedFacultyId(staff[0].staffId || staff[0].id);
        }
      } catch (e) {
        console.error('Failed to fetch faculty for coordinator assignment', e);
      }
    };
    fetchFaculty();
  }, [selectedClassForCc]);

  const onRefresh = () => {
    setRefreshing(true);
    loadClasses();
  };

  const handleOpenRoster = async (cls: ClassSectionOverview) => {
    try {
      setRosterClass(cls);
      setRosterModalVisible(true);
      setRosterLoading(true);
      const studs = await superAdminService.getClassRoster(cls.id);
      setRosterStudents(studs);
    } catch (e) {
      console.error('Failed to load roster', e);
    } finally {
      setRosterLoading(false);
    }
  };

  const handleAssignCoordinator = async () => {
    if (!selectedClassForCc || !selectedFacultyId) return;
    try {
      setAssignError(null);
      await superAdminService.assignClassCoordinator(selectedClassForCc.id, selectedFacultyId);
      // Reload classes
      loadClasses();
    } catch (e: any) {
      setAssignError(e.message || 'Coordinator assignment failed. Role HOD required by backend.');
    }
  };

  // Filtered classes list
  const filteredSections = sections.filter((s) => {
    if (selectedSec !== 'ALL' && s.section?.toUpperCase() !== selectedSec.toUpperCase()) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = s.name?.toLowerCase().includes(q) || s.code?.toLowerCase().includes(q);
      const ccName = typeof s.classCoordinator === 'string'
        ? s.classCoordinator
        : (s.classCoordinator as any)?.fullName || (s.classCoordinator as any)?.name || '';
      const matchCc = ccName.toLowerCase().includes(q);
      return matchName || matchCc;
    }
    return true;
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // VIEW MODE: IMPORT WIZARD (Matches 06-Timetable-import.png)
  // ─────────────────────────────────────────────────────────────────────────────
  if (viewMode === 'IMPORT_WIZARD') {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.scrollContent}>
        {/* Wizard Steps Bar */}
        <View style={styles.wizardStepsBar}>
          <View style={[styles.stepItem, styles.stepItemComplete]}>
            <Text style={styles.stepItemTextComplete}>1. Upload file</Text>
          </View>
          <View style={[styles.stepItem, styles.stepItemActive]}>
            <Text style={styles.stepItemTextActive}>2. Match columns</Text>
          </View>
          <View style={[styles.stepItem, styles.stepItemIdle]}>
            <Text style={styles.stepItemTextIdle}>3. Review</Text>
          </View>
          <View style={[styles.stepItem, styles.stepItemIdle]}>
            <Text style={styles.stepItemTextIdle}>4. Done</Text>
          </View>
        </View>

        {/* Warm notice disclaimer banner */}
        <View style={styles.wizardNoticeBanner}>
          <Text style={styles.wizardNoticeText}>
            The college's standard template isn't confirmed yet, so match columns by hand. We'll remember it next time.
          </Text>
        </View>

        {/* Column Mapping Card */}
        <View style={styles.wizardCard}>
          <Text style={styles.wizardCardTitle}>timetable-cse.xlsx · 312 rows</Text>

          {/* Mapping Table Header */}
          <View style={styles.mappingHeaderRow}>
            <Text style={[styles.mappingHeadCol, { width: 220 }]}>Column in your file</Text>
            <Text style={[styles.mappingHeadCol, { flex: 1 }]}>Goes to</Text>
            <Text style={[styles.mappingHeadCol, { width: 200 }]}>Example</Text>
          </View>

          {/* Mapping Rows */}
          {mappingRows.map((row, idx) => (
            <View key={idx} style={styles.mappingRow}>
              <Text style={[styles.mappingFileCol, { width: 220 }]}>{row.fileColumn}</Text>
              <View style={{ flex: 1, paddingRight: 24 }}>
                <View style={styles.mappingSelectBox}>
                  <Text style={styles.mappingSelectText}>{row.mappedField}</Text>
                </View>
              </View>
              <Text style={[styles.mappingExampleCol, { width: 200 }]}>{row.example}</Text>
            </View>
          ))}
        </View>

        {/* Wizard Navigation Action Buttons */}
        <View style={styles.wizardActionsRow}>
          <TouchableOpacity
            style={styles.wizardBackBtn}
            onPress={() => setViewMode('SECTIONS')}
            activeOpacity={0.8}
          >
            <Text style={styles.wizardBackBtnText}>Back</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.wizardContinueBtn}
            onPress={() => {
              Alert.alert('Import Verified', 'Timetable columns matched. Ready to proceed to review stage.');
              setViewMode('SECTIONS');
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.wizardContinueBtnText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // VIEW MODE: SECTIONS (Matches 05-Timetable-and-classes.png)
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Top Filter and Actions Row */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.filterBtn}
          onPress={() => {
            const list = ['ALL', 'CSE', 'IT', 'ECE', 'EEE', 'MECH'];
            const curIdx = list.indexOf(selectedDeptCode);
            setSelectedDeptCode(list[(curIdx + 1) % list.length]);
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.filterBtnText}>
            {selectedDeptCode === 'ALL' ? 'Department' : selectedDeptCode}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.filterBtn}
          onPress={() => {
            const list: (number | 'ALL')[] = ['ALL', 1, 2, 3, 4];
            const curIdx = list.indexOf(selectedYear);
            setSelectedYear(list[(curIdx + 1) % list.length]);
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.filterBtnText}>
            {selectedYear === 'ALL' ? 'Year' : `Year: ${selectedYear}`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.filterBtn}
          onPress={() => {
            const list: (string | 'ALL')[] = ['ALL', 'A', 'B', 'C'];
            const curIdx = list.indexOf(selectedSec);
            setSelectedSec(list[(curIdx + 1) % list.length]);
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.filterBtnText}>
            {selectedSec === 'ALL' ? 'Section' : `Sec: ${selectedSec}`}
          </Text>
        </TouchableOpacity>

        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search class"
            placeholderTextColor={SuperAdminTheme.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <TouchableOpacity
          style={styles.importBtn}
          onPress={() => setViewMode('IMPORT_WIZARD')}
          activeOpacity={0.8}
        >
          <Text style={styles.importBtnText}>Import timetable</Text>
        </TouchableOpacity>
      </View>

      {/* Main Row: Table + Assign Class Coordinator Panel */}
      <View style={styles.contentRow}>
        {/* Classes Table */}
        <View style={[styles.tableCard, selectedClassForCc ? styles.tableCardWithPanel : styles.tableCardFull]}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableHeadCol, { width: 90 }]}>Class</Text>
            <Text style={[styles.tableHeadCol, { width: 60 }]}>Dept</Text>
            <Text style={[styles.tableHeadCol, { width: 50 }]}>Year</Text>
            <Text style={[styles.tableHeadCol, { width: 50 }]}>Sec</Text>
            <Text style={[styles.tableHeadCol, { width: 75 }]}>Students</Text>
            <Text style={[styles.tableHeadCol, { flex: 1 }]}>Coordinator</Text>
            <Text style={[styles.tableHeadCol, { width: 70 }]}>Roster</Text>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color={SuperAdminTheme.sidebarGreen} />
            </View>
          ) : filteredSections.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Nothing here yet</Text>
            </View>
          ) : (
            filteredSections.map((sec) => {
              const isSelected = selectedClassForCc?.id === sec.id;
              const hasCc = !!sec.classCoordinator;

              return (
                <TouchableOpacity
                  key={sec.id}
                  style={[styles.tableRow, isSelected && styles.tableRowSelected]}
                  onPress={() => setSelectedClassForCc(sec)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.tableColName, { width: 90 }]}>{sec.code || sec.name}</Text>
                  <Text style={[styles.tableCol, { width: 60 }]}>
                    {sec.departmentCode || sec.departmentId?.replace('dept-', '').toUpperCase() || 'CSE'}
                  </Text>
                  <Text style={[styles.tableCol, { width: 50 }]}>{sec.year}</Text>
                  <Text style={[styles.tableCol, { width: 50 }]}>{sec.section}</Text>
                  <Text style={[styles.tableCol, { width: 75 }]}>{sec.studentsCount ?? sec.studentCount ?? 0}</Text>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    {hasCc ? (
                      <Text style={styles.tableColCcName} numberOfLines={1}>
                        {typeof sec.classCoordinator === 'string'
                          ? sec.classCoordinator
                          : (sec.classCoordinator as any)?.fullName || (sec.classCoordinator as any)?.name || 'Assigned'}
                      </Text>
                    ) : (
                      <View style={styles.notAssignedBadge}>
                        <Text style={styles.notAssignedText}>Not assigned</Text>
                      </View>
                    )}
                  </View>
                  <TouchableOpacity
                    style={{ width: 70 }}
                    onPress={() => handleOpenRoster(sec)}
                  >
                    <Text style={styles.rosterLinkText}>Roster</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Assign Coordinator Side Panel */}
        {selectedClassForCc && (
          <View style={styles.sidePanel}>
            <Text style={styles.panelTitle}>Assign class coordinator</Text>
            <Text style={styles.panelSubtitle}>Pick a faculty member from the department</Text>

            <Text style={styles.panelClassHeading}>
              {selectedClassForCc.code || selectedClassForCc.name}
            </Text>

            {/* Candidates Radio List */}
            <View style={styles.candidatesList}>
              {facultyCandidates.slice(0, 3).map((f) => {
                const fId = f.staffId || f.id;
                const isRadioSelected = selectedFacultyId === fId;

                return (
                  <TouchableOpacity
                    key={f.id}
                    style={styles.candidateRow}
                    onPress={() => setSelectedFacultyId(fId)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.radioContainer}>
                      <View
                        style={[
                          styles.radioOuter,
                          isRadioSelected && styles.radioOuterSelected,
                        ]}
                      >
                        {isRadioSelected && <View style={styles.radioInner} />}
                      </View>
                    </View>
                    <Text style={styles.candidateName}>{f.fullName}</Text>
                    <Text style={styles.candidateDept}>
                      {f.departmentName || f.departmentId?.replace('dept-', '').toUpperCase() || selectedClassForCc.departmentCode || 'CSE'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {assignError ? (
              <Text style={styles.panelErrorText}>{assignError}</Text>
            ) : null}

            {/* Panel Buttons */}
            <View style={styles.panelButtonsRow}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <DisabledTooltipButton
                  label="Assign"
                  variant="primary"
                  tooltipText="Not available for this account yet"
                  disabled={true}
                  onPress={handleAssignCoordinator}
                  style={{ width: '100%' }}
                />
              </View>

              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setSelectedClassForCc(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Roster View Modal */}
      {rosterModalVisible && (
        <Modal
          visible={true}
          transparent
          animationType="fade"
          onRequestClose={() => setRosterModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>
                    {rosterClass?.name || 'Class Roster'}
                  </Text>
                  <Text style={styles.modalSubtitle}>
                    {rosterStudents.length} Students enrolled
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setRosterModalVisible(false)}
                >
                  <Text style={styles.modalCloseBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              {rosterLoading ? (
                <View style={{ paddingVertical: 36, alignItems: 'center' }}>
                  <ActivityIndicator color={SuperAdminTheme.sidebarGreen} />
                </View>
              ) : (
                <ScrollView style={{ maxHeight: 360 }}>
                  {rosterStudents.map((st) => (
                    <View key={st.id} style={styles.rosterRow}>
                      <Text style={styles.rosterRoll}>{st.rollNumber || st.regNo}</Text>
                      <Text style={styles.rosterName}>{st.fullName}</Text>
                    </View>
                  ))}
                </ScrollView>
              )}

              <TouchableOpacity
                style={styles.modalDoneBtn}
                onPress={() => setRosterModalVisible(false)}
              >
                <Text style={styles.modalDoneBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  filterBtn: {
    height: 44,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  searchContainer: {
    flex: 1,
    minWidth: 240,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 8,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  searchInput: {
    fontSize: 14,
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  importBtn: {
    height: 44,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  importBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  contentRow: {
    flexDirection: 'row',
    gap: 20,
    alignItems: 'flex-start',
  },
  tableCard: {
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 16,
  },
  tableCardFull: {
    flex: 1,
  },
  tableCardWithPanel: {
    flex: 2.2,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: '#EFEBE3',
  },
  tableHeadCol: {
    fontSize: 12,
    fontWeight: '600',
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F2EA',
  },
  tableRowSelected: {
    backgroundColor: '#F9F6F0',
  },
  tableCol: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tableColName: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tableColCcName: {
    fontSize: 13,
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  notAssignedBadge: {
    backgroundColor: '#F9DFDC',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  notAssignedText: {
    color: '#9E2A2B',
    fontSize: 11,
    fontWeight: '700',
  },
  rosterLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.successGreen,
    fontFamily: SuperAdminTheme.fontBody,
  },
  sidePanel: {
    flex: 1,
    minWidth: 280,
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 24,
  },
  panelTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
  },
  panelSubtitle: {
    fontSize: 12,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 4,
    marginBottom: 16,
  },
  panelClassHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEBE3',
    paddingBottom: 8,
  },
  candidatesList: {
    gap: 8,
    marginBottom: 20,
  },
  candidateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F2EA',
  },
  radioContainer: {
    marginRight: 10,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: SuperAdminTheme.sidebarGreen,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: SuperAdminTheme.sidebarGreen,
  },
  candidateName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  candidateDept: {
    fontSize: 12,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  panelErrorText: {
    fontSize: 12,
    color: SuperAdminTheme.brick,
    marginBottom: 12,
  },
  panelButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  wizardStepsBar: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  stepItem: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  stepItemComplete: {
    backgroundColor: SuperAdminTheme.sidebarGreen,
  },
  stepItemTextComplete: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  stepItemActive: {
    backgroundColor: SuperAdminTheme.marigold,
  },
  stepItemTextActive: {
    color: SuperAdminTheme.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  stepItemIdle: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
  },
  stepItemTextIdle: {
    color: SuperAdminTheme.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  wizardNoticeBanner: {
    backgroundColor: '#FDE8C7',
    padding: 14,
    borderRadius: 8,
    marginBottom: 20,
  },
  wizardNoticeText: {
    color: '#7D4E00',
    fontSize: 13,
    fontFamily: SuperAdminTheme.fontBody,
  },
  wizardCard: {
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 24,
    marginBottom: 24,
  },
  wizardCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    marginBottom: 16,
  },
  mappingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: '#EFEBE3',
  },
  mappingHeadCol: {
    fontSize: 12,
    fontWeight: '600',
    color: SuperAdminTheme.muted,
  },
  mappingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F2EA',
  },
  mappingFileCol: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
  },
  mappingSelectBox: {
    height: 40,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  mappingSelectText: {
    fontSize: 13,
    color: SuperAdminTheme.ink,
    fontWeight: '500',
  },
  mappingExampleCol: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
  },
  wizardActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  wizardBackBtn: {
    height: 44,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  wizardBackBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
  },
  wizardContinueBtn: {
    height: 44,
    paddingHorizontal: 28,
    borderRadius: 8,
    backgroundColor: SuperAdminTheme.marigold,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wizardContinueBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(31, 42, 39, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: 480,
    maxWidth: '100%',
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEBE3',
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
  },
  modalSubtitle: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 4,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtnText: {
    fontSize: 18,
    color: SuperAdminTheme.muted,
  },
  rosterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F2EA',
  },
  rosterRoll: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  rosterName: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  modalDoneBtn: {
    marginTop: 20,
    height: 44,
    borderRadius: 8,
    backgroundColor: SuperAdminTheme.sidebarGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDoneBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    fontFamily: SuperAdminTheme.fontBody,
  },
  loadingContainer: {
    paddingVertical: 36,
    alignItems: 'center',
  },
  emptyContainer: {
    paddingVertical: 36,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
});
