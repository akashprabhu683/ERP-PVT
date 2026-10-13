import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius, RowHeight } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { mockTeachingService } from '../services/mock/mockTeachingService';
import { attendanceApi } from '../services/api/attendanceApi';
import { isBackendEnabled } from '../services/api/client';
import {
  PeriodScheduleService,
} from '../utils/periodSchedule';
import {
  TeachingAssignment,
  AttendanceSession,
  Student,
  AttendanceStatus,
  AttendanceRecord,
  PeriodId,
} from '../types/attendance';
import {
  calculateAttendanceRate,
  validateRosterCompletion,
  getAcademicStatusConfig,
} from '../utils/attendanceCalculations';
import { Badge } from '../components/common/Badge';
import { GoogleSheetSyncModal } from '../components/common/GoogleSheetSyncModal';

interface AttendanceScreenProps {
  onSessionSubmitted?: () => void;
  selectedAssignment?: TeachingAssignment | null;
  sessionToCorrect?: AttendanceSession | null;
}

const PERIOD_LIST: { id: PeriodId; label: string; time: string }[] = [
  { id: 'P1', label: 'P1', time: '08:30' },
  { id: 'P2', label: 'P2', time: '09:20' },
  { id: 'P3', label: 'P3', time: '10:25' },
  { id: 'P4', label: 'P4', time: '11:15' },
  { id: 'P5', label: 'P5', time: '12:50' },
  { id: 'P6', label: 'P6', time: '13:40' },
  { id: 'P7', label: 'P7', time: '14:40' },
];

export const AttendanceScreen: React.FC<AttendanceScreenProps> = ({
  onSessionSubmitted,
  selectedAssignment,
  sessionToCorrect,
}) => {
  const { currentUser } = useAuth();
  const staffId = currentUser?.staffId || 'FAC001';

  const isCC = currentUser?.isCC === true;
  const classLabel = currentUser?.ccClassId || 'III CSE A';

  // Resolved assignment & period
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodId>('P1');
  const [assignment, setAssignment] = useState<TeachingAssignment | null>(selectedAssignment || null);
  const [activeSession, setActiveSession] = useState<AttendanceSession | null>(sessionToCorrect || null);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Status mapping: studentId -> 'P' | 'A' | 'OD' | undefined
  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionFeedback, setSubmissionFeedback] = useState<string | null>(null);
  const [sheetModalVisible, setSheetModalVisible] = useState(false);

  useEffect(() => {
    const periodSlot = PeriodScheduleService.resolveCurrentSlot().slot;
    if (periodSlot?.id && periodSlot.id.startsWith('P')) {
      setSelectedPeriod(periodSlot.id as PeriodId);
    }
  }, []);

  useEffect(() => {
    loadRosterAndAssignment(selectedPeriod);
  }, [selectedAssignment, sessionToCorrect, staffId, selectedPeriod]);

  const loadRosterAndAssignment = async (targetPeriodId?: PeriodId) => {
    setIsLoading(true);
    try {
      let targetAsg = selectedAssignment || null;
      let targetSess = sessionToCorrect || null;
      const periodToUse = targetPeriodId || selectedPeriod || 'P1';

      if (!targetAsg) {
        const asg = await mockTeachingService.getCurrentAssignmentForPeriod(staffId, periodToUse);
        targetAsg = asg;

        // If faculty is CC and no direct individual assignment is registered for this period,
        // create CC class assignment for their assigned section (III CSE A)
        if (!targetAsg && isCC) {
          targetAsg = {
            id: `asg-cc-${periodToUse.toLowerCase()}`,
            facultyId: staffId,
            facultyName: currentUser?.fullName || 'Prof. Punitha',
            homeDepartmentId: 'dept-cse',
            homeDepartmentName: 'Computer Science & Engineering',
            teachingDepartmentId: 'dept-cse',
            teachingDepartmentName: 'Computer Science & Engineering',
            year: 3,
            section: 'A',
            className: classLabel,
            subjectCode: periodToUse === 'P1' ? 'CS8451' : periodToUse === 'P2' ? 'CS8492' : 'CS8493',
            subjectName: periodToUse === 'P1' ? 'Operating Systems' : periodToUse === 'P2' ? 'Database Management Systems' : 'Design & Analysis of Algorithms',
            periodId: periodToUse,
            dayOfWeek: 'Monday',
            room: 'Hall 301',
          };
        }

        if (targetAsg) {
          const sess = await mockTeachingService.getSessionForAssignmentToday(targetAsg.id, staffId, periodToUse);
          targetSess = sess;
        }
      }

      setAssignment(targetAsg);
      setActiveSession(targetSess);

      if (targetAsg) {
        const studentList = await mockTeachingService.getStudentsForAssignment(targetAsg);
        setStudents(studentList);

        // Pre-populate statusMap if existing session
        const initialMap: Record<string, AttendanceStatus> = {};
        if (targetSess && targetSess.records && targetSess.records.length > 0) {
          targetSess.records.forEach((r) => {
            initialMap[r.studentId] = r.status;
          });
        }
        setStatusMap(initialMap);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Student list filtered by search
  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase().trim();
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.regNo.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  // Live Counts
  const counts = useMemo(() => {
    let p = 0;
    let a = 0;
    let od = 0;

    students.forEach((s) => {
      const st = statusMap[s.id];
      if (st === 'P') p++;
      else if (st === 'A') a++;
      else if (st === 'OD') od++;
    });

    const total = students.length;
    const marked = p + a + od;
    const unmarked = Math.max(0, total - marked);
    const rate = calculateAttendanceRate(p, od, total);

    return { p, a, od, total, unmarked, rate };
  }, [students, statusMap]);

  // Status Toggles
  const handleSetStatus = (studentId: string, status: AttendanceStatus) => {
    if (activeSession && (activeSession.academicStatus === 'ACCEPTED' || activeSession.academicStatus === 'FINAL')) {
      return; // Locked
    }
    setStatusMap((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const handleMarkAll = (status: AttendanceStatus) => {
    if (activeSession && (activeSession.academicStatus === 'ACCEPTED' || activeSession.academicStatus === 'FINAL')) {
      return; // Locked
    }
    const newMap: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      newMap[s.id] = status;
    });
    setStatusMap(newMap);
  };

  // Validate before showing confirmation modal
  const handleOpenConfirm = () => {
    const studentIds = students.map((s) => s.id);
    const validation = validateRosterCompletion(studentIds, statusMap);

    if (!validation.isComplete) {
      Alert.alert(
        'Incomplete Roster',
        `Cannot submit attendance. There are ${validation.unmarkedCount} student(s) who have not been marked.\n\nEvery student must have exactly one status (P, A, or OD).`
      );
      return;
    }

    setConfirmModalVisible(true);
  };

  const handleFinalSubmit = async () => {
    if (!assignment) return;
    setIsSubmitting(true);

    try {
      const now = new Date().toISOString();
      const records: AttendanceRecord[] = students.map((s) => ({
        id: `rec-${s.id}-${Date.now()}`,
        sessionId: activeSession?.id || '',
        studentId: s.id,
        status: statusMap[s.id] || 'P',
        markedAt: now,
      }));

      const isResubmission = activeSession?.academicStatus === 'REJECTED';
      let saved: AttendanceSession;

      if (isBackendEnabled()) {
        if (isResubmission && activeSession?.id) {
          saved = await attendanceApi.resubmitSession(
            activeSession.id,
            records.map((r) => ({ studentId: r.studentId, status: r.status, remarks: r.remarks }))
          );
        } else {
          const result = await attendanceApi.submitSession({
            assignmentId: assignment.id,
            periodId: assignment.periodId,
            records: records.map((r) => ({ studentId: r.studentId, status: r.status, remarks: r.remarks })),
          });
          saved = result.session;
        }
      } else {
        saved = await mockTeachingService.submitAttendance(
          assignment,
          staffId,
          currentUser?.fullName || 'Faculty Member',
          assignment.periodId,
          records,
          counts.p,
          counts.a,
          counts.od,
          activeSession?.id
        );
      }

      setActiveSession(saved);
      setConfirmModalVisible(false);

      const msg = isResubmission
        ? 'Corrected attendance resubmitted successfully! Awaiting HOD re-review.'
        : `Attendance for ${assignment.className} (${counts.p} P, ${counts.a} A, ${counts.od} OD) submitted successfully to HOD.`;

      setSubmissionFeedback(msg);

      if (onSessionSubmitted) {
        setTimeout(() => {
          onSessionSubmitted();
        }, 1800);
      }
    } catch (e: any) {
      Alert.alert('Submission Error', e.message || 'Failed to submit attendance');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isReadOnlySession =
    activeSession?.academicStatus === 'ACCEPTED' ||
    activeSession?.academicStatus === 'FINAL' ||
    activeSession?.academicStatus === 'SUBMITTED' ||
    activeSession?.academicStatus === 'RESUBMITTED';

  const isCorrectionMode = activeSession?.academicStatus === 'REJECTED';

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading Classroom Roster...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. TOP PERIOD SELECTOR TIMELINE                                     */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <View style={styles.periodSelectorBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.periodScrollContent}
        >
          {PERIOD_LIST.map((p) => {
            const isSelected = selectedPeriod === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                style={[
                  styles.periodChip,
                  isSelected && styles.periodChipActive,
                ]}
                onPress={() => setSelectedPeriod(p.id)}
                activeOpacity={0.75}
              >
                <Text style={[styles.periodChipLabel, isSelected && styles.periodChipLabelActive]}>
                  {p.label}
                </Text>
                <Text style={[styles.periodChipTime, isSelected && styles.periodChipTimeActive]}>
                  {p.time}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 2. CLASS INFO & LIVE COUNTERS HEADER PANEL                         */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {assignment ? (
        <View style={styles.topInfoPanel}>
          {/* Class Title Row */}
          <View style={styles.classInfoRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.classNameGroup}>
                <Text style={styles.classTitle}>{assignment.className}</Text>
                <Badge label={assignment.periodId} variant="primary" size="sm" />
                {activeSession && (
                  <Badge
                    label={getAcademicStatusConfig(activeSession.academicStatus).label}
                    variant={getAcademicStatusConfig(activeSession.academicStatus).variant}
                    size="sm"
                  />
                )}
              </View>
              <Text style={styles.subjectTitle} numberOfLines={1}>
                {assignment.subjectName} ({assignment.subjectCode})
              </Text>
              <Text style={styles.deptSub}>
                📍 {assignment.room} • {formattedDate}
              </Text>
            </View>
          </View>

          {/* Rejection Alert Banner */}
          {isCorrectionMode && (
            <View style={styles.rejectionBanner}>
              <View style={styles.rejectionHeader}>
                <Ionicons name="alert-circle" size={16} color={Colors.absentDark} />
                <Text style={styles.rejectionHeaderText}>Correction Required by HOD</Text>
              </View>
              <Text style={styles.rejectionBodyText}>{activeSession?.rejectionReason}</Text>
            </View>
          )}

          {/* Feedback Banner */}
          {submissionFeedback && (
            <View style={styles.feedbackBanner}>
              <Ionicons name="checkmark-circle" size={16} color={Colors.presentDark} />
              <Text style={styles.feedbackText}>{submissionFeedback}</Text>
            </View>
          )}

          {/* Live Counters Strip */}
          <View style={styles.counterStrip}>
            <View style={styles.statPill}>
              <Text style={[styles.statNum, { color: Colors.presentDark }]}>{counts.p}</Text>
              <Text style={styles.statTag}>Present</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statPill}>
              <Text style={[styles.statNum, { color: Colors.absentDark }]}>{counts.a}</Text>
              <Text style={styles.statTag}>Absent</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statPill}>
              <Text style={[styles.statNum, { color: '#0284C7' }]}>{counts.od}</Text>
              <Text style={styles.statTag}>On Duty</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={[styles.statPill, counts.unmarked > 0 && styles.unmarkedHighlight]}>
              <Text style={[styles.statNum, counts.unmarked > 0 && { color: Colors.amber }]}>
                {counts.unmarked}
              </Text>
              <Text style={styles.statTag}>Unmarked</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statPill}>
              <Text style={[styles.statNum, { color: Colors.primary }]}>{counts.rate}%</Text>
              <Text style={styles.statTag}>Rate</Text>
            </View>
          </View>

          {/* Search and Batch Actions Bar */}
          {!isReadOnlySession && (
            <View style={styles.actionsBar}>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={15} color={Colors.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search student or Reg No..."
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholderTextColor={Colors.textMuted}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={15} color={Colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity style={styles.batchBtn} onPress={() => handleMarkAll('P')} activeOpacity={0.7}>
                <Text style={styles.batchBtnText}>All P</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.batchBtn, styles.batchBtnAbsent]} onPress={() => handleMarkAll('A')} activeOpacity={0.7}>
                <Text style={[styles.batchBtnText, { color: Colors.absentDark }]}>All A</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.batchBtn, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}
                onPress={() => setSheetModalVisible(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="sync-outline" size={13} color="#059669" />
                <Text style={[styles.batchBtnText, { color: '#059669', marginLeft: 3 }]}>Sheet</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.emptySessionBox}>
          <Ionicons name="calendar-outline" size={36} color={Colors.textMuted} />
          <Text style={styles.emptySessionTitle}>No Lecture Scheduled for {selectedPeriod}</Text>
          <Text style={styles.emptySessionSub}>Select another period from the top bar to mark roll call.</Text>
        </View>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 3. STUDENT ROSTER LIST                                              */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {assignment && (
        <ScrollView style={styles.rosterScroll} contentContainerStyle={styles.rosterContent}>
          {filteredStudents.length === 0 ? (
            <View style={styles.emptyRoster}>
              <Ionicons name="people-outline" size={32} color={Colors.textMuted} style={{ marginBottom: 8 }} />
              <Text style={styles.emptyRosterText}>
                {searchQuery.trim()
                  ? `No students match "${searchQuery}"`
                  : 'No students registered for this class in the linked Google Sheet.'}
              </Text>
            </View>
          ) : (
            filteredStudents.map((student, index) => {
              const currentStatus = statusMap[student.id];
              const rollNumber = String(index + 1).padStart(3, '0');

              return (
                <View
                  key={student.id}
                  style={[
                    styles.studentRow,
                    currentStatus === 'P' && styles.rowPresent,
                    currentStatus === 'A' && styles.rowAbsent,
                    currentStatus === 'OD' && styles.rowOD,
                  ]}
                >
                  {/* Roll Badge */}
                  <View style={styles.rollBadge}>
                    <Text style={styles.rollText}>{rollNumber}</Text>
                  </View>

                  {/* Student Details */}
                  <View style={styles.studentInfo}>
                    <Text style={styles.studentName} numberOfLines={1}>{student.fullName}</Text>
                    <Text style={styles.regNoText}>Reg: {student.regNo}</Text>
                  </View>

                  {/* 3-Way Status Toggle Buttons */}
                  <View style={styles.toggleGroup}>
                    <TouchableOpacity
                      style={[styles.toggleBtn, currentStatus === 'P' && styles.btnActiveP]}
                      onPress={() => handleSetStatus(student.id, 'P')}
                      disabled={isReadOnlySession}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.toggleText, currentStatus === 'P' && styles.textActiveP]}>
                        P
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.toggleBtn, currentStatus === 'A' && styles.btnActiveA]}
                      onPress={() => handleSetStatus(student.id, 'A')}
                      disabled={isReadOnlySession}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.toggleText, currentStatus === 'A' && styles.textActiveA]}>
                        A
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.toggleBtn, currentStatus === 'OD' && styles.btnActiveOD]}
                      onPress={() => handleSetStatus(student.id, 'OD')}
                      disabled={isReadOnlySession}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.toggleText, currentStatus === 'OD' && styles.textActiveOD]}>
                        OD
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 4. BOTTOM SUBMISSION BAR                                            */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {assignment && (
        <View style={styles.bottomBar}>
          {isReadOnlySession ? (
            <View style={styles.readOnlyNoteBox}>
              <Ionicons name="lock-closed" size={16} color={Colors.textSecondary} />
              <Text style={styles.readOnlyNoteText}>
                Session {activeSession?.academicStatus}. Roll call locked from direct edits.
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.submitBtn,
                (counts.unmarked > 0 || isSubmitting) && styles.submitBtnDisabled,
                isCorrectionMode && styles.submitBtnCorrection,
              ]}
              onPress={handleOpenConfirm}
              disabled={counts.unmarked > 0 || isSubmitting}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={Colors.textInverse} />
              ) : (
                <>
                  <Ionicons
                    name={isCorrectionMode ? 'refresh-circle' : 'checkmark-done'}
                    size={18}
                    color={Colors.textInverse}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.submitBtnText}>
                    {counts.unmarked > 0
                      ? `Mark ${counts.unmarked} Unmarked Student(s)`
                      : isCorrectionMode
                      ? 'Resubmit Corrected Attendance'
                      : `Submit Attendance (${counts.total} Students)`}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Confirmation Modal */}
      <Modal
        visible={confirmModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModalVisible(false)}
      >
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmCard}>
            <View style={styles.confirmHeader}>
              <Ionicons name="shield-checkmark" size={28} color={Colors.primary} />
              <Text style={styles.confirmTitle}>Confirm Roll Call Submission</Text>
              <Text style={styles.confirmSubtitle}>
                Verify attendance tallies before submitting to department records:
              </Text>
            </View>

            <View style={styles.summaryTable}>
              <View style={styles.tableRow}>
                <Text style={styles.tableLabel}>Class & Period:</Text>
                <Text style={styles.tableVal}>{assignment?.className} • {assignment?.periodId}</Text>
              </View>
              <View style={styles.tableRow}>
                <Text style={styles.tableLabel}>Subject:</Text>
                <Text style={styles.tableVal}>{assignment?.subjectCode} - {assignment?.subjectName}</Text>
              </View>
              <View style={styles.tableRow}>
                <Text style={styles.tableLabel}>Date:</Text>
                <Text style={styles.tableVal}>{formattedDate}</Text>
              </View>

              <View style={styles.tallyBox}>
                <View style={styles.tallyPill}>
                  <Text style={[styles.tallyNum, { color: Colors.presentDark }]}>{counts.p}</Text>
                  <Text style={styles.tallyTag}>Present</Text>
                </View>
                <View style={styles.tallyPill}>
                  <Text style={[styles.tallyNum, { color: Colors.absentDark }]}>{counts.a}</Text>
                  <Text style={styles.tallyTag}>Absent</Text>
                </View>
                <View style={styles.tallyPill}>
                  <Text style={[styles.tallyNum, { color: '#0284C7' }]}>{counts.od}</Text>
                  <Text style={styles.tallyTag}>On Duty</Text>
                </View>
                <View style={styles.tallyPill}>
                  <Text style={[styles.tallyNum, { color: Colors.primary }]}>{counts.rate}%</Text>
                  <Text style={styles.tallyTag}>Rate</Text>
                </View>
              </View>
            </View>

            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setConfirmModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelBtnText}>Review</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmSubmitBtn}
                onPress={handleFinalSubmit}
                disabled={isSubmitting}
                activeOpacity={0.85}
              >
                <Text style={styles.confirmSubmitBtnText}>
                  {isSubmitting ? 'Submitting...' : 'Confirm & Transmit'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Google Sheets Live Sync Modal */}
      <GoogleSheetSyncModal
        visible={sheetModalVisible}
        onClose={() => {
          setSheetModalVisible(false);
          loadRosterAndAssignment();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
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
  classInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  classNameGroup: {
    flexDirection: 'row',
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
  deptSub: {
    fontSize: 10,
    color: Colors.textMuted,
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
    borderColor: Colors.border,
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
  cancelBtn: {
    flex: 1,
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
  confirmSubmitBtn: {
    flex: 2,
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
