import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius, RowHeight } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { mockTeachingService } from '../services/mock/mockTeachingService';
import {
  TeachingAssignment,
  AttendanceSession,
  Student,
  AttendanceStatus,
  AttendanceRecord,
} from '../types/attendance';
import { getMobileBottomInset } from '../utils/safeArea';

interface AttendanceScreenProps {
  onSessionSubmitted?: () => void;
  selectedAssignment?: TeachingAssignment | null;
  sessionToCorrect?: AttendanceSession | null;
  onNavigateBack?: () => void;
}

export const AttendanceScreen: React.FC<AttendanceScreenProps> = ({
  onSessionSubmitted,
  selectedAssignment,
  sessionToCorrect,
  onNavigateBack,
}) => {
  const { currentUser } = useAuth();
  const { showSuccess, showWarning } = useToast();
  const staffId = currentUser?.staffId || 'FAC001';
  const insets = useSafeAreaInsets();
  const bottomInset = getMobileBottomInset(insets.bottom);

  // Resolved assignment
  const defaultAsg: TeachingAssignment = {
    id: 'asg-rajesh-p3',
    facultyId: staffId,
    facultyName: currentUser?.fullName || 'Dr. Rajesh Sharma',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 2,
    section: 'A',
    className: 'CSE · Year 2 · Section A',
    subjectCode: 'CS8391',
    subjectName: 'Data Structures',
    periodId: 'P3',
    dayOfWeek: 'Monday',
    room: 'Hall 201',
  };

  const assignment = selectedAssignment || defaultAsg;

  // Data states
  const [students, setStudents] = useState<Student[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus | undefined>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadStudentsAndInitialStatus();
  }, [assignment]);

  const loadStudentsAndInitialStatus = async () => {
    try {
      setIsLoading(true);
      const studentList = await mockTeachingService.getStudentsForAssignment(assignment);
      setStudents(studentList);

      // Initialize statusMap
      const newStatusMap: Record<string, AttendanceStatus | undefined> = {};

      if (sessionToCorrect && sessionToCorrect.records && sessionToCorrect.records.length > 0) {
        sessionToCorrect.records.forEach((r) => {
          newStatusMap[r.studentId] = r.status;
        });
      } else {
        // Pre-populate with realistic mock defaults matching Image 2:
        // 38 Present, 3 Absent, 2 On duty, 2 Unmarked
        studentList.forEach((s, idx) => {
          if (idx === 0) {
            newStatusMap[s.id] = 'P'; // 22CS001 Arun Kumar
          } else if (idx === 1) {
            newStatusMap[s.id] = 'A'; // 22CS002 Divya S
          } else if (idx === 2) {
            newStatusMap[s.id] = 'OD'; // 22CS003 Karthik R
          } else if (idx === 3) {
            newStatusMap[s.id] = 'P'; // 22CS004 Meena L
          } else if (idx === 4) {
            newStatusMap[s.id] = undefined; // 22CS005 Naveen P (UNMARKED)
          } else if (idx === 5) {
            newStatusMap[s.id] = undefined; // 22CS006 Pooja S (UNMARKED)
          } else if (idx === 6 || idx === 7) {
            newStatusMap[s.id] = 'A'; // 2 more absentees (Total 3 Absent)
          } else if (idx === 8) {
            newStatusMap[s.id] = 'OD'; // 1 more OD (Total 2 On Duty)
          } else {
            newStatusMap[s.id] = 'P'; // remaining Present (Total 38 Present)
          }
        });
      }

      setStatusMap(newStatusMap);
    } catch (e) {
      console.warn('Failed to load roster:', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Toggle or set status for a student
  const handleToggleStatus = (studentId: string, status: AttendanceStatus) => {
    setStatusMap((prev) => ({
      ...prev,
      [studentId]: prev[studentId] === status ? undefined : status,
    }));
  };

  // Live Statistics
  const counts = useMemo(() => {
    let p = 0;
    let a = 0;
    let od = 0;
    let unmarked = 0;

    students.forEach((s) => {
      const st = statusMap[s.id];
      if (st === 'P') p++;
      else if (st === 'A') a++;
      else if (st === 'OD') od++;
      else unmarked++;
    });

    return {
      present: p,
      absent: a,
      onDuty: od,
      unmarked,
      total: students.length,
    };
  }, [students, statusMap]);

  // Search Filter
  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase().trim();
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.regNo.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  // Submission
  const handleSubmit = async () => {
    if (counts.unmarked > 0) {
      showWarning(`${counts.unmarked} students still have no status. Please mark all students before submitting.`);
      return;
    }

    try {
      setIsSubmitting(true);
      const records: AttendanceRecord[] = students.map((s) => ({
        id: `rec-${s.id}`,
        sessionId: sessionToCorrect?.id || `sess-${Date.now()}`,
        studentId: s.id,
        status: statusMap[s.id] || 'P',
        markedAt: new Date().toISOString(),
      }));

      await mockTeachingService.submitAttendance(
        assignment,
        staffId,
        currentUser?.fullName || 'Dr. Rajesh Sharma',
        assignment.periodId,
        records,
        counts.present,
        counts.absent,
        counts.onDuty,
        sessionToCorrect?.id
      );

      showSuccess('Attendance Submitted', `${assignment.className} roll call has been submitted for HOD review.`);

      if (onSessionSubmitted) {
        onSessionSubmitted();
      } else if (onNavigateBack) {
        onNavigateBack();
      }
    } catch (e: any) {
      showWarning('Submission Failed', e.message || 'Could not submit attendance session.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* 1. Top Header Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onNavigateBack || onSessionSubmitted}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {assignment.className || 'CSE · Year 2 · Section A'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {assignment.periodId || 'P3'} · 10:10–11:00 · {students.length} students
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. Stat Cards Row (4 Cards) */}
        <View style={styles.statsRow}>
          {/* Present */}
          <View style={styles.statCardPresent}>
            <Text style={styles.statNumberPresent}>{counts.present}</Text>
            <Text style={styles.statLabelPresent}>Present</Text>
          </View>

          {/* Absent */}
          <View style={styles.statCardAbsent}>
            <Text style={styles.statNumberAbsent}>{counts.absent}</Text>
            <Text style={styles.statLabelAbsent}>Absent</Text>
          </View>

          {/* On duty */}
          <View style={styles.statCardOD}>
            <Text style={styles.statNumberOD}>{counts.onDuty}</Text>
            <Text style={styles.statLabelOD}>On duty</Text>
          </View>

          {/* Unmarked */}
          <View style={styles.statCardUnmarked}>
            <Text style={styles.statNumberUnmarked}>{counts.unmarked}</Text>
            <Text style={styles.statLabelUnmarked}>Unmarked</Text>
          </View>
        </View>

        {/* 3. Search Bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search roll no. or name"
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
        </View>

        {/* 4. Warning Alert Banner (Visible if unmarked > 0) */}
        {counts.unmarked > 0 && (
          <View style={styles.warningBanner}>
            <Text style={styles.warningBannerText}>
              {counts.unmarked} {counts.unmarked === 1 ? 'student has' : 'students have'} no status. Mark everyone to submit.
            </Text>
          </View>
        )}

        {/* 5. Student List */}
        {isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#1D4ED8" />
            <Text style={styles.loadingText}>Loading student roster...</Text>
          </View>
        ) : (
          <View style={styles.studentList}>
            {filteredStudents.map((student) => {
              const currentStatus = statusMap[student.id];
              const isUnmarked = currentStatus === undefined;

              return (
                <View
                  key={student.id}
                  style={[
                    styles.studentCard,
                    isUnmarked && styles.studentCardUnmarked,
                  ]}
                >
                  {/* Left: Reg No and Name */}
                  <View style={styles.studentInfo}>
                    <Text style={styles.studentRegNo}>{student.regNo}</Text>
                    <Text style={styles.studentName} numberOfLines={1}>
                      {student.fullName}
                    </Text>
                  </View>

                  {/* Right: Toggle Button Group [ P ] [ A ] [ OD ] */}
                  <View style={styles.toggleGroup}>
                    {/* [ P ] Button */}
                    <TouchableOpacity
                      style={[
                        styles.toggleBtn,
                        currentStatus === 'P' && styles.toggleBtnPresentActive,
                      ]}
                      onPress={() => handleToggleStatus(student.id, 'P')}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.toggleBtnText,
                          currentStatus === 'P' && styles.toggleBtnTextActive,
                        ]}
                      >
                        P
                      </Text>
                    </TouchableOpacity>

                    {/* [ A ] Button */}
                    <TouchableOpacity
                      style={[
                        styles.toggleBtn,
                        currentStatus === 'A' && styles.toggleBtnAbsentActive,
                      ]}
                      onPress={() => handleToggleStatus(student.id, 'A')}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.toggleBtnText,
                          currentStatus === 'A' && styles.toggleBtnTextActive,
                        ]}
                      >
                        A
                      </Text>
                    </TouchableOpacity>

                    {/* [ OD ] Button */}
                    <TouchableOpacity
                      style={[
                        styles.toggleBtn,
                        currentStatus === 'OD' && styles.toggleBtnODActive,
                      ]}
                      onPress={() => handleToggleStatus(student.id, 'OD')}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.toggleBtnText,
                          currentStatus === 'OD' && styles.toggleBtnTextActive,
                        ]}
                      >
                        OD
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* 6. Sticky Bottom Action Button */}
      <View style={[styles.bottomBar, { paddingBottom: 10 + bottomInset }]}>
        {counts.unmarked > 0 ? (
          <TouchableOpacity
            style={styles.disabledSubmitBtn}
            disabled={true}
            activeOpacity={1}
          >
            <Text style={styles.disabledSubmitBtnText}>
              Mark {counts.unmarked} more to submit
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.activeSubmitBtn}
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.88}
          >
            <Text style={styles.activeSubmitBtnText}>
              {isSubmitting ? 'Submitting...' : 'Submit Attendance'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxxl,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: Typography.sm,
    color: Colors.textMuted,
    fontWeight: Typography.medium,
  },

  // Period Selector Bar
  periodSelectorBar: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: 5,
  },
  periodScrollContent: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
  },
  periodChip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.sm,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    minWidth: 52,
  },
  periodChipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryBorder,
  },
  periodChipLabel: {
    fontSize: Typography.xs,
    fontWeight: Typography.bold,
    color: Colors.textSecondary,
  },
  periodChipLabelActive: {
    color: Colors.primary,
  },
  periodChipTime: {
    fontSize: 9,
    fontWeight: Typography.medium,
    color: Colors.textMuted,
    marginTop: 1,
  },
  periodChipTimeActive: {
    color: Colors.primary,
  },

  // Top Info Panel
  topInfoPanel: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },

  /* Stats Row */
  statsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  statCardPresent: {
    flex: 1,
    backgroundColor: '#DCFCE7', // light green
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  classTitle: {
    fontSize: Typography.lg,
    fontWeight: Typography.bold,
    color: Colors.text,
    letterSpacing: -0.4,
  },
  subjectTitle: {
    fontSize: Typography.xs,
    fontWeight: Typography.semibold,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  statLabelPresent: {
    fontSize: 10,
    fontWeight: '600',
    color: '#166534',
    marginTop: 1,
    fontWeight: Typography.medium,
  },
  rejectionBanner: {
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  rejectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: 2,
  },
  rejectionHeaderText: {
    fontSize: Typography.xs,
    fontWeight: Typography.semibold,
    color: Colors.absent,
  },
  rejectionBodyText: {
    fontSize: Typography.xs,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.presentSoft,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  feedbackText: {
    fontSize: Typography.xs,
    fontWeight: Typography.medium,
    color: Colors.present,
    flex: 1,
  },

  // Counters Strip
  counterStrip: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: Radius.sm,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.xs,
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statPill: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xs,
  },
  unmarkedHighlight: {
    backgroundColor: Colors.pendingSoft,
    borderRadius: Radius.xs,
    paddingHorizontal: Spacing.xs,
  },
  statNum: {
    fontSize: Typography.md,
    fontWeight: Typography.bold,
    letterSpacing: -0.3,
  },
  statTag: {
    fontSize: 9,
    fontWeight: Typography.medium,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: 14,
    backgroundColor: Colors.border,
  },

  // Actions Bar
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    height: 34,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: Typography.xs,
    color: Colors.text,
    marginLeft: Spacing.xs,
    paddingVertical: 0,
  },
  batchBtn: {
    paddingHorizontal: Spacing.sm,
    height: 34,
    borderRadius: Radius.sm,
    backgroundColor: Colors.presentSoft,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  batchBtnAbsent: {
    backgroundColor: Colors.absentSoft,
    borderColor: Colors.absentBorder,
  },
  batchBtnText: {
    fontSize: Typography.xs,
    fontWeight: Typography.semibold,
    color: Colors.present,
  },

  // Empty Session Box
  emptySessionBox: {
    backgroundColor: Colors.surface,
    padding: Spacing.xxl,
    margin: Spacing.lg,
    borderRadius: Radius.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptySessionTitle: {
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
    color: Colors.text,
    marginTop: Spacing.sm,
    letterSpacing: -0.2,
  },
  emptySessionSub: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },

  // Roster Content — Quiet Ledger flat ledger rows
  rosterScroll: {
    flex: 1,
  },
  rosterContent: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
    maxWidth: 800,
    alignSelf: 'center',
    width: '100%',
    gap: 1,
  },
  emptyRoster: {
    padding: Spacing.xxxl,
    alignItems: 'center',
  },
  emptyRosterText: {
    fontSize: Typography.sm,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  // Flat ledger row — no card radius/shadow; hairline separator between rows
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingVertical: 9,
    paddingHorizontal: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    // Left stripe applied via borderLeftWidth in active variants
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    gap: Spacing.sm,
    minHeight: RowHeight.compact,
  },
  rowPresent: {
    borderLeftColor: Colors.present,
  },
  rowAbsent: {
    borderLeftColor: Colors.absent,
  },
  rowOD: {
    borderLeftColor: Colors.od,
  },
  rollBadge: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rollText: {
    fontSize: 10,
    fontWeight: Typography.medium,
    color: Colors.textMuted,
    letterSpacing: 0.2,
  },
  studentInfo: {
    flex: 1,
    paddingRight: 8,
  },
  studentRegNo: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 1,
    letterSpacing: 0.2,
  },
  studentName: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: Colors.text,
  },
  regNoText: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: Typography.medium,
    marginTop: 1,
  },

  /* Toggle Buttons */
  toggleGroup: {
    flexDirection: 'row',
    gap: 3,
  },
  toggleBtn: {
    width: 32,
    height: 30,
    borderRadius: Radius.xs,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: {
    fontSize: 10,
    fontWeight: Typography.semibold,
    color: Colors.textMuted,
  },
  btnActiveP: {
    backgroundColor: Colors.present,
    borderColor: Colors.presentDark,
  },
  textActiveP: {
    color: Colors.textInverse,
  },
  btnActiveA: {
    backgroundColor: Colors.absent,
    borderColor: Colors.absentDark,
  },
  textActiveA: {
    color: Colors.textInverse,
  },
  btnActiveOD: {
    backgroundColor: Colors.od,
    borderColor: Colors.odDark,
  },
  textActiveOD: {
    color: Colors.textInverse,
  },

  // Bottom Submission Bar
  bottomBar: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  readOnlyNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
  },
  readOnlyNoteText: {
    fontSize: Typography.xs,
    fontWeight: Typography.medium,
    color: Colors.textMuted,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 11,
    borderRadius: Radius.md,
  },
  submitBtnDisabled: {
    backgroundColor: Colors.textDisabled,
    opacity: 0.7,
  },
  submitBtnCorrection: {
    backgroundColor: Colors.absentDark,
  },
  submitBtnText: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: Colors.textInverse,
    letterSpacing: 0.1,
  },

  // Confirmation Modal
  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 20, 23, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  confirmHeader: {
    alignItems: 'center',
    marginBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.md,
  },
  confirmTitle: {
    fontSize: Typography.md,
    fontWeight: Typography.semibold,
    color: Colors.text,
    marginTop: Spacing.sm,
    letterSpacing: -0.2,
  },
  confirmSubtitle: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
  summaryTable: {
    backgroundColor: Colors.background,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
    gap: Spacing.xs,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tableLabel: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    fontWeight: Typography.medium,
  },
  tableVal: {
    fontSize: Typography.xs,
    fontWeight: Typography.semibold,
    color: Colors.text,
    flex: 1,
    textAlign: 'right',
  },
  tallyBox: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
  },
  tallyPill: {
    alignItems: 'center',
  },
  tallyNum: {
    fontSize: Typography.xl,
    fontWeight: Typography.bold,
    letterSpacing: -0.5,
  },
  tallyTag: {
    fontSize: 9,
    color: Colors.textMuted,
    fontWeight: Typography.medium,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  disabledSubmitBtn: {
    backgroundColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  cancelBtnText: {
    fontSize: Typography.sm,
    fontWeight: Typography.medium,
    color: Colors.textSecondary,
  },
  activeSubmitBtn: {
    backgroundColor: '#15803D',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  confirmSubmitBtnText: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: Colors.textInverse,
  },
});
