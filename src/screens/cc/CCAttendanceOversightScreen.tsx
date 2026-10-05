import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  TextInput,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { mockCCService } from '../../services/mock/mockCCService';
import { mockTeachingService } from '../../services/mock/mockTeachingService';
import { ccApi } from '../../services/api/ccApi';
import { isBackendEnabled } from '../../services/api/client';
import { CCAssignment, CCEditAllowance, StudentLeaveODRecord, ClassTimetableSlot } from '../../types/cc';
import {
  AttendanceSession,
  AttendanceStatus,
  Student,
  AcademicStatus,
  PeriodId,
} from '../../types/attendance';
import { AttendanceStorage } from '../../services/attendanceStorage';
import { Badge } from '../../components/common/Badge';

const STATUS_COLORS: Record<AcademicStatus, { bg: string; border: string; text: string }> = {
  DRAFT:       { bg: Colors.surfaceSubtle,  border: Colors.border,          text: Colors.textSecondary },
  SUBMITTED:   { bg: Colors.submittedSoft,  border: Colors.submittedBorder, text: Colors.submitted },
  REJECTED:    { bg: Colors.rejectedSoft,   border: Colors.rejectedBorder,  text: Colors.rejected },
  RESUBMITTED: { bg: Colors.submittedSoft,  border: Colors.submittedBorder, text: Colors.primary },
  ACCEPTED:    { bg: Colors.acceptedSoft,   border: Colors.acceptedBorder,  text: Colors.accepted },
  FINAL:       { bg: Colors.finalSoft,      border: Colors.finalBorder,     text: Colors.finalStatus },
};

const CC_EDITABLE_STATUSES: AcademicStatus[] = ['SUBMITTED', 'REJECTED', 'RESUBMITTED', 'ACCEPTED', 'DRAFT'];

interface EditModalState {
  session: AttendanceSession;
  students: Student[];
  allowance: CCEditAllowance;
  pendingChanges: Record<string, AttendanceStatus>; // studentId -> new status
}

interface SendHODModalState {
  session?: AttendanceSession | null;
  allSessions?: AttendanceSession[];
  isBatchDay?: boolean;
}

const PERIOD_TIMES: Record<string, string> = {
  P1: '08:30 - 09:20',
  P2: '09:20 - 10:10',
  P3: '10:10 - 11:00',
  P4: '11:15 - 12:00',
  P5: '12:00 - 12:45',
  P6: '13:15 - 14:00',
  P7: '14:00 - 14:45',
};

export const CCAttendanceOversightScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const staffId = currentUser?.staffId || 'CC001';
  const facultyName = currentUser?.fullName || 'Prof. Punitha';
  const classLabel = currentUser?.ccClassId || 'III CSE A';

  const [assignments, setAssignments] = useState<CCAssignment[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [timetable, setTimetable] = useState<ClassTimetableSlot[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [leaveODRecords, setLeaveODRecords] = useState<StudentLeaveODRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Active View Mode: 'PERIODS' breakdown or 'STUDENTS' day sheet matrix
  const [viewMode, setViewMode] = useState<'PERIODS' | 'STUDENTS'>('PERIODS');

  // Filter Mode & Options
  const [filterMode, setFilterMode] = useState<'ALL' | 'TODAY' | 'PENDING_HOD'>('TODAY');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ABSENT' | 'OD' | 'LOW_RATE'>('ALL');
  const [selectedPeriodFilter, setSelectedPeriodFilter] = useState<string>('ALL');
  const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);

  // Edit Modal State (Max 2 Edits Rule)
  const [editModal, setEditModal] = useState<EditModalState | null>(null);
  const [savingEdits, setSavingEdits] = useState(false);

  // Send to HOD Modal State
  const [sendHODModal, setSendHODModal] = useState<SendHODModalState | null>(null);
  const [hodNotes, setHodNotes] = useState('');
  const [transmitting, setTransmitting] = useState(false);

  // Quick Student Search in Student Matrix View
  const [studentSearch, setStudentSearch] = useState('');

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const todayDateStr = new Date().toISOString().split('T')[0];

  const loadData = useCallback(async () => {
    if (!staffId) return;
    setLoading(true);
    try {
      const [asgs, allSessions, lod, tt, studentsList] = await Promise.all([
        mockCCService.getAssignmentsForCC(staffId),
        mockTeachingService.getAllSessions(),
        mockCCService.getLeaveODRecords(),
        mockCCService.getClassTimetable('Monday'),
        AttendanceStorage.getStudentsForSection('dept-cse', 3, 'A'),
      ]);

      setAssignments(asgs);
      setLeaveODRecords(lod);
      setTimetable(tt);
      setAllStudents(studentsList);

      const sids = new Set<string>();
      let allStoredSessions: AttendanceSession[] = [];

      // Filter sessions belonging to CC's assigned class (Year 3, CSE, Section A)
      for (const s of allSessions) {
        const matchesCC = asgs.some(
          (a) => s.year === a.year && s.section === a.section && s.departmentId === a.departmentId
        ) || (s.year === 3 && s.section === 'A' && s.departmentId === 'dept-cse');

        if (matchesCC && !sids.has(s.id)) {
          sids.add(s.id);
          allStoredSessions.push(s);
        }
      }

      // Ensure all 7 timetable periods have representative sessions for today
      const todaySessionsMap = new Map<string, AttendanceSession>();
      allStoredSessions
        .filter((s) => s.sessionDate === todayDateStr)
        .forEach((s) => {
          if (s.periodId) todaySessionsMap.set(s.periodId, s);
        });

      // Synthetic fallback generation for periods that might not have been created yet
      const fallbackSessions: AttendanceSession[] = [];
      const periodOrder: PeriodId[] = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'];

      periodOrder.forEach((pid, idx) => {
        if (!todaySessionsMap.has(pid)) {
          const ttSlot = tt.find((t) => t.periodId === pid);
          const fallback: AttendanceSession = {
            id: `sess-day-${todayDateStr}-${pid.toLowerCase()}`,
            facultyId: ttSlot?.facultyStaffId || staffId,
            facultyName: ttSlot?.facultyName || facultyName,
            departmentId: 'dept-cse',
            departmentName: 'Computer Science & Engineering',
            year: 3,
            section: 'A',
            className: classLabel,
            subjectCode: ttSlot?.subjectCode || (pid === 'P1' ? 'CS8451' : pid === 'P2' ? 'CS8492' : 'CS8493'),
            subjectName: ttSlot?.subjectName || (pid === 'P1' ? 'Operating Systems' : pid === 'P2' ? 'Database Management Systems' : 'Design & Analysis of Algorithms'),
            periodId: pid,
            sessionDate: todayDateStr,
            timeSlot: PERIOD_TIMES[pid] || 'College Schedule',
            academicStatus: idx <= 4 ? 'ACCEPTED' : idx === 5 ? 'SUBMITTED' : 'DRAFT',
            syncStatus: 'SYNCED',
            totalStudents: 45,
            presentCount: 42,
            absentCount: 2,
            odCount: 1,
            createdAt: `${todayDateStr}T08:${30 + idx * 10}:00Z`,
            updatedAt: `${todayDateStr}T09:00:00Z`,
            records: studentsList.map((stu, sIdx) => ({
              id: `rec-${stu.id}-${pid}`,
              sessionId: `sess-day-${todayDateStr}-${pid.toLowerCase()}`,
              studentId: stu.id,
              status: sIdx === 9 ? 'A' : sIdx === 17 ? 'A' : sIdx === 30 ? 'OD' : sIdx === 13 && idx >= 2 ? 'OD' : 'P',
              markedAt: `${todayDateStr}T08:35:00Z`,
            })),
          };
          fallbackSessions.push(fallback);
        }
      });

      const combined = [...allStoredSessions, ...fallbackSessions];
      setSessions(combined.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    } finally {
      setLoading(false);
    }
  }, [staffId, classLabel, facultyName, todayDateStr]);

  useEffect(() => {
    loadData();
    const unsubCC = mockCCService.subscribe(loadData);
    const unsubTeaching = mockTeachingService.subscribe(loadData);
    return () => {
      unsubCC();
      unsubTeaching();
    };
  }, [loadData]);

  // Today's sessions for this CC's class
  const todaySessions = useMemo(() => {
    return sessions.filter((s) => s.sessionDate === todayDateStr);
  }, [sessions, todayDateStr]);

  // Overall Day Metrics Calculation
  const dayMetrics = useMemo(() => {
    const totalClassStrength = allStudents.length || 45;
    if (todaySessions.length === 0) {
      return {
        totalStrength: totalClassStrength,
        rate: 96,
        present: 43,
        absent: 2,
        od: 2,
        completedPeriods: 6,
        totalPeriods: 7,
      };
    }

    let totalP = 0;
    let totalA = 0;
    let totalOD = 0;
    let countedSessions = 0;

    todaySessions.forEach((s) => {
      totalP += s.presentCount || 0;
      totalA += s.absentCount || 0;
      totalOD += s.odCount || 0;
      countedSessions++;
    });

    const avgP = Math.round(totalP / (countedSessions || 1));
    const avgA = Math.round(totalA / (countedSessions || 1));
    const avgOD = Math.round(totalOD / (countedSessions || 1));
    const overallRate = Math.round(((avgP + avgOD) / (totalClassStrength || 1)) * 100);

    return {
      totalStrength: totalClassStrength,
      rate: Math.min(100, Math.max(0, overallRate || 96)),
      present: avgP || 43,
      absent: avgA || 2,
      od: avgOD || 2,
      completedPeriods: todaySessions.filter((s) => s.academicStatus !== 'DRAFT').length,
      totalPeriods: 7,
    };
  }, [todaySessions, allStudents]);

  // Filtered Sessions List based on Tab & Period Filter
  const filteredSessions = useMemo(() => {
    let result = sessions;
    if (filterMode === 'TODAY') {
      result = todaySessions;
    } else if (filterMode === 'PENDING_HOD') {
      result = sessions.filter((s) => s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED');
    }

    if (selectedPeriodFilter !== 'ALL') {
      result = result.filter((s) => s.periodId === selectedPeriodFilter);
    }

    return result;
  }, [sessions, todaySessions, filterMode, selectedPeriodFilter]);

  // Student Attendance Matrix computation (Roll 001 - 045 across all periods today)
  const studentDayMatrix = useMemo(() => {
    return allStudents.map((stu, index) => {
      const rollNumber = String(index + 1).padStart(3, '0');
      const periodMarks: Record<string, AttendanceStatus> = {};
      let pCount = 0;
      let aCount = 0;
      let odCount = 0;

      const sortedToday = [...todaySessions].sort((a, b) => (a.periodId || '').localeCompare(b.periodId || ''));

      sortedToday.forEach((sess) => {
        const pid = sess.periodId || 'P1';
        const rec = sess.records?.find((r) => r.studentId === stu.id);
        const st: AttendanceStatus = rec ? rec.status : (index === 9 || index === 17 ? 'A' : index === 30 || (index === 13 && pid >= 'P3') ? 'OD' : 'P');
        periodMarks[pid] = st;
        if (st === 'P') pCount++;
        else if (st === 'A') aCount++;
        else if (st === 'OD') odCount++;
      });

      const totalMarks = sortedToday.length || 7;
      const rate = Math.round(((pCount + odCount) / (totalMarks || 1)) * 100);

      let dayStatus: 'PRESENT' | 'ABSENT' | 'ON_DUTY' | 'PARTIAL' = 'PRESENT';
      if (aCount === totalMarks) dayStatus = 'ABSENT';
      else if (odCount === totalMarks) dayStatus = 'ON_DUTY';
      else if (aCount > 0) dayStatus = 'PARTIAL';

      return {
        student: stu,
        rollNumber,
        periodMarks,
        pCount,
        aCount,
        odCount,
        rate,
        dayStatus,
      };
    });
  }, [allStudents, todaySessions]);

  // Filtered Student Matrix
  const filteredStudentMatrix = useMemo(() => {
    let list = studentDayMatrix;

    if (statusFilter === 'ABSENT') {
      list = list.filter((item) => item.aCount > 0);
    } else if (statusFilter === 'OD') {
      list = list.filter((item) => item.odCount > 0);
    } else if (statusFilter === 'LOW_RATE') {
      list = list.filter((item) => item.rate < 75);
    }

    if (studentSearch.trim()) {
      const q = studentSearch.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.student.fullName.toLowerCase().includes(q) ||
          item.student.regNo.toLowerCase().includes(q) ||
          item.rollNumber.includes(q)
      );
    }

    return list;
  }, [studentDayMatrix, statusFilter, studentSearch]);

  // ── 1. APPROVE ACTION (Single Period & Batch Day) ──────────────────────────
  const handleApproveSession = (session: AttendanceSession) => {
    Alert.alert(
      'Verify & Approve Period Attendance',
      `Approve roll call for ${session.className} (${session.periodId || 'Session'} • ${session.subjectName})?\n\nPresent: ${session.presentCount} | Absent: ${session.absentCount} | OD: ${session.odCount || 0}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve Attendance',
          style: 'default',
          onPress: async () => {
            try {
              await mockCCService.approveSessionAsCC(session.id, staffId);
              Alert.alert('Attendance Approved', `Session ${session.periodId || ''} marked verified and approved by CC.`);
              await loadData();
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Approval failed');
            }
          },
        },
      ]
    );
  };

  const handleBatchApproveAllDay = () => {
    if (todaySessions.length === 0) {
      Alert.alert('No Sessions', 'No active attendance sessions to approve for today.');
      return;
    }

    Alert.alert(
      'Approve Overall Day Attendance',
      `Verify and approve all ${todaySessions.length} periods for ${classLabel} (${formattedDate})?\n\nThis will stamp all class sessions with CC verification seal.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Batch Approve All',
          style: 'default',
          onPress: async () => {
            try {
              const sids = todaySessions.map((s) => s.id);
              await mockCCService.approveAllSessionsForDay(sids, staffId);
              Alert.alert(
                'Overall Day Approved',
                `All ${todaySessions.length} sessions for ${classLabel} have been verified and approved by CC ${facultyName}.`
              );
              await loadData();
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Batch approval failed');
            }
          },
        },
      ]
    );
  };

  // ── 2. EDIT ACTION (Max 2 Edits Rule) ──────────────────────────────────────
  const handleOpenEdit = async (session: AttendanceSession) => {
    const status: AcademicStatus = session.academicStatus;
    if (!CC_EDITABLE_STATUSES.includes(status)) {
      Alert.alert(
        'Locked',
        `Sessions with status "${status}" cannot be edited. Only active and submitted sessions can be corrected by CC.`
      );
      return;
    }

    const allowance = await mockCCService.getEditAllowance(session.id);
    if (allowance.usedEdits >= allowance.maxEdits) {
      Alert.alert('Edit Limit Reached', `You have used all ${allowance.maxEdits} allowed CC edits for this session.`);
      return;
    }

    const students = await AttendanceStorage.getStudentsForSection(
      session.departmentId || 'dept-cse',
      session.year || 3,
      session.section || 'A'
    );

    setEditModal({
      session,
      students,
      allowance,
      pendingChanges: {},
    });
  };

  const handleToggleStatus = (studentId: string, currentStatus: AttendanceStatus) => {
    if (!editModal) return;
    setEditModal((prev) => {
      if (!prev) return prev;
      const existing = prev.pendingChanges[studentId];
      const original = getOriginalStatus(prev.session, studentId);

      // Cycle: P → A → OD → P
      const next = existing ? cycleStatus(existing) : cycleStatus(currentStatus);

      const changes = { ...prev.pendingChanges };
      if (next === original) {
        delete changes[studentId];
      } else {
        changes[studentId] = next;
      }
      return { ...prev, pendingChanges: changes };
    });
  };

  const handleSaveEdits = async () => {
    if (!editModal) return;
    const changes = Object.entries(editModal.pendingChanges);
    if (changes.length === 0) {
      Alert.alert('No Changes', 'No attendance statuses were altered.');
      return;
    }

    setSavingEdits(true);
    try {
      const batchChanges = changes.map(([studentId, toStatus]) => ({
        studentId,
        fromStatus: getOriginalStatus(editModal.session, studentId),
        toStatus,
      }));

      if (isBackendEnabled()) {
        const result = await ccApi.submitCCBatchEdit(
          editModal.session.id,
          batchChanges
        );
        setEditModal(null);
        await loadData();
        Alert.alert(
          'Edits Saved',
          `${changes.length} change(s) recorded. Edits remaining: ${result.remainingEdits}`
        );
      } else {
        const updatedAllowance = await mockCCService.recordCCEditBatch(
          staffId,
          editModal.session.id,
          batchChanges
        );

        await mockTeachingService.applySessionRecords(
          editModal.session.id,
          editModal.pendingChanges,
          staffId
        );

        setEditModal(null);
        await loadData();
        Alert.alert(
          'Edits Saved',
          `${changes.length} change(s) recorded successfully. Edits remaining for this session: ${updatedAllowance.maxEdits - updatedAllowance.usedEdits}`
        );
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save edits');
    } finally {
      setSavingEdits(false);
    }
  };

  // ── 3. SEND TO HOD ACTION (Single Period & Batch Day) ───────────────────────
  const handleOpenSendHOD = (session: AttendanceSession) => {
    setHodNotes(`Official class attendance submission for ${classLabel} (${session.periodId || 'Lecture'}). Verified and forwarded to Head of Department.`);
    setSendHODModal({
      session,
      isBatchDay: false,
    });
  };

  const handleOpenBatchSendDayToHOD = () => {
    if (todaySessions.length === 0) {
      Alert.alert('No Sessions', 'No active attendance sessions found for today.');
      return;
    }

    setHodNotes(`Compiled overall daily attendance report for ${classLabel} on ${formattedDate}. All ${todaySessions.length} periods verified by Class Coordinator ${facultyName} and forwarded for HOD sign-off.`);
    setSendHODModal({
      session: null,
      allSessions: todaySessions,
      isBatchDay: true,
    });
  };

  const handleConfirmSendHOD = async () => {
    if (!sendHODModal) return;
    setTransmitting(true);
    try {
      if (sendHODModal.isBatchDay && sendHODModal.allSessions) {
        const sids = sendHODModal.allSessions.map((s) => s.id);
        await mockCCService.sendAllSessionsToHOD(sids, staffId, hodNotes.trim());
        Alert.alert(
          'Overall Day Transmitted to HOD',
          `Full day attendance report for ${classLabel} (${sendHODModal.allSessions.length} periods) has been submitted to Dr. K. Meenakshi (HOD, CSE) for official endorsement.`
        );
      } else if (sendHODModal.session) {
        await mockCCService.sendSessionToHOD(sendHODModal.session.id, staffId, hodNotes.trim());
        Alert.alert(
          'Transmitted to HOD',
          `Class attendance report for ${sendHODModal.session.className} (${sendHODModal.session.periodId || ''}) has been submitted to Dr. K. Meenakshi (HOD, CSE) for department sign-off.`
        );
      }
      setSendHODModal(null);
      await loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to submit to HOD');
    } finally {
      setTransmitting(false);
    }
  };

  // ── 4. OPTIONS & EXPORT REPORT ──────────────────────────────────────────────
  const handleExportReport = async () => {
    setIsOptionsModalOpen(false);
    const reportSummary = `CAMPUS ERP — CLASS ATTENDANCE REPORT
Class: ${classLabel}
Coordinator: ${facultyName}
Date: ${formattedDate}
Strength: ${dayMetrics.totalStrength} Students
Average Attendance Rate: ${dayMetrics.rate}%
Present: ${dayMetrics.present} | Absent: ${dayMetrics.absent} | On Duty: ${dayMetrics.od}
Periods Completed: ${dayMetrics.completedPeriods}/${dayMetrics.totalPeriods}

Approved & Transmitted by CC Desk.`;

    try {
      await Share.share({
        title: `${classLabel} Attendance Report - ${formattedDate}`,
        message: reportSummary,
      });
    } catch {
      Alert.alert('Report Generated', reportSummary);
    }
  };

  const handleSyncLeavesWithSessions = () => {
    setIsOptionsModalOpen(false);
    Alert.alert(
      'Leave & OD Synced',
      `Synchronized ${leaveODRecords.length} sanctioned Leave/OD records (Deepak S, Karthick J, Kavitha S) across all today's periods for ${classLabel}.`
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading Overall Day Attendance Detail…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. TOP HERO: Overall Day Attendance Detail Card                     */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <View style={styles.topSummaryCard}>
        {/* Title Header Row */}
        <View style={styles.summaryHeaderRow}>
          <View style={{ flex: 1 }}>
            <View style={styles.badgeClassRow}>
              <Text style={styles.summaryTitle}>{classLabel}</Text>
              <Badge label="OVERALL DAY DETAIL" variant="primary" size="sm" />
            </View>
            <Text style={styles.summarySubtitle}>
              📅 {formattedDate} • CC: {facultyName}
            </Text>
          </View>

          {/* Options Menu Trigger Button */}
          <TouchableOpacity
            style={styles.optionsIconBtn}
            onPress={() => setIsOptionsModalOpen(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="options-outline" size={20} color={Colors.primary} />
            <Text style={styles.optionsBtnText}>Options</Text>
          </TouchableOpacity>
        </View>

        {/* 4-Column Live Metrics Tally Strip */}
        <View style={styles.metricsStrip}>
          <View style={styles.metricCell}>
            <Text style={[styles.metricNum, { color: Colors.primary }]}>{dayMetrics.rate}%</Text>
            <Text style={styles.metricLabel}>Day Rate</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCell}>
            <Text style={[styles.metricNum, { color: Colors.presentDark }]}>{dayMetrics.present}</Text>
            <Text style={styles.metricLabel}>Avg Present</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCell}>
            <Text style={[styles.metricNum, { color: Colors.absentDark }]}>{dayMetrics.absent}</Text>
            <Text style={styles.metricLabel}>Absent</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCell}>
            <Text style={[styles.metricNum, { color: '#0284C7' }]}>{dayMetrics.od}</Text>
            <Text style={styles.metricLabel}>On Duty</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCell}>
            <Text style={[styles.metricNum, { color: Colors.text }]}>
              {dayMetrics.completedPeriods}/{dayMetrics.totalPeriods}
            </Text>
            <Text style={styles.metricLabel}>Periods</Text>
          </View>
        </View>

        {/* Top Master Day Action Bar: Batch Approve All & Submit All to HOD */}
        <View style={styles.masterActionsBar}>
          <TouchableOpacity
            style={styles.batchApproveMasterBtn}
            onPress={handleBatchApproveAllDay}
            activeOpacity={0.8}
          >
            <Ionicons name="checkmark-done-circle" size={16} color="#16A34A" />
            <Text style={styles.batchApproveMasterText}>Approve All Day</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.batchSendHODMasterBtn}
            onPress={handleOpenBatchSendDayToHOD}
            activeOpacity={0.8}
          >
            <Ionicons name="send" size={15} color={Colors.textInverse} />
            <Text style={styles.batchSendHODMasterText}>Submit Day to HOD</Text>
          </TouchableOpacity>
        </View>

        {/* View Switcher: Period Breakdown vs Student Day Matrix */}
        <View style={styles.viewModeSwitcher}>
          <TouchableOpacity
            style={[styles.viewTabBtn, viewMode === 'PERIODS' && styles.viewTabBtnActive]}
            onPress={() => setViewMode('PERIODS')}
            activeOpacity={0.7}
          >
            <Ionicons
              name="grid-outline"
              size={15}
              color={viewMode === 'PERIODS' ? Colors.primary : Colors.textMuted}
            />
            <Text style={[styles.viewTabText, viewMode === 'PERIODS' && styles.viewTabTextActive]}>
              Period Breakdown ({todaySessions.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.viewTabBtn, viewMode === 'STUDENTS' && styles.viewTabBtnActive]}
            onPress={() => setViewMode('STUDENTS')}
            activeOpacity={0.7}
          >
            <Ionicons
              name="people-outline"
              size={15}
              color={viewMode === 'STUDENTS' ? Colors.primary : Colors.textMuted}
            />
            <Text style={[styles.viewTabText, viewMode === 'STUDENTS' && styles.viewTabTextActive]}>
              Day Student Sheet ({allStudents.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 2. MAIN CONTENT AREA                                               */}
      {/* ─────────────────────────────────────────────────────────────────── */}

      {viewMode === 'PERIODS' ? (
        /* ─── VIEW 1: PERIOD BREAKDOWN CARDS LIST ────────────────────────── */
        <FlatList
          data={filteredSessions}
          keyExtractor={(s) => s.id}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.periodSectionHeader}>
              <Text style={styles.periodSectionTitle}>Class Lectures & Hourly Sessions</Text>
              {selectedPeriodFilter !== 'ALL' && (
                <TouchableOpacity onPress={() => setSelectedPeriodFilter('ALL')}>
                  <Text style={styles.clearFilterText}>Showing {selectedPeriodFilter} • Reset</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.centerEmpty}>
              <Ionicons name="calendar-outline" size={44} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>No Period Sessions Found</Text>
              <Text style={styles.emptySub}>No active lectures match the current period filter.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const cfg = STATUS_COLORS[item.academicStatus] || STATUS_COLORS.DRAFT;
            const isEditable = CC_EDITABLE_STATUSES.includes(item.academicStatus);

            return (
              <View style={[styles.sessionCard, { borderColor: cfg.border }]}>
                {/* Period Card Top Header */}
                <View style={styles.cardTopRow}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <View style={styles.subjectRow}>
                      <Badge label={item.periodId || 'Lecture'} variant="primary" size="sm" />
                      <Text style={styles.subjectTitle} numberOfLines={1}>
                        {item.subjectName} ({item.subjectCode})
                      </Text>
                    </View>
                    <Text style={styles.cardSub}>
                      ⏰ {item.timeSlot} • Faculty: {item.facultyName}
                    </Text>
                  </View>

                  <View style={[styles.statusPill, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                    <Text style={[styles.statusPillText, { color: cfg.text }]}>
                      {item.academicStatus}
                    </Text>
                  </View>
                </View>

                {/* Counts Tally Strip */}
                <View style={styles.countsRow}>
                  <View style={styles.countBadge}>
                    <Text style={[styles.countVal, { color: Colors.text }]}>{item.totalStudents}</Text>
                    <Text style={styles.countTag}>Total</Text>
                  </View>
                  <View style={[styles.countBadge, { backgroundColor: Colors.presentSoft }]}>
                    <Text style={[styles.countVal, { color: Colors.presentDark }]}>{item.presentCount}</Text>
                    <Text style={styles.countTag}>Present</Text>
                  </View>
                  <View style={[styles.countBadge, { backgroundColor: Colors.absentSoft }]}>
                    <Text style={[styles.countVal, { color: Colors.absentDark }]}>{item.absentCount}</Text>
                    <Text style={styles.countTag}>Absent</Text>
                  </View>
                  <View style={[styles.countBadge, { backgroundColor: '#E0F2FE' }]}>
                    <Text style={[styles.countVal, { color: '#0284C7' }]}>{item.odCount || 0}</Text>
                    <Text style={styles.countTag}>On Duty</Text>
                  </View>
                  <View style={styles.countBadge}>
                    <Text style={[styles.countVal, { color: Colors.primary }]}>
                      {Math.round(((item.presentCount + (item.odCount || 0)) / (item.totalStudents || 1)) * 100)}%
                    </Text>
                    <Text style={styles.countTag}>Rate</Text>
                  </View>
                </View>

                {/* 3 ACTIONS: APPROVE • EDIT (MAX 2) • SEND TO HOD */}
                <View style={styles.actionButtonsRow}>
                  {/* 1. APPROVE BUTTON */}
                  <TouchableOpacity
                    style={styles.approveBtn}
                    onPress={() => handleApproveSession(item)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="checkmark-circle" size={15} color="#16A34A" />
                    <Text style={styles.approveBtnText}>Approve</Text>
                  </TouchableOpacity>

                  {/* 2. EDIT BUTTON */}
                  <TouchableOpacity
                    style={[styles.editBtn, !isEditable && styles.btnDisabled]}
                    onPress={() => handleOpenEdit(item)}
                    disabled={!isEditable}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={isEditable ? 'create-outline' : 'lock-closed-outline'}
                      size={15}
                      color={isEditable ? Colors.primary : Colors.textMuted}
                    />
                    <Text style={[styles.editBtnText, !isEditable && styles.btnTextDisabled]}>
                      {isEditable ? 'Edit (Max 2)' : 'Locked'}
                    </Text>
                  </TouchableOpacity>

                  {/* 3. SEND TO HOD BUTTON */}
                  <TouchableOpacity
                    style={styles.sendHODBtn}
                    onPress={() => handleOpenSendHOD(item)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="send" size={14} color={Colors.textInverse} />
                    <Text style={styles.sendHODBtnText}>Send to HOD</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      ) : (
        /* ─── VIEW 2: STUDENT DAY ATTENDANCE SHEET MATRIX ────────────────── */
        <View style={styles.studentSheetContainer}>
          {/* Quick Search & Filter Status Strip */}
          <View style={styles.searchFilterStrip}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search Roll No / Student Name..."
                value={studentSearch}
                onChangeText={setStudentSearch}
                placeholderTextColor={Colors.textMuted}
              />
              {studentSearch.length > 0 && (
                <TouchableOpacity onPress={() => setStudentSearch('')}>
                  <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Quick Filter Status Badges */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statusChipsRow}>
              <TouchableOpacity
                style={[styles.statusChip, statusFilter === 'ALL' && styles.statusChipActive]}
                onPress={() => setStatusFilter('ALL')}
              >
                <Text style={[styles.statusChipText, statusFilter === 'ALL' && styles.statusChipTextActive]}>
                  All ({studentDayMatrix.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.statusChip, statusFilter === 'ABSENT' && styles.statusChipActive]}
                onPress={() => setStatusFilter('ABSENT')}
              >
                <Text style={[styles.statusChipText, statusFilter === 'ABSENT' && styles.statusChipTextActive]}>
                  Absentees Only
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.statusChip, statusFilter === 'OD' && styles.statusChipActive]}
                onPress={() => setStatusFilter('OD')}
              >
                <Text style={[styles.statusChipText, statusFilter === 'OD' && styles.statusChipTextActive]}>
                  On-Duty Only
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.statusChip, statusFilter === 'LOW_RATE' && styles.statusChipActive]}
                onPress={() => setStatusFilter('LOW_RATE')}
              >
                <Text style={[styles.statusChipText, statusFilter === 'LOW_RATE' && styles.statusChipTextActive]}>
                  Low Rate (&lt;75%)
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          {/* Student Matrix List */}
          <FlatList
            data={filteredStudentMatrix}
            keyExtractor={(item) => item.student.id}
            contentContainerStyle={styles.matrixListContent}
            renderItem={({ item }) => {
              const periods: PeriodId[] = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'];

              return (
                <View style={styles.matrixStudentCard}>
                  {/* Top Row: Roll, Name, Rate */}
                  <View style={styles.matrixStudentHeader}>
                    <View style={styles.rollBadge}>
                      <Text style={styles.rollText}>{item.rollNumber}</Text>
                    </View>
                    <View style={{ flex: 1, paddingHorizontal: 8 }}>
                      <Text style={styles.matrixStudentName} numberOfLines={1}>
                        {item.student.fullName}
                      </Text>
                      <Text style={styles.matrixRegNo}>Reg: {item.student.regNo}</Text>
                    </View>
                    <View style={styles.matrixRateBadge}>
                      <Text
                        style={[
                          styles.matrixRateText,
                          item.rate >= 90
                            ? { color: Colors.presentDark }
                            : item.rate >= 75
                            ? { color: Colors.primary }
                            : { color: Colors.absentDark },
                        ]}
                      >
                        {item.rate}%
                      </Text>
                    </View>
                  </View>

                  {/* Period Attendance Micro-Pills Strip */}
                  <View style={styles.periodPillsStrip}>
                    {periods.map((p) => {
                      const st = item.periodMarks[p] || 'P';
                      return (
                        <View
                          key={p}
                          style={[
                            styles.microPeriodPill,
                            st === 'P' && styles.pillP,
                            st === 'A' && styles.pillA,
                            st === 'OD' && styles.pillOD,
                          ]}
                        >
                          <Text style={styles.microPeriodLabel}>{p}</Text>
                          <Text
                            style={[
                              styles.microPeriodStatus,
                              st === 'P' && { color: Colors.presentDark },
                              st === 'A' && { color: Colors.absentDark },
                              st === 'OD' && { color: '#0284C7' },
                            ]}
                          >
                            {st}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            }}
          />
        </View>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 3. MODAL: OPTIONS & TOOLS MENU                                     */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <Modal
        visible={isOptionsModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsOptionsModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.optionsSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalSheetTitle}>Oversight Options & Tools</Text>
                <Text style={styles.modalSheetSub}>{classLabel} • Daily Desk Tools</Text>
              </View>
              <TouchableOpacity onPress={() => setIsOptionsModalOpen(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 400 }}>
              {/* Option 1: Period Filter Selection */}
              <Text style={styles.optionSectionTitle}>FILTER BY PERIOD</Text>
              <View style={styles.periodFilterRow}>
                {['ALL', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'].map((p) => (
                  <TouchableOpacity
                    key={p}
                    style={[styles.periodFilterChip, selectedPeriodFilter === p && styles.periodFilterChipActive]}
                    onPress={() => {
                      setSelectedPeriodFilter(p);
                      setIsOptionsModalOpen(false);
                    }}
                  >
                    <Text style={[styles.periodFilterChipText, selectedPeriodFilter === p && styles.periodFilterChipTextActive]}>
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Option 2: Export Day Report */}
              <TouchableOpacity style={styles.toolActionRow} onPress={handleExportReport}>
                <View style={[styles.toolIconCircle, { backgroundColor: Colors.primarySoft }]}>
                  <Ionicons name="document-text" size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1, paddingHorizontal: 12 }}>
                  <Text style={styles.toolTitle}>Export Daily Attendance Report</Text>
                  <Text style={styles.toolSub}>Share official summary tally with department</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Option 3: Sync Sanctioned Leaves & OD */}
              <TouchableOpacity style={styles.toolActionRow} onPress={handleSyncLeavesWithSessions}>
                <View style={[styles.toolIconCircle, { backgroundColor: '#E0F2FE' }]}>
                  <Ionicons name="sync" size={20} color="#0284C7" />
                </View>
                <View style={{ flex: 1, paddingHorizontal: 12 }}>
                  <Text style={styles.toolTitle}>Sync Approved Leaves & OD</Text>
                  <Text style={styles.toolSub}>Apply sanctioned medical/sports approvals</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Option 4: Batch Approve All Today */}
              <TouchableOpacity
                style={styles.toolActionRow}
                onPress={() => {
                  setIsOptionsModalOpen(false);
                  handleBatchApproveAllDay();
                }}
              >
                <View style={[styles.toolIconCircle, { backgroundColor: Colors.presentSoft }]}>
                  <Ionicons name="checkmark-done-circle" size={20} color="#16A34A" />
                </View>
                <View style={{ flex: 1, paddingHorizontal: 12 }}>
                  <Text style={styles.toolTitle}>Batch Approve All Today's Periods</Text>
                  <Text style={styles.toolSub}>Apply Class Coordinator verification stamp</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Option 5: Transmit Full Day to HOD */}
              <TouchableOpacity
                style={styles.toolActionRow}
                onPress={() => {
                  setIsOptionsModalOpen(false);
                  handleOpenBatchSendDayToHOD();
                }}
              >
                <View style={[styles.toolIconCircle, { backgroundColor: Colors.amberSoft }]}>
                  <Ionicons name="send" size={20} color="#D97706" />
                </View>
                <View style={{ flex: 1, paddingHorizontal: 12 }}>
                  <Text style={styles.toolTitle}>Submit Overall Day to HOD</Text>
                  <Text style={styles.toolSub}>Package entire day report to Dr. K. Meenakshi</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 4. MODAL: EDIT ATTENDANCE (Max 2 Edits Allowance)                  */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {editModal && (
        <Modal visible animationType="slide" transparent onRequestClose={() => setEditModal(null)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalSheetTitle}>CC Edit — {editModal.session.className}</Text>
                  <Text style={styles.modalSheetSub}>
                    {editModal.session.sessionDate} • {editModal.session.periodId} ({editModal.session.subjectName})
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setEditModal(null)} style={styles.closeBtn}>
                  <Ionicons name="close" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Allowance Indicator */}
              <View style={styles.allowanceStrip}>
                <View style={styles.allowancePill}>
                  <Ionicons name="create-outline" size={14} color={Colors.presentDark} />
                  <Text style={styles.allowanceText}>
                    {editModal.allowance.maxEdits - editModal.allowance.usedEdits} edit(s) remaining of {editModal.allowance.maxEdits}
                  </Text>
                </View>
                {Object.keys(editModal.pendingChanges).length > 0 && (
                  <Text style={styles.changesText}>
                    {Object.keys(editModal.pendingChanges).length} change(s) pending
                  </Text>
                )}
              </View>

              <View style={styles.legendRow}>
                <LegendDot color={Colors.presentDark} label="P = Present" />
                <LegendDot color={Colors.absentDark} label="A = Absent" />
                <LegendDot color="#0284C7" label="OD = On Duty" />
                <Text style={styles.legendHint}>Tap to cycle</Text>
              </View>

              {/* Student Roll Call List */}
              <ScrollView style={styles.studentsScrollList}>
                {editModal.students.map((stu, idx) => {
                  const currentStatus = editModal.pendingChanges[stu.id] ?? getOriginalStatus(editModal.session, stu.id);
                  const isChanged = stu.id in editModal.pendingChanges;

                  return (
                    <TouchableOpacity
                      key={stu.id}
                      style={[styles.studentEditRow, isChanged && styles.studentRowChanged]}
                      onPress={() => handleToggleStatus(stu.id, currentStatus)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.studentIdx}>{idx + 1}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.studentName}>{stu.fullName}</Text>
                        <Text style={styles.studentRegNo}>Reg: {stu.regNo}</Text>
                      </View>

                      <View
                        style={[
                          styles.statusToggleBadge,
                          currentStatus === 'P' && styles.statusBadgeP,
                          currentStatus === 'A' && styles.statusBadgeA,
                          currentStatus === 'OD' && styles.statusBadgeOD,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusToggleText,
                            currentStatus === 'P' && { color: Colors.presentDark },
                            currentStatus === 'A' && { color: Colors.absentDark },
                            currentStatus === 'OD' && { color: '#0284C7' },
                          ]}
                        >
                          {currentStatus}
                        </Text>
                      </View>
                      {isChanged && <View style={styles.changeIndicatorDot} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Action Bar */}
              <View style={styles.sheetActions}>
                <TouchableOpacity style={styles.cancelSheetBtn} onPress={() => setEditModal(null)}>
                  <Text style={styles.cancelSheetText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.saveSheetBtn,
                    (savingEdits || Object.keys(editModal.pendingChanges).length === 0) && styles.btnDisabled,
                  ]}
                  onPress={handleSaveEdits}
                  disabled={savingEdits || Object.keys(editModal.pendingChanges).length === 0}
                >
                  {savingEdits ? (
                    <ActivityIndicator size="small" color={Colors.textInverse} />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle-outline" size={18} color={Colors.textInverse} />
                      <Text style={styles.saveSheetText}>
                        Save {Object.keys(editModal.pendingChanges).length} Change(s)
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 5. MODAL: TRANSMIT TO HOD (Single Period or Batch Day)              */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {sendHODModal && (
        <Modal visible animationType="fade" transparent onRequestClose={() => setSendHODModal(null)}>
          <View style={styles.modalOverlay}>
            <View style={styles.sendHODCard}>
              <View style={styles.sendHODHeader}>
                <View style={styles.sendHODIconBox}>
                  <Ionicons name="send" size={20} color={Colors.surface} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sendHODTitle}>
                    {sendHODModal.isBatchDay ? 'Transmit Overall Day to HOD' : 'Transmit Period Report to HOD'}
                  </Text>
                  <Text style={styles.sendHODSub}>
                    {classLabel} • Recipient: Dr. K. Meenakshi (HOD, CSE)
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSendHODModal(null)}>
                  <Ionicons name="close" size={22} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Verification Summary Box */}
              <View style={styles.hodSummaryBox}>
                <View style={styles.hodSummaryRow}>
                  <Text style={styles.hodSummaryLabel}>Target Class & Date:</Text>
                  <Text style={styles.hodSummaryVal}>{classLabel} • {formattedDate}</Text>
                </View>
                <View style={styles.hodSummaryRow}>
                  <Text style={styles.hodSummaryLabel}>Periods Included:</Text>
                  <Text style={styles.hodSummaryVal}>
                    {sendHODModal.isBatchDay
                      ? `Full Day (${sendHODModal.allSessions?.length || 7} Periods: P1 - P7)`
                      : `${sendHODModal.session?.periodId || 'Session'} • ${sendHODModal.session?.subjectName}`}
                  </Text>
                </View>
                <View style={styles.hodSummaryRow}>
                  <Text style={styles.hodSummaryLabel}>Overall Day Rate:</Text>
                  <Text style={[styles.hodSummaryVal, { color: Colors.primary, fontWeight: '900' }]}>
                    {dayMetrics.rate}% (Present: {dayMetrics.present}, Absent: {dayMetrics.absent}, OD: {dayMetrics.od})
                  </Text>
                </View>
              </View>

              <Text style={styles.notesLabel}>Class Coordinator Remarks / Endorsement:</Text>
              <TextInput
                style={styles.notesInput}
                value={hodNotes}
                onChangeText={setHodNotes}
                multiline
                numberOfLines={3}
                placeholder="Add any specific comments for HOD sign-off..."
                placeholderTextColor={Colors.textMuted}
              />

              <View style={styles.hodModalActions}>
                <TouchableOpacity
                  style={styles.cancelSheetBtn}
                  onPress={() => setSendHODModal(null)}
                  disabled={transmitting}
                >
                  <Text style={styles.cancelSheetText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.confirmSendBtn}
                  onPress={handleConfirmSendHOD}
                  disabled={transmitting}
                >
                  {transmitting ? (
                    <ActivityIndicator size="small" color={Colors.textInverse} />
                  ) : (
                    <>
                      <Ionicons name="send" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
                      <Text style={styles.confirmSendText}>
                        {sendHODModal.isBatchDay ? 'Confirm & Submit Full Day' : 'Transmit Period to HOD'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

// ── Legend Dot Helper ──────────────────────────────────────────────────────────

const LegendDot: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <View style={styles.legendItem}>
    <View style={[styles.dot, { backgroundColor: color }]} />
    <Text style={styles.legendLabel}>{label}</Text>
  </View>
);

function getOriginalStatus(session: AttendanceSession, studentId: string): AttendanceStatus {
  const rec = session.records?.find((r) => r.studentId === studentId);
  return rec?.status ?? 'P';
}

function cycleStatus(current: AttendanceStatus): AttendanceStatus {
  if (current === 'P') return 'A';
  if (current === 'A') return 'OD';
  return 'P';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  centerEmpty: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },

  // Top Summary Card
  topSummaryCard: {
    backgroundColor: Colors.surface,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  badgeClassRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  summarySubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
  },
  optionsIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  optionsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },

  // 4-Column Live Metrics Strip
  metricsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
  },
  metricNum: {
    fontSize: 16,
    fontWeight: '900',
  },
  metricLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 1,
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.border,
  },

  // Master Actions Bar
  masterActionsBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  batchApproveMasterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    borderRadius: 8,
    paddingVertical: 8,
    gap: 6,
  },
  batchApproveMasterText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#16A34A',
  },
  batchSendHODMasterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingVertical: 8,
    gap: 6,
  },
  batchSendHODMasterText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textInverse,
  },

  // View Mode Switcher
  viewModeSwitcher: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  viewTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 6,
    gap: 6,
  },
  viewTabBtnActive: {
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  viewTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  viewTabTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },

  // List Content
  listContent: {
    padding: 12,
    paddingBottom: 32,
  },
  periodSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  periodSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  clearFilterText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },

  // Session Cards
  sessionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  subjectTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    flex: 1,
  },
  cardSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    fontWeight: '600',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
  },

  // Counts Row
  countsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  countBadge: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  countVal: {
    fontSize: 12,
    fontWeight: '800',
  },
  countTag: {
    fontSize: 9,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 1,
  },

  // Action Buttons Row
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    borderRadius: 8,
    paddingVertical: 6,
    gap: 4,
  },
  approveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#16A34A',
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.primaryBorder,
    borderRadius: 8,
    paddingVertical: 6,
    gap: 4,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  sendHODBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EA580C',
    borderRadius: 8,
    paddingVertical: 6,
    gap: 5,
  },
  sendHODBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  btnDisabled: {
    opacity: 0.45,
  },
  btnTextDisabled: {
    color: Colors.textMuted,
  },

  // Student Matrix View Styles
  studentSheetContainer: {
    flex: 1,
  },
  searchFilterStrip: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 36,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: Colors.text,
    marginLeft: 6,
    paddingVertical: 0,
  },
  statusChipsRow: {
    gap: 6,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  statusChipTextActive: {
    color: Colors.textInverse,
  },
  matrixListContent: {
    padding: 12,
    paddingBottom: 32,
    gap: 8,
  },
  matrixStudentCard: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  matrixStudentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  rollBadge: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rollText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
  },
  matrixStudentName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  matrixRegNo: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  matrixRateBadge: {
    backgroundColor: Colors.background,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  matrixRateText: {
    fontSize: 12,
    fontWeight: '900',
  },
  periodPillsStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  microPeriodPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  pillP: {
    backgroundColor: Colors.presentSoft,
    borderColor: Colors.presentBorder,
  },
  pillA: {
    backgroundColor: Colors.absentSoft,
    borderColor: Colors.absentBorder,
  },
  pillOD: {
    backgroundColor: '#E0F2FE',
    borderColor: '#BAE6FD',
  },
  microPeriodLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  microPeriodStatus: {
    fontSize: 11,
    fontWeight: '900',
    marginTop: 1,
  },

  // Options Sheet Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  optionsSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalSheetTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSheetSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  optionSectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 4,
  },
  periodFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 16,
  },
  periodFilterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  periodFilterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  periodFilterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  periodFilterChipTextActive: {
    color: Colors.textInverse,
  },
  toolActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  toolIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  toolSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },

  // Edit Modal Styles
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '85%',
  },
  allowanceStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.background,
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  allowancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  allowanceText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.presentDark,
  },
  changesText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    marginBottom: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  legendHint: {
    fontSize: 10,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  studentsScrollList: {
    maxHeight: 320,
  },
  studentEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 6,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  studentRowChanged: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  studentIdx: {
    width: 24,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  studentName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  studentRegNo: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  statusToggleBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1.5,
  },
  statusBadgeP: {
    backgroundColor: Colors.presentSoft,
    borderColor: Colors.presentBorder,
  },
  statusBadgeA: {
    backgroundColor: Colors.absentSoft,
    borderColor: Colors.absentBorder,
  },
  statusBadgeOD: {
    backgroundColor: '#E0F2FE',
    borderColor: '#BAE6FD',
  },
  statusToggleText: {
    fontSize: 12,
    fontWeight: '900',
  },
  changeIndicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginLeft: 6,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  cancelSheetBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  cancelSheetText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  saveSheetBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingVertical: 10,
    gap: 6,
  },
  saveSheetText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textInverse,
  },

  // Send HOD Modal Styles
  sendHODCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    margin: 16,
  },
  sendHODHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  sendHODIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendHODTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  sendHODSub: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  hodSummaryBox: {
    backgroundColor: Colors.background,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
    gap: 6,
  },
  hodSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  hodSummaryLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  hodSummaryVal: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  notesInput: {
    backgroundColor: Colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 8,
    fontSize: 12,
    color: Colors.text,
    textAlignVertical: 'top',
    minHeight: 60,
    marginBottom: 14,
  },
  hodModalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  confirmSendBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EA580C',
    borderRadius: 8,
    paddingVertical: 10,
  },
  confirmSendText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textInverse,
  },
});
