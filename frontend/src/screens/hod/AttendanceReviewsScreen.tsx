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
import { AttendanceSession, AttendanceRecord, AttendanceStatus } from '../../types/attendance';
import { mockHODService } from '../../services/mock/mockHODService';
import { AttendanceStorage } from '../../services/attendanceStorage';
import { hodApi } from '../../services/api/hodApi';
import { isBackendEnabled } from '../../services/api/client';

export const AttendanceReviewsScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const departmentId = currentUser?.departmentId || 'dept-cse';
  const hodStaffId = currentUser?.staffId || 'HOD001';
  const hodName = currentUser?.fullName || 'Dr. K. Meenakshi';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [filter, setFilter] = useState<'PENDING' | 'ACCEPTED' | 'REJECTED' | 'ALL'>('PENDING');

  // Detail Modal state
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [sessionStudents, setSessionStudents] = useState<any[]>([]);

  // Reject Modal state
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [sessionToReject, setSessionToReject] = useState<AttendanceSession | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionInProgress, setActionInProgress] = useState(false);

  // Edit Modal state (within permitted window)
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [sessionToEdit, setSessionToEdit] = useState<AttendanceSession | null>(null);
  const [editableRecords, setEditableRecords] = useState<AttendanceRecord[]>([]);
  const [editReason, setEditReason] = useState('');

  const loadSessions = useCallback(async () => {
    try {
      const data = await mockHODService.getDepartmentSessions(departmentId);
      setSessions(data);
    } catch (e) {
      console.error('Failed to load department sessions', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [departmentId]);

  useEffect(() => {
    loadSessions();
    const unsub = mockHODService.subscribe(() => {
      loadSessions();
    });
    return unsub;
  }, [loadSessions]);

  const onRefresh = () => {
    setRefreshing(true);
    loadSessions();
  };

  // Filter sessions
  const filteredSessions = sessions.filter((s) => {
    if (filter === 'ALL') return true;
    if (filter === 'PENDING') {
      return s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED';
    }
    if (filter === 'ACCEPTED') {
      return s.academicStatus === 'ACCEPTED' || s.academicStatus === 'FINAL';
    }
    if (filter === 'REJECTED') {
      return s.academicStatus === 'REJECTED';
    }
    return true;
  });

  const pendingCount = sessions.filter(
    (s) => s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED'
  ).length;
  const acceptedCount = sessions.filter(
    (s) => s.academicStatus === 'ACCEPTED' || s.academicStatus === 'FINAL'
  ).length;
  const rejectedCount = sessions.filter((s) => s.academicStatus === 'REJECTED').length;

  // Handle Accept
  const handleAccept = async (session: AttendanceSession) => {
    Alert.alert(
      'Approve Attendance Submission',
      `Confirm approval of ${session.className || 'Session'} • ${session.subjectName || session.subjectCode} (${session.periodId})?\n\nPresent: ${session.presentCount} • Absent: ${session.absentCount} • OD: ${session.odCount}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve Submission',
          style: 'default',
          onPress: async () => {
            try {
              setActionInProgress(true);
              if (isBackendEnabled()) {
                await hodApi.acceptSession(session.id);
              } else {
                await mockHODService.acceptSession(session.id, hodStaffId, hodName);
              }
              Alert.alert('Approved', `Attendance session for ${session.className} has been approved.`);
              loadSessions();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to approve attendance.');
            } finally {
              setActionInProgress(false);
            }
          },
        },
      ]
    );
  };

  // Open Reject Modal
  const openRejectModal = (session: AttendanceSession) => {
    setSessionToReject(session);
    setRejectionReason('');
    setRejectModalVisible(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectionReason.trim()) {
      Alert.alert('Validation Error', 'A mandatory rejection reason must be provided to the faculty.');
      return;
    }
    if (!sessionToReject) return;

    try {
      setActionInProgress(true);
      if (isBackendEnabled()) {
        await hodApi.rejectSession(sessionToReject.id, rejectionReason);
      } else {
        await mockHODService.rejectSession(sessionToReject.id, rejectionReason, hodStaffId, hodName);
      }
      setRejectModalVisible(false);
      Alert.alert(
        'Submission Rejected',
        `Attendance submission was marked as REJECTED with feedback sent to ${sessionToReject.facultyName}.`
      );
      loadSessions();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to reject attendance.');
    } finally {
      setActionInProgress(false);
    }
  };

  // Open Inspection Details Modal
  const handleOpenDetails = async (session: AttendanceSession) => {
    setSelectedSession(session);
    setDetailModalVisible(true);

    // Fetch students list for this section
    try {
      const studs = await AttendanceStorage.getStudentsForSection(
        session.departmentId || departmentId,
        session.year,
        session.section
      );
      setSessionStudents(studs);
    } catch {
      setSessionStudents([]);
    }
  };

  // Open HOD Edit Modal (Within Permitted Window)
  const handleOpenEdit = async (session: AttendanceSession) => {
    const windowCheck = mockHODService.canHODEditSession(session);
    if (!windowCheck.canEdit) {
      Alert.alert('Edit Window Locked', windowCheck.reason || 'This session is locked and cannot be edited.');
      return;
    }

    setSessionToEdit(session);
    setEditReason('');

    // Fetch students to populate editable records
    try {
      const studs = await AttendanceStorage.getStudentsForSection(
        session.departmentId || departmentId,
        session.year,
        session.section
      );

      // If existing records exist on the session, map them; otherwise synthesize from students
      const mappedRecords: AttendanceRecord[] = (session.records && session.records.length > 0)
        ? JSON.parse(JSON.stringify(session.records))
        : studs.map((s, idx) => ({
            id: `rec-${session.id}-${s.id}`,
            sessionId: session.id,
            studentId: s.id,
            status: idx < session.presentCount ? 'P' : 'A',
            markedAt: new Date().toISOString(),
          }));

      setSessionStudents(studs);
      setEditableRecords(mappedRecords);
      setEditModalVisible(true);
    } catch (e) {
      Alert.alert('Error', 'Failed to prepare session records for editing.');
    }
  };

  const toggleStudentStatus = (studentId: string) => {
    setEditableRecords((prev) =>
      prev.map((rec) => {
        if (rec.studentId === studentId) {
          const nextStatus: AttendanceStatus =
            rec.status === 'P' ? 'A' : rec.status === 'A' ? 'OD' : 'P';
          return { ...rec, status: nextStatus };
        }
        return rec;
      })
    );
  };

  const handleSaveEdit = async () => {
    if (!sessionToEdit) return;

    try {
      setActionInProgress(true);
      await mockHODService.editSessionAttendance(
        sessionToEdit.id,
        editableRecords,
        editReason.trim() || 'HOD administrative attendance adjustment',
        hodStaffId,
        hodName
      );
      setEditModalVisible(false);
      Alert.alert('Session Updated', 'Attendance adjustments saved and recorded in department audit log.');
      loadSessions();
    } catch (err: any) {
      Alert.alert('Edit Failed', err.message || 'Could not update session.');
    } finally {
      setActionInProgress(false);
    }
  };

  // Editable tally counts
  const editPresentCount = editableRecords.filter((r) => r.status === 'P').length;
  const editAbsentCount = editableRecords.filter((r) => r.status === 'A').length;
  const editODCount = editableRecords.filter((r) => r.status === 'OD').length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Attendance Reviews</Text>
        <Text style={styles.subtitle}>
          Sign off on submitted session roll calls before permanent records lock
        </Text>

        {/* Filter Tabs */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterBtn, filter === 'PENDING' && styles.filterBtnActive]}
            onPress={() => setFilter('PENDING')}
          >
            <Text style={[styles.filterText, filter === 'PENDING' && styles.filterTextActive]}>
              Pending ({pendingCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterBtn, filter === 'ACCEPTED' && styles.filterBtnActive]}
            onPress={() => setFilter('ACCEPTED')}
          >
            <Text style={[styles.filterText, filter === 'ACCEPTED' && styles.filterTextActive]}>
              Approved ({acceptedCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterBtn, filter === 'REJECTED' && styles.filterBtnActive]}
            onPress={() => setFilter('REJECTED')}
          >
            <Text style={[styles.filterText, filter === 'REJECTED' && styles.filterTextActive]}>
              Rejected ({rejectedCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterBtn, filter === 'ALL' && styles.filterBtnActive]}
            onPress={() => setFilter('ALL')}
          >
            <Text style={[styles.filterText, filter === 'ALL' && styles.filterTextActive]}>
              All ({sessions.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching roll call submissions...</Text>
        </View>
      ) : filteredSessions.length === 0 ? (
        <EmptyState
          icon="checkmark-done-circle-outline"
          iconColor={Colors.presentDark}
          title={
            filter === 'PENDING'
              ? 'All Reviews Completed'
              : filter === 'REJECTED'
              ? 'No Rejected Sessions'
              : 'No Sessions Found'
          }
          description={
            filter === 'PENDING'
              ? 'There are currently no outstanding session roll calls awaiting HOD sign-off for today.'
              : 'All records for this category are up to date.'
          }
        />
      ) : (
        <View style={styles.list}>
          {filteredSessions.map((item) => {
            const windowCheck = mockHODService.canHODEditSession(item);
            const isPending = item.academicStatus === 'SUBMITTED' || item.academicStatus === 'RESUBMITTED';
            const isRejected = item.academicStatus === 'REJECTED';
            const isAccepted = item.academicStatus === 'ACCEPTED' || item.academicStatus === 'FINAL';

            return (
              <View key={item.id} style={styles.card}>
                {/* Top: Class & Status Badges */}
                <View style={styles.cardTop}>
                  <View style={styles.cardTitleWrap}>
                    <Text style={styles.classTitle}>{item.className || `${item.departmentName} Year ${item.year}-${item.section}`}</Text>
                    <Text style={styles.subjectText}>{item.subjectName || item.subjectCode || 'Lecture Session'}</Text>
                  </View>

                  <View style={styles.badgesWrap}>
                    {item.academicStatus === 'RESUBMITTED' && (
                      <Badge label="RESUBMITTED" variant="warning" size="sm" />
                    )}
                    {item.academicStatus === 'SUBMITTED' && (
                      <Badge label="AWAITING HOD" variant="warning" size="sm" />
                    )}
                    {item.academicStatus === 'ACCEPTED' && (
                      <Badge label="APPROVED" variant="success" size="sm" />
                    )}
                    {item.academicStatus === 'FINAL' && (
                      <Badge label="FINAL LOCKED" variant="neutral" size="sm" />
                    )}
                    {item.academicStatus === 'REJECTED' && (
                      <Badge label="REJECTED" variant="error" size="sm" />
                    )}

                    {/* Window Status Badge */}
                    <View
                      style={[
                        styles.windowPill,
                        windowCheck.canEdit ? styles.windowPillOpen : styles.windowPillLocked,
                      ]}
                    >
                      <Ionicons
                        name={windowCheck.canEdit ? 'time-outline' : 'lock-closed-outline'}
                        size={11}
                        color={windowCheck.canEdit ? Colors.primaryDark : Colors.textMuted}
                      />
                      <Text
                        style={[
                          styles.windowPillText,
                          windowCheck.canEdit ? styles.windowPillTextOpen : styles.windowPillTextLocked,
                        ]}
                      >
                        {windowCheck.windowLabel}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Faculty & Period Metadata */}
                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Ionicons name="person-outline" size={13} color={Colors.textMuted} />
                    <Text style={styles.metaText}>
                      Faculty: <Text style={styles.metaBold}>{item.facultyName || 'Staff'}</Text>
                      {item.isSubstitute && (
                        <Text style={{ color: Colors.purple, fontWeight: '700' }}> (Substitute)</Text>
                      )}
                    </Text>
                  </View>

                  <View style={styles.metaItem}>
                    <Ionicons name="time-outline" size={13} color={Colors.textMuted} />
                    <Text style={styles.metaText}>{item.periodId ? `${item.periodId} • ` : ''}{item.timeSlot || 'Scheduled Slot'}</Text>
                  </View>
                </View>

                {item.regularFacultyName && item.regularFacultyName !== item.facultyName && (
                  <Text style={styles.substituteNote}>
                    Regular Faculty: {item.regularFacultyName} (Covered by relief substitute)
                  </Text>
                )}

                {/* Rejection Reason Notice (if rejected) */}
                {isRejected && item.rejectionReason && (
                  <View style={styles.rejectionBox}>
                    <Ionicons name="alert-circle" size={16} color={Colors.absentDark} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rejectionTitle}>Feedback to Faculty:</Text>
                      <Text style={styles.rejectionText}>{item.rejectionReason}</Text>
                    </View>
                  </View>
                )}

                {/* Tallies Stats Bar */}
                <View style={styles.statsBar}>
                  <View style={styles.statChip}>
                    <Text style={[styles.statValue, { color: Colors.presentDark }]}>{item.presentCount}</Text>
                    <Text style={styles.statLabel}>Present</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statChip}>
                    <Text style={[styles.statValue, { color: Colors.absentDark }]}>{item.absentCount}</Text>
                    <Text style={styles.statLabel}>Absent</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statChip}>
                    <Text style={[styles.statValue, { color: Colors.amber }]}>{item.odCount}</Text>
                    <Text style={styles.statLabel}>On Duty</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statChip}>
                    <Text style={[styles.statValue, { color: Colors.text }]}>{item.totalStudents || 45}</Text>
                    <Text style={styles.statLabel}>Total</Text>
                  </View>
                </View>

                {/* Actions Bar */}
                <View style={styles.actionRow}>
                  {isPending && (
                    <>
                      <TouchableOpacity
                        style={styles.approveBtn}
                        onPress={() => handleAccept(item)}
                        activeOpacity={0.8}
                        disabled={actionInProgress}
                      >
                        <Ionicons name="checkmark-circle" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
                        <Text style={styles.approveBtnText}>Approve</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.rejectBtn}
                        onPress={() => openRejectModal(item)}
                        activeOpacity={0.8}
                        disabled={actionInProgress}
                      >
                        <Ionicons name="close-circle" size={16} color={Colors.absentDark} style={{ marginRight: 4 }} />
                        <Text style={styles.rejectBtnText}>Reject</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {windowCheck.canEdit && (
                    <TouchableOpacity
                      style={styles.editBtn}
                      onPress={() => handleOpenEdit(item)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="pencil" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
                      <Text style={styles.editBtnText}>Edit</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.detailBtn}
                    onPress={() => handleOpenDetails(item)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.detailBtnText}>View Roster</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 1. STUDENT ROSTER INSPECTION MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={detailModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Roster Inspection</Text>
                <Text style={styles.modalSub}>
                  {selectedSession?.className} • {selectedSession?.subjectName || selectedSession?.subjectCode}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setDetailModalVisible(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }}>
              {sessionStudents.length === 0 ? (
                <Text style={{ textAlign: 'center', padding: 20, color: Colors.textMuted }}>
                  Loading enrolled students...
                </Text>
              ) : (
                sessionStudents.map((stud, idx) => {
                  const isPresent = idx < (selectedSession?.presentCount || 40);
                  const isOD = !isPresent && idx === (selectedSession?.presentCount || 40);
                  const status = isPresent ? 'P' : isOD ? 'OD' : 'A';

                  return (
                    <View key={stud.id || idx} style={styles.studentRow}>
                      <View style={styles.rollBox}>
                        <Text style={styles.rollNumber}>{stud.regNo.slice(-3)}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.studentName}>{stud.fullName}</Text>
                        <Text style={styles.studentReg}>{stud.regNo}</Text>
                      </View>
                      <Badge
                        label={status === 'P' ? 'Present' : status === 'OD' ? 'On Duty' : 'Absent'}
                        variant={status === 'P' ? 'success' : status === 'OD' ? 'warning' : 'error'}
                        size="sm"
                      />
                    </View>
                  );
                })
              )}
            </ScrollView>

            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setDetailModalVisible(false)}>
              <Text style={styles.modalCloseBtnText}>Close Roster</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* 2. MANDATORY REJECTION MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={rejectModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: Colors.absentDark }]}>Reject Attendance</Text>
                <Text style={styles.modalSub}>
                  {sessionToReject?.className} • {sessionToReject?.subjectName}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setRejectModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>
              Rejection Feedback to Faculty <Text style={{ color: Colors.absentDark }}>*</Text>
            </Text>
            <TextInput
              style={styles.textArea}
              placeholder="State reason (e.g. discrepancy in roll number 14 OD certificate, incorrect section code, etc.)"
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={4}
              value={rejectionReason}
              onChangeText={setRejectionReason}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setRejectModalVisible(false)}
                disabled={actionInProgress}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalConfirmRejectBtn, !rejectionReason.trim() && { opacity: 0.5 }]}
                onPress={handleConfirmReject}
                disabled={!rejectionReason.trim() || actionInProgress}
              >
                <Text style={styles.modalConfirmRejectBtnText}>
                  {actionInProgress ? 'Sending...' : 'Confirm Rejection'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* 3. HOD ATTENDANCE EDIT MODAL (Within Permitted Window) */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={editModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>HOD Attendance Adjustment</Text>
                <Text style={styles.modalSub}>
                  {sessionToEdit?.className} • Tap status badge to cycle P ➔ A ➔ OD
                </Text>
              </View>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {/* Live Tally Bar */}
            <View style={styles.editTallyBar}>
              <Text style={[styles.editTallyText, { color: Colors.presentDark }]}>P: {editPresentCount}</Text>
              <Text style={[styles.editTallyText, { color: Colors.absentDark }]}>A: {editAbsentCount}</Text>
              <Text style={[styles.editTallyText, { color: Colors.amber }]}>OD: {editODCount}</Text>
              <Text style={[styles.editTallyText, { color: Colors.textMuted }]}>Total: {editableRecords.length}</Text>
            </View>

            <ScrollView style={{ maxHeight: 280, marginVertical: 8 }}>
              {sessionStudents.map((stud) => {
                const rec = editableRecords.find((r) => r.studentId === stud.id);
                const status = rec?.status || 'P';

                return (
                  <View key={stud.id} style={styles.studentEditRow}>
                    <Text style={styles.rollNumber}>{stud.regNo.slice(-3)}</Text>
                    <Text style={styles.studentName} numberOfLines={1}>{stud.fullName}</Text>
                    <TouchableOpacity
                      style={[
                        styles.statusToggleBtn,
                        status === 'P' && { backgroundColor: Colors.presentSoft, borderColor: Colors.presentBorder },
                        status === 'A' && { backgroundColor: Colors.absentSoft, borderColor: Colors.absentBorder },
                        status === 'OD' && { backgroundColor: Colors.amberSoft, borderColor: Colors.amberBorder },
                      ]}
                      onPress={() => toggleStudentStatus(stud.id)}
                    >
                      <Text
                        style={[
                          styles.statusToggleText,
                          status === 'P' && { color: Colors.presentDark },
                          status === 'A' && { color: Colors.absentDark },
                          status === 'OD' && { color: Colors.amber },
                        ]}
                      >
                        {status === 'P' ? 'PRESENT' : status === 'A' ? 'ABSENT' : 'ON DUTY'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>

            <Text style={styles.inputLabel}>Adjustment Audit Note</Text>
            <TextInput
              style={[styles.textArea, { height: 60 }]}
              placeholder="e.g. Corrected roll 014 from Absent to OD upon verifying approved sports duty."
              placeholderTextColor={Colors.textMuted}
              value={editReason}
              onChangeText={setEditReason}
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
                style={styles.modalSaveBtn}
                onPress={handleSaveEdit}
                disabled={actionInProgress}
              >
                <Text style={styles.modalSaveBtnText}>
                  {actionInProgress ? 'Saving...' : 'Save Adjustments'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    marginBottom: 14,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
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
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 8,
  },
  cardTitleWrap: {
    flex: 1,
  },
  classTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  subjectText: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  badgesWrap: {
    alignItems: 'flex-end',
    gap: 4,
  },
  windowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 3,
  },
  windowPillOpen: {
    backgroundColor: Colors.primarySoft,
  },
  windowPillLocked: {
    backgroundColor: Colors.surfaceSubtle,
  },
  windowPillText: {
    fontSize: 10,
    fontWeight: '600',
  },
  windowPillTextOpen: {
    color: Colors.primaryDark,
  },
  windowPillTextLocked: {
    color: Colors.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginVertical: 6,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  metaBold: {
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  substituteNote: {
    fontSize: 11,
    color: Colors.purple,
    fontWeight: '600',
    marginBottom: 4,
  },
  rejectionBox: {
    flexDirection: 'row',
    backgroundColor: Colors.absentSoft,
    padding: 10,
    borderRadius: 8,
    gap: 8,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
  },
  rejectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.absentDark,
  },
  rejectionText: {
    fontSize: 12,
    color: Colors.text,
    marginTop: 2,
  },
  statsBar: {
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginVertical: 8,
  },
  statChip: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: Colors.border,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  approveBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.presentDark,
    paddingVertical: 10,
    borderRadius: 8,
  },
  approveBtnText: {
    color: Colors.textInverse,
    fontSize: 13,
    fontWeight: '700',
  },
  rejectBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    paddingVertical: 10,
    borderRadius: 8,
  },
  rejectBtnText: {
    color: Colors.absentDark,
    fontSize: 12,
    fontWeight: '700',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  detailBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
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
    borderWidth: 1,
    borderColor: Colors.border,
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
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 10,
  },
  rollBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rollNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  studentName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  studentReg: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
    marginTop: 8,
  },
  textArea: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: Colors.text,
    backgroundColor: Colors.surfaceSubtle,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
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
  modalConfirmRejectBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.absentDark,
    alignItems: 'center',
  },
  modalConfirmRejectBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  modalSaveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  editTallyBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: Colors.surfaceSubtle,
    padding: 8,
    borderRadius: 8,
    marginVertical: 4,
  },
  editTallyText: {
    fontSize: 12,
    fontWeight: '700',
  },
  studentEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 8,
  },
  statusToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusToggleText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
