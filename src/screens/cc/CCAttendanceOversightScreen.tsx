import React, { useState, useEffect, useCallback } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { mockCCService } from '../../services/mock/mockCCService';
import { mockTeachingService } from '../../services/mock/mockTeachingService';
import { CCAssignment, CCEditAllowance } from '../../types/cc';
import {
  AttendanceSession,
  AttendanceStatus,
  Student,
  AcademicStatus,
} from '../../types/attendance';
import { AttendanceStorage } from '../../services/attendanceStorage';

const STATUS_COLORS: Record<AcademicStatus, { bg: string; border: string; text: string }> = {
  DRAFT:       { bg: Colors.surfaceSubtle,  border: Colors.border,          text: Colors.textSecondary },
  SUBMITTED:   { bg: Colors.submittedSoft,  border: Colors.submittedBorder, text: Colors.submitted },
  REJECTED:    { bg: Colors.rejectedSoft,   border: Colors.rejectedBorder,  text: Colors.rejected },
  RESUBMITTED: { bg: Colors.submittedSoft,  border: Colors.submittedBorder, text: Colors.primary },
  ACCEPTED:    { bg: Colors.acceptedSoft,   border: Colors.acceptedBorder,  text: Colors.accepted },
  FINAL:       { bg: Colors.finalSoft,      border: Colors.finalBorder,     text: Colors.finalStatus },
};

// A session is CC-editable if its academic status is one of these
const CC_EDITABLE_STATUSES: AcademicStatus[] = ['SUBMITTED', 'REJECTED', 'RESUBMITTED', 'ACCEPTED'];

interface EditModalState {
  session: AttendanceSession;
  students: Student[];
  allowance: CCEditAllowance;
  pendingChanges: Record<string, AttendanceStatus>; // studentId -> new status
}

export const CCAttendanceOversightScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const [assignments, setAssignments] = useState<CCAssignment[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState<EditModalState | null>(null);
  const [savingEdits, setSavingEdits] = useState(false);

  const loadData = useCallback(async () => {
    if (!currentUser?.staffId) return;
    setLoading(true);
    try {
      const asgs = await mockCCService.getAssignmentsForCC(currentUser.staffId);
      setAssignments(asgs);

      // Get all sessions from the shared teaching service (single source of truth)
      const allSessions = await mockTeachingService.getAllSessions();
      const sids = new Set<string>();
      const allStoredSessions: AttendanceSession[] = [];

      // Include all sessions belonging to the CC's assigned classes
      for (const s of allSessions) {
        const matchesCC = asgs.some(
          (a) => s.year === a.year && s.section === a.section && s.departmentId === a.departmentId
        );
        if (matchesCC && !sids.has(s.id)) {
          sids.add(s.id);
          allStoredSessions.push(s);
        }
      }

      setSessions(allStoredSessions.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    } finally {
      setLoading(false);
    }
  }, [currentUser?.staffId]);


  useEffect(() => {
    loadData();
    const unsub = mockCCService.subscribe(loadData);
    return unsub;
  }, [loadData]);

  const handleOpenEdit = async (session: AttendanceSession) => {
    const asg = assignments.find((a) => {
      const sectionLabel = `${a.section}`;
      return session.year === a.year &&
        session.section === a.section &&
        session.departmentId === a.departmentId;
    });
    if (!asg) {
      Alert.alert('Not Authorized', 'This session is not for your assigned class.');
      return;
    }
    const authorized = await mockCCService.isAuthorizedForSection(currentUser!.staffId, asg.sectionId);
    if (!authorized) {
      Alert.alert('Not Authorized', 'You do not have CC rights for this class.');
      return;
    }
    const status: AcademicStatus = session.academicStatus;
    if (!CC_EDITABLE_STATUSES.includes(status)) {
      Alert.alert('Locked', `Sessions with status "${status}" cannot be edited. Only SUBMITTED, REJECTED, RESUBMITTED, and ACCEPTED sessions can be corrected by CC.`);
      return;
    }

    const allowance = await mockCCService.getEditAllowance(session.id);
    if (allowance.usedEdits >= allowance.maxEdits) {
      Alert.alert('Edit Limit Reached', `You have used all ${allowance.maxEdits} allowed CC edits for this session.`);
      return;
    }

    const students = await AttendanceStorage.getStudentsForSection(
      session.departmentId,
      session.year,
      session.section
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
      const next = existing
        ? cycleStatus(existing)
        : cycleStatus(currentStatus);

      const changes = { ...prev.pendingChanges };
      if (next === original) {
        delete changes[studentId]; // reset to original — no change
      } else {
        changes[studentId] = next;
      }
      return { ...prev, pendingChanges: changes };
    });
  };

  const handleSaveEdits = async () => {
    if (!editModal || !currentUser) return;
    const changes = Object.entries(editModal.pendingChanges);
    if (changes.length === 0) {
      Alert.alert('No Changes', 'No attendance values were modified.');
      return;
    }

    setSavingEdits(true);
    try {
      let allowance = editModal.allowance;

      // 1. Prepare batch of student status changes
      const batchChanges = changes.map(([studentId, toStatus]) => ({
        studentId,
        fromStatus: getOriginalStatus(editModal.session, studentId),
        toStatus,
      }));

      // 2. Track in CC edit allowance ledger (consumes 1 edit if non-noop, 0 if noop)
      const updatedAllowance = await mockCCService.recordCCEditBatch(
        currentUser.staffId,
        editModal.session.id,
        batchChanges
      );

      // 3. Commit the changed records to the session so tallies update across the whole system
      await mockTeachingService.applySessionRecords(
        editModal.session.id,
        editModal.pendingChanges,
        currentUser.staffId
      );

      setEditModal(null);
      await loadData();
      Alert.alert(
        'Edits Saved',
        `${changes.length} change(s) recorded. Edits remaining: ${updatedAllowance.maxEdits - updatedAllowance.usedEdits}`
      );
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSavingEdits(false);
    }
  };


  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (assignments.length === 0) {
    return (
      <View style={styles.center}>
        <Ionicons name="eye-off-outline" size={48} color={Colors.textMuted} />
        <Text style={styles.emptyTitle}>No CC Assignment</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={sessions}
        keyExtractor={(s) => s.id}
        contentContainerStyle={sessions.length === 0 ? styles.emptyList : { paddingBottom: 20, paddingTop: 8 }}
        ListHeaderComponent={
          <View style={styles.ruleBox}>
            <Ionicons name="information-circle-outline" size={14} color={Colors.primaryLight} />
            <Text style={styles.ruleText}>
              CC may edit attendance up to 2 times per session. Same-value changes are free.
              HOD edits do not count against your allowance. FINAL sessions are locked.
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.center}>
            <Ionicons name="calendar-outline" size={44} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No attendance sessions yet</Text>
          </View>
        }
        renderItem={({ item }) => (
          <SessionOversightCard
            session={item}
            assignments={assignments}
            currentFacultyId={currentUser!.staffId}
            onEdit={() => handleOpenEdit(item)}
          />
        )}
      />

      {/* Edit Modal */}
      {editModal && (
        <EditAttendanceModal
          state={editModal}
          onToggleStatus={handleToggleStatus}
          onSave={handleSaveEdits}
          onClose={() => setEditModal(null)}
          saving={savingEdits}
        />
      )}
    </View>
  );
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getOriginalStatus(session: AttendanceSession, studentId: string): AttendanceStatus {
  const rec = session.records.find((r) => r.studentId === studentId);
  return rec?.status ?? 'P';
}

function cycleStatus(current: AttendanceStatus): AttendanceStatus {
  if (current === 'P') return 'A';
  if (current === 'A') return 'OD';
  return 'P';
}

async function getSessionsForSections(asgs: CCAssignment[]): Promise<AttendanceSession[]> {
  // Get sessions from attendanceStorage that match assigned sections
  try {
    const all = await AttendanceStorage.getSessions();
    return all.filter((s) =>
      asgs.some((a) => s.year === a.year && s.section === a.section && s.departmentId === a.departmentId)
    );
  } catch {
    return [];
  }
}

// ─── Session Card ─────────────────────────────────────────────────────────────

interface SessionOversightCardProps {
  session: AttendanceSession;
  assignments: CCAssignment[];
  currentFacultyId: string;
  onEdit: () => void;
}

const SessionOversightCard: React.FC<SessionOversightCardProps> = ({
  session,
  assignments,
  currentFacultyId,
  onEdit,
}) => {
  const cfg = STATUS_COLORS[session.academicStatus];
  const isEditable = CC_EDITABLE_STATUSES.includes(session.academicStatus);
  const isMyClass = assignments.some(
    (a) => session.year === a.year && session.section === a.section && session.departmentId === a.departmentId
  );

  return (
    <View style={[cardStyles.card, { borderColor: cfg.border }]}>
      <View style={cardStyles.topRow}>
        <View style={cardStyles.topLeft}>
          <Text style={cardStyles.subject}>{session.subjectName || 'Attendance Session'}</Text>
          <Text style={cardStyles.sub}>{session.className} • {session.sessionDate} • {session.timeSlot}</Text>
          {session.subjectCode && <Text style={cardStyles.code}>{session.subjectCode}</Text>}
          {session.facultyName && session.facultyId !== currentFacultyId && (
            <Text style={cardStyles.faculty}>Faculty: {session.facultyName}</Text>
          )}
        </View>
        <View style={[cardStyles.statusPill, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
          <Text style={[cardStyles.statusText, { color: cfg.text }]}>{session.academicStatus}</Text>
        </View>
      </View>

      {/* Counts */}
      <View style={cardStyles.countsRow}>
        <CountBadge label="Total" value={session.totalStudents} color={Colors.primary} />
        <CountBadge label="Present" value={session.presentCount} color={Colors.presentDark} />
        <CountBadge label="Absent" value={session.absentCount} color={Colors.absentDark} />
        <CountBadge label="OD" value={session.odCount} color={Colors.od} />
      </View>

      {/* Edit button */}
      {isMyClass && (
        <TouchableOpacity
          style={[cardStyles.editBtn, !isEditable && cardStyles.editBtnDisabled]}
          onPress={onEdit}
          disabled={!isEditable}
        >
          <Ionicons
            name={isEditable ? 'create-outline' : 'lock-closed-outline'}
            size={14}
            color={isEditable ? Colors.primary : Colors.textMuted}
          />
          <Text style={[cardStyles.editBtnText, !isEditable && cardStyles.editBtnTextDisabled]}>
            {isEditable ? 'CC Edit (max 2)' : session.academicStatus === 'FINAL' ? 'Locked — FINAL' : 'Not Editable'}
          </Text>
        </TouchableOpacity>
      )}

      {session.rejectionReason && (
        <View style={cardStyles.rejRow}>
          <Ionicons name="alert-circle-outline" size={13} color={Colors.rejected} />
          <Text style={cardStyles.rejText}>{session.rejectionReason}</Text>
        </View>
      )}
    </View>
  );
};

const CountBadge: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <View style={countStyles.badge}>
    <Text style={[countStyles.val, { color }]}>{value}</Text>
    <Text style={countStyles.label}>{label}</Text>
  </View>
);

// ─── Edit Modal ───────────────────────────────────────────────────────────────

interface EditModalProps {
  state: EditModalState;
  onToggleStatus: (studentId: string, current: AttendanceStatus) => void;
  onSave: () => void;
  onClose: () => void;
  saving: boolean;
}

const EditAttendanceModal: React.FC<EditModalProps> = ({ state, onToggleStatus, onSave, onClose, saving }) => {
  const { session, students, allowance, pendingChanges } = state;
  const remaining = allowance.maxEdits - allowance.usedEdits;
  const changesCount = Object.keys(pendingChanges).length;

  const getDisplayStatus = (studentId: string): AttendanceStatus => {
    return pendingChanges[studentId] ?? getOriginalStatus(session, studentId);
  };

  const isChanged = (studentId: string) => studentId in pendingChanges;

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={editStyles.overlay}>
        <View style={editStyles.sheet}>
          {/* Header */}
          <View style={editStyles.header}>
            <View>
              <Text style={editStyles.title}>CC Edit — {session.className}</Text>
              <Text style={editStyles.subtitle}>{session.sessionDate} • {session.subjectName}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={editStyles.closeBtn}>
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Edit allowance counter */}
          <View style={editStyles.allowanceBar}>
            <View style={[editStyles.allowancePill,
              remaining === 2 ? editStyles.allowanceGreen :
              remaining === 1 ? editStyles.allowanceAmber :
              editStyles.allowanceRed
            ]}>
              <Ionicons
                name={remaining > 0 ? 'create-outline' : 'lock-closed-outline'}
                size={13}
                color={remaining > 0 ? Colors.presentDark : Colors.absentDark}
              />
              <Text style={[editStyles.allowanceText,
                remaining === 0 ? { color: Colors.absentDark } :
                remaining === 1 ? { color: Colors.amber } :
                { color: Colors.presentDark }
              ]}>
                {remaining} edit{remaining !== 1 ? 's' : ''} remaining of {allowance.maxEdits}
              </Text>
            </View>
            {changesCount > 0 && (
              <Text style={editStyles.changesHint}>{changesCount} change{changesCount !== 1 ? 's' : ''} pending</Text>
            )}
          </View>

          <View style={editStyles.legend}>
            <LegendItem color={Colors.presentDark} label="P = Present" />
            <LegendItem color={Colors.absentDark} label="A = Absent" />
            <LegendItem color={Colors.od} label="OD = On Duty" />
            <Text style={editStyles.legendNote}>Tap to cycle</Text>
          </View>

          {/* Student list */}
          <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
            {students.map((stu, idx) => {
              const status = getDisplayStatus(stu.id);
              const changed = isChanged(stu.id);
              return (
                <TouchableOpacity
                  key={stu.id}
                  style={[editStyles.row, changed && editStyles.rowChanged]}
                  onPress={() => onToggleStatus(stu.id, status)}
                  activeOpacity={0.7}
                >
                  <Text style={editStyles.rowIdx}>{idx + 1}</Text>
                  <View style={editStyles.rowInfo}>
                    <Text style={editStyles.rowRegNo}>{stu.regNo}</Text>
                    <Text style={editStyles.rowName}>{stu.fullName}</Text>
                  </View>
                  <View style={[
                    editStyles.statusPill,
                    status === 'P' ? editStyles.presentPill :
                    status === 'A' ? editStyles.absentPill :
                    editStyles.odPill,
                  ]}>
                    <Text style={[
                      editStyles.statusText,
                      status === 'P' ? editStyles.presentText :
                      status === 'A' ? editStyles.absentText :
                      editStyles.odText,
                    ]}>{status}</Text>
                  </View>
                  {changed && <Ionicons name="ellipse" size={8} color={Colors.amber} style={{ marginLeft: 4 }} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Action bar */}
          <View style={editStyles.actionBar}>
            <TouchableOpacity style={editStyles.cancelBtn} onPress={onClose}>
              <Text style={editStyles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[editStyles.saveBtn, (saving || changesCount === 0) && editStyles.saveBtnDisabled]}
              onPress={onSave}
              disabled={saving || changesCount === 0}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.surface} />
              ) : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={18} color={Colors.surface} />
                  <Text style={editStyles.saveText}>Save {changesCount} Change{changesCount !== 1 ? 's' : ''}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const LegendItem: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
    <Text style={{ fontSize: 10, color: Colors.textSecondary }}>{label}</Text>
  </View>
);

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30, marginTop: 40 },
  emptyList: { flexGrow: 1 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginTop: 12 },
  ruleBox: { flexDirection: 'row', gap: 8, margin: 16, backgroundColor: Colors.primarySoft, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: Colors.submittedBorder },
  ruleText: { flex: 1, fontSize: 12, color: Colors.primary, lineHeight: 18 },
});

const cardStyles = StyleSheet.create({
  card: { marginHorizontal: 16, marginVertical: 6, backgroundColor: Colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, elevation: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  topLeft: { flex: 1, paddingRight: 10 },
  subject: { fontSize: 14, fontWeight: '700', color: Colors.text },
  sub: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  code: { fontSize: 11, fontWeight: '600', color: Colors.primary, marginTop: 3 },
  faculty: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, alignSelf: 'flex-start' },
  statusText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  countsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  editBtnDisabled: { borderColor: Colors.border, backgroundColor: Colors.surfaceSubtle },
  editBtnText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  editBtnTextDisabled: { color: Colors.textMuted },
  rejRow: { flexDirection: 'row', gap: 6, marginTop: 10, backgroundColor: Colors.rejectedSoft, borderRadius: 8, padding: 10 },
  rejText: { flex: 1, fontSize: 11, color: Colors.rejected, lineHeight: 16 },
});

const countStyles = StyleSheet.create({
  badge: { flex: 1, backgroundColor: Colors.surfaceSubtle, borderRadius: 8, paddingVertical: 6, alignItems: 'center' },
  val: { fontSize: 16, fontWeight: '800' },
  label: { fontSize: 9, fontWeight: '700', color: Colors.textMuted, textTransform: 'uppercase', marginTop: 2 },
});

const editStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.65)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, height: '90%' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18, borderBottomWidth: 1, borderBottomColor: Colors.border },
  title: { fontSize: 17, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.surfaceSubtle, alignItems: 'center', justifyContent: 'center' },

  allowanceBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  allowancePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  allowanceGreen: { backgroundColor: Colors.presentSoft, borderColor: Colors.presentBorder },
  allowanceAmber: { backgroundColor: Colors.amberSoft, borderColor: Colors.pendingBorder },
  allowanceRed: { backgroundColor: Colors.rejectedSoft, borderColor: Colors.rejectedBorder },
  allowanceText: { fontSize: 12, fontWeight: '700' },
  changesHint: { fontSize: 12, color: Colors.amber, fontWeight: '700' },

  legend: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  legendNote: { marginLeft: 'auto', fontSize: 10, color: Colors.textMuted, fontStyle: 'italic' },

  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 10 },
  rowChanged: { backgroundColor: Colors.amberSoft },
  rowIdx: { width: 24, fontSize: 11, fontWeight: '700', color: Colors.textMuted, textAlign: 'center' },
  rowInfo: { flex: 1 },
  rowRegNo: { fontSize: 11, fontWeight: '700', color: Colors.primary },
  rowName: { fontSize: 13, fontWeight: '600', color: Colors.text, marginTop: 1 },
  statusPill: { width: 36, height: 28, borderRadius: 6, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  statusText: { fontSize: 12, fontWeight: '800' },
  presentPill: { backgroundColor: Colors.presentSoft, borderColor: Colors.presentBorder },
  absentPill: { backgroundColor: Colors.absentSoft, borderColor: Colors.absentBorder },
  odPill: { backgroundColor: Colors.odSoft, borderColor: Colors.odBorder },
  presentText: { color: Colors.presentDark },
  absentText: { color: Colors.absentDark },
  odText: { color: Colors.odDark },

  actionBar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', gap: 12, padding: 16, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border },
  cancelBtn: { flex: 1, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  cancelText: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary },
  saveBtn: { flex: 2, backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  saveBtnDisabled: { opacity: 0.4 },
  saveText: { fontSize: 14, fontWeight: '700', color: Colors.surface },
});
