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
import { Colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { mockTeachingService } from '../services/mock/mockTeachingService';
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

interface AttendanceScreenProps {
  onSessionSubmitted?: () => void;
  selectedAssignment?: TeachingAssignment | null;
  sessionToCorrect?: AttendanceSession | null;
}

export const AttendanceScreen: React.FC<AttendanceScreenProps> = ({
  onSessionSubmitted,
  selectedAssignment,
  sessionToCorrect,
}) => {
  const { currentUser } = useAuth();
  const staffId = currentUser?.staffId || 'FAC001';

  // Resolved assignment & period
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

  useEffect(() => {
    loadRosterAndAssignment();
  }, [selectedAssignment, sessionToCorrect, staffId]);

  const loadRosterAndAssignment = async () => {
    setIsLoading(true);
    try {
      let targetAsg = selectedAssignment || null;
      let targetSess = sessionToCorrect || null;

      if (!targetAsg) {
        // Resolve current period assignment
        const periodSlot = PeriodScheduleService.resolveCurrentSlot().slot;
        const currentPeriodId = (periodSlot?.id as PeriodId) || 'P1';

        const asg = await mockTeachingService.getCurrentAssignmentForPeriod(staffId, currentPeriodId);
        targetAsg = asg;

        if (asg) {
          const sess = await mockTeachingService.getSessionForAssignmentToday(asg.id, staffId, currentPeriodId);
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

      const saved = await mockTeachingService.submitAttendance(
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

  if (!assignment) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.emptyContent}>
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="calendar-outline" size={36} color={Colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No Active Teaching Session</Text>
          <Text style={styles.emptyDesc}>
            There is no classroom lecture assigned for this hour. Arbitrary class selection is disabled to ensure academic integrity.
          </Text>
          <Text style={styles.emptyHint}>
            💡 Use the Simulator on the Home screen to select an active period (e.g. P1 or P2).
          </Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header Info Panel */}
      <View style={styles.topPanel}>
        <View style={styles.panelHeaderRow}>
          <View style={{ flex: 1 }}>
            <View style={styles.classRow}>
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
            <Text style={styles.subjectTitle}>{assignment.subjectName} ({assignment.subjectCode})</Text>
            <Text style={styles.deptSub}>
              📍 {assignment.room} • {assignment.teachingDepartmentName}
            </Text>
          </View>
          <Text style={styles.dateBadge}>📅 {formattedDate}</Text>
        </View>

        {/* HOD Rejection Correction Alert Banner */}
        {isCorrectionMode && (
          <View style={styles.rejectionBanner}>
            <View style={styles.rejectionHeader}>
              <Ionicons name="alert-circle" size={18} color={Colors.absentDark} />
              <Text style={styles.rejectionHeaderText}>HOD Rejection Reason & Correction Window</Text>
            </View>
            <Text style={styles.rejectionBodyText}>{activeSession?.rejectionReason}</Text>
            <Text style={styles.rejectionHelp}>
              ✏️ Update student statuses below and click "Resubmit Corrected Attendance".
            </Text>
          </View>
        )}

        {/* Post-submission Feedback Notification */}
        {submissionFeedback && (
          <View style={styles.feedbackBanner}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.presentDark} />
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
            <Text style={[styles.statNum, { color: Colors.odDark }]}>{counts.od}</Text>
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
            <Text style={styles.statTag}>Rate (P+OD)</Text>
          </View>
        </View>

        {/* Batch Actions & Search */}
        {!isReadOnlySession && (
          <View style={styles.actionsBar}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search name or Reg No..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor={Colors.textMuted}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity style={styles.batchBtn} onPress={() => handleMarkAll('P')} activeOpacity={0.7}>
              <Text style={styles.batchBtnText}>All P</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.batchBtn, styles.batchBtnAbsent]} onPress={() => handleMarkAll('A')} activeOpacity={0.7}>
              <Text style={[styles.batchBtnText, { color: Colors.absentDark }]}>All A</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Roster List */}
      <ScrollView style={styles.rosterScroll} contentContainerStyle={styles.rosterContent}>
        {filteredStudents.length === 0 ? (
          <View style={styles.emptyRoster}>
            <Text style={styles.emptyRosterText}>No students match "{searchQuery}"</Text>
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
                <View style={styles.rollBadge}>
                  <Text style={styles.rollText}>{rollNumber}</Text>
                </View>

                <View style={styles.studentInfo}>
                  <Text style={styles.studentName} numberOfLines={1}>{student.fullName}</Text>
                  <Text style={styles.regNoText}>Reg: {student.regNo}</Text>
                </View>

                {/* 3-Way Binary Status Toggle Buttons */}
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

      {/* Bottom Sticky Submission Bar */}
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
                  size={20}
                  color={Colors.textInverse}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.submitBtnText}>
                  {counts.unmarked > 0
                    ? `Mark ${counts.unmarked} Unmarked Student(s) to Submit`
                    : isCorrectionMode
                    ? 'Resubmit Corrected Attendance'
                    : `Submit Attendance (${counts.total} Students)`}
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Pre-Submission Confirmation Dialog Modal */}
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
              <Text style={styles.confirmTitle}>Confirm Attendance Submission</Text>
              <Text style={styles.confirmSubtitle}>
                Please verify the roll call counts before transmitting to department records:
              </Text>
            </View>

            <View style={styles.summaryTable}>
              <View style={styles.tableRow}>
                <Text style={styles.tableLabel}>Class & Period:</Text>
                <Text style={styles.tableVal}>{assignment.className} • {assignment.periodId}</Text>
              </View>
              <View style={styles.tableRow}>
                <Text style={styles.tableLabel}>Subject:</Text>
                <Text style={styles.tableVal}>{assignment.subjectCode} - {assignment.subjectName}</Text>
              </View>
              <View style={styles.tableRow}>
                <Text style={styles.tableLabel}>Department:</Text>
                <Text style={styles.tableVal}>{assignment.teachingDepartmentName}</Text>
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
                  <Text style={[styles.tallyNum, { color: Colors.odDark }]}>{counts.od}</Text>
                  <Text style={styles.tallyTag}>On Duty</Text>
                </View>
                <View style={styles.tallyPill}>
                  <Text style={[styles.tallyNum, { color: Colors.primary }]}>{counts.rate}%</Text>
                  <Text style={styles.tallyTag}>Official Rate</Text>
                </View>
              </View>
            </View>

            <Text style={styles.odNoticeText}>
              ℹ️ Note: On Duty (OD) counts as Present in the official percentage according to academic regulations.
            </Text>

            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setConfirmModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelBtnText}>Back to Review</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmSubmitBtn}
                onPress={handleFinalSubmit}
                disabled={isSubmitting}
                activeOpacity={0.85}
              >
                <Text style={styles.confirmSubmitBtnText}>
                  {isSubmitting ? 'Transmitting...' : 'Confirm & Transmit'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    padding: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  emptyContent: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    maxWidth: 480,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 12,
  },
  emptyHint: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
    backgroundColor: Colors.primarySoft,
    padding: 8,
    borderRadius: 8,
  },
  topPanel: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  panelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  classRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  classTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  subjectTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 2,
  },
  deptSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  dateBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  rejectionBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: Colors.absentBorder,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  rejectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  rejectionHeaderText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.absentDark,
  },
  rejectionBodyText: {
    fontSize: 12,
    color: Colors.text,
    lineHeight: 16,
  },
  rejectionHelp: {
    fontSize: 11,
    color: Colors.absentDark,
    marginTop: 4,
    fontWeight: '600',
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.presentSoft,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
    borderRadius: 8,
    padding: 8,
    gap: 8,
    marginBottom: 8,
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.presentDark,
    flex: 1,
  },
  counterStrip: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 10,
  },
  statPill: {
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  unmarkedHighlight: {
    backgroundColor: '#FEF3C7',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statNum: {
    fontSize: 15,
    fontWeight: '900',
  },
  statTag: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  statDivider: {
    width: 1,
    height: 18,
    backgroundColor: Colors.border,
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 36,
    gap: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: Colors.text,
    paddingVertical: 0,
  },
  batchBtn: {
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 8,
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
    fontSize: 11,
    fontWeight: '800',
    color: Colors.presentDark,
  },
  rosterScroll: {
    flex: 1,
  },
  rosterContent: {
    padding: 14,
    paddingBottom: 32,
    maxWidth: 900,
    alignSelf: 'center',
    width: '100%',
    gap: 6,
  },
  emptyRoster: {
    padding: 32,
    alignItems: 'center',
  },
  emptyRosterText: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  rowPresent: {
    borderColor: Colors.presentBorder,
    backgroundColor: '#FAFCFA',
  },
  rowAbsent: {
    borderColor: Colors.absentBorder,
    backgroundColor: '#FCFAFA',
  },
  rowOD: {
    borderColor: Colors.odBorder,
    backgroundColor: '#FAFBFD',
  },
  rollBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rollText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  regNoText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  toggleGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  toggleBtn: {
    width: 38,
    height: 34,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '800',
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
  bottomBar: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  readOnlyNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  readOnlyNoteText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnDisabled: {
    backgroundColor: '#94A3B8',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitBtnCorrection: {
    backgroundColor: Colors.absentDark,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 20,
  },
  confirmHeader: {
    alignItems: 'center',
    marginBottom: 14,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 8,
  },
  confirmSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
  summaryTable: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    gap: 6,
    marginBottom: 12,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tableLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  tableVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  tallyBox: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  tallyPill: {
    alignItems: 'center',
  },
  tallyNum: {
    fontSize: 16,
    fontWeight: '900',
  },
  tallyTag: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  odNoticeText: {
    fontSize: 11,
    color: '#0369A1',
    backgroundColor: Colors.odSoft,
    padding: 8,
    borderRadius: 8,
    marginBottom: 16,
    lineHeight: 14,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  confirmSubmitBtn: {
    flex: 1.5,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmSubmitBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textInverse,
  },
});
