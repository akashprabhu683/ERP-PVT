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
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { mockCCService } from '../../services/mock/mockCCService';
import { TransferRequest, TransferStatus, CCAssignment } from '../../types/cc';
import { SectionItem } from '../../types/attendance';
import { AttendanceStorage } from '../../services/attendanceStorage';

type FilterStatus = 'ALL' | TransferStatus;

const STATUS_CONFIG: Record<TransferStatus, { label: string; bg: string; border: string; text: string }> = {
  PENDING: { label: 'PENDING', bg: Colors.pendingSoft, border: Colors.pendingBorder, text: Colors.pending },
  APPROVED: { label: 'APPROVED', bg: Colors.acceptedSoft, border: Colors.acceptedBorder, text: Colors.accepted },
  REJECTED: { label: 'REJECTED', bg: Colors.rejectedSoft, border: Colors.rejectedBorder, text: Colors.rejected },
};

export const CCTransfersScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const [assignments, setAssignments] = useState<CCAssignment[]>([]);
  const [transfers, setTransfers] = useState<TransferRequest[]>([]);
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('ALL');
  const [newModalVisible, setNewModalVisible] = useState(false);
  const [simModalVisible, setSimModalVisible] = useState(false);
  const [selectedTransfer, setSelectedTransfer] = useState<TransferRequest | null>(null);
  const [simDecision, setSimDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [simEffectiveDate, setSimEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [simRejectReason, setSimRejectReason] = useState('');
  const [simLoading, setSimLoading] = useState(false);

  // New transfer form
  const [formStudentId, setFormStudentId] = useState('');
  const [formStudentName, setFormStudentName] = useState('');
  const [formRegNo, setFormRegNo] = useState('');
  const [formToSectionId, setFormToSectionId] = useState('');
  const [formReason, setFormReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [rosterStudents, setRosterStudents] = useState<Array<{ id: string; fullName: string; regNo: string }>>([]);

  const loadData = useCallback(async () => {
    if (!currentUser?.staffId) return;
    setLoading(true);
    try {
      const asgs = await mockCCService.getAssignmentsForCC(currentUser.staffId);
      setAssignments(asgs);
      const txfrs = await mockCCService.getTransfersForCC(currentUser.staffId);
      setTransfers(txfrs);

      // Load sections for "to" selector (same dept, same year, different section)
      const secs = await AttendanceStorage.getSections();
      setSections(secs);

      // Load roster for student selector
      if (asgs.length > 0) {
        const roster = await mockCCService.getRosterForSection(asgs[0].sectionId);
        setRosterStudents(roster.filter((s) => s.membershipActive).map((s) => ({ id: s.id, fullName: s.fullName, regNo: s.regNo })));
        // Pre-set to-section options: same dept, same year, different section
        const compatible = secs.filter(
          (s) =>
            s.departmentId === asgs[0].departmentId &&
            s.year === asgs[0].year &&
            s.section !== asgs[0].section
        );
        if (compatible.length > 0) setFormToSectionId(compatible[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [currentUser?.staffId]);

  useEffect(() => {
    loadData();
    const unsub = mockCCService.subscribe(loadData);
    return unsub;
  }, [loadData]);

  const currentAsg = assignments[0];

  const filtered = transfers.filter((t) => filterStatus === 'ALL' || t.status === filterStatus);

  const handleSubmitTransfer = async () => {
    if (!formStudentId || !formReason.trim()) {
      Alert.alert('Validation', 'Please select a student and enter a reason.');
      return;
    }
    if (!formToSectionId) {
      Alert.alert('Validation', 'Please select a target section.');
      return;
    }
    const toSec = sections.find((s) => s.id === formToSectionId);
    if (!toSec) return;

    setSubmitting(true);
    try {
      await mockCCService.submitTransferRequest(currentUser!.staffId, {
        studentId: formStudentId,
        studentName: formStudentName,
        regNo: formRegNo,
        fromSectionId: currentAsg.sectionId,
        fromClassLabel: currentAsg.classLabel,
        fromDepartmentId: currentAsg.departmentId,
        fromYear: currentAsg.year,
        fromSection: currentAsg.section,
        toSectionId: formToSectionId,
        toClassLabel: `${toSec.name}`,
        toDepartmentId: toSec.departmentId,
        toYear: toSec.year,
        toSection: toSec.section,
        reason: formReason.trim(),
      });
      setNewModalVisible(false);
      setFormStudentId('');
      setFormStudentName('');
      setFormRegNo('');
      setFormReason('');
      await loadData();
      Alert.alert('Request Submitted', 'The transfer request has been forwarded to the HOD for approval.');
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulate = async () => {
    if (!selectedTransfer) return;
    setSimLoading(true);
    try {
      await mockCCService.simulateHODDecision(selectedTransfer.id, simDecision, {
        effectiveDate: simDecision === 'APPROVED' ? simEffectiveDate : undefined,
        rejectionReason: simDecision === 'REJECTED' ? simRejectReason : undefined,
      });
      setSimModalVisible(false);
      await loadData();
      Alert.alert(
        '🔧 Mock HOD Decision Applied',
        `Status set to ${simDecision}.\n\nThis simulates what the HOD would do in the HOD module.`
      );
    } finally {
      setSimLoading(false);
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  }

  const compatibleSections = currentAsg
    ? sections.filter(
        (s) =>
          s.departmentId === currentAsg.departmentId &&
          s.year === currentAsg.year &&
          s.section !== currentAsg.section
      )
    : [];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.headerTitle}>Section Transfers</Text>
          <Text style={styles.headerSub}>{currentAsg?.classLabel} → within {currentAsg?.departmentName}</Text>
        </View>
        <TouchableOpacity style={styles.newBtn} onPress={() => setNewModalVisible(true)}>
          <Ionicons name="add" size={18} color={Colors.surface} />
          <Text style={styles.newBtnText}>New Request</Text>
        </TouchableOpacity>
      </View>

      {/* Filter */}
      <View style={styles.filterRow}>
        {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as FilterStatus[]).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filterStatus === f && styles.filterTabActive]}
            onPress={() => setFilterStatus(f)}
          >
            <Text style={[styles.filterTabText, filterStatus === f && styles.filterTabTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(t) => t.id}
        contentContainerStyle={filtered.length === 0 ? styles.emptyList : { paddingBottom: 20 }}
        ListEmptyComponent={
          <View style={styles.center}>
            <Ionicons name="swap-horizontal-outline" size={44} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No transfer requests</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TransferCard
            transfer={item}
            onSimulate={() => { setSelectedTransfer(item); setSimModalVisible(true); }}
          />
        )}
      />

      {/* New Transfer Modal */}
      <Modal visible={newModalVisible} animationType="slide" transparent onRequestClose={() => setNewModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Transfer Request</Text>
              <TouchableOpacity onPress={() => setNewModalVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text style={styles.fieldLabel}>Select Student *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {rosterStudents.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    style={[styles.studentChip, formStudentId === s.id && styles.studentChipActive]}
                    onPress={() => { setFormStudentId(s.id); setFormStudentName(s.fullName); setFormRegNo(s.regNo); }}
                  >
                    <Text style={[styles.studentChipText, formStudentId === s.id && styles.studentChipTextActive]}>
                      {s.regNo} — {s.fullName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.fieldLabel}>Transfer To *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {compatibleSections.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    style={[styles.studentChip, formToSectionId === s.id && styles.studentChipActive]}
                    onPress={() => setFormToSectionId(s.id)}
                  >
                    <Text style={[styles.studentChipText, formToSectionId === s.id && styles.studentChipTextActive]}>
                      {s.departmentId.toUpperCase().replace('DEPT-', '')} {['I','II','III','IV'][s.year - 1]}-{s.section}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.fieldLabel}>Reason *</Text>
              <TextInput
                style={styles.reasonInput}
                value={formReason}
                onChangeText={setFormReason}
                placeholder="Describe the reason for transfer request…"
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={4}
              />

              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={14} color={Colors.primaryLight} />
                <Text style={styles.infoText}>
                  The HOD selects the effective date when approving. You cannot set it.
                  Only within-department section transfers are permitted.
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
                onPress={handleSubmitTransfer}
                disabled={submitting}
              >
                {submitting ? <ActivityIndicator size="small" color={Colors.surface} /> : (
                  <><Ionicons name="paper-plane-outline" size={18} color={Colors.surface} /><Text style={styles.submitBtnText}>Submit Request</Text></>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Simulate HOD Decision Modal */}
      <Modal visible={simModalVisible} animationType="slide" transparent onRequestClose={() => setSimModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🔧 Simulate HOD Decision</Text>
              <TouchableOpacity onPress={() => setSimModalVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <View style={styles.simNotice}>
                <Ionicons name="construct-outline" size={16} color={Colors.pending} />
                <Text style={styles.simNoticeText}>
                  This is a mock HOD action. In production, the HOD would use the HOD module.
                </Text>
              </View>

              <Text style={styles.fieldLabel}>Decision</Text>
              <View style={styles.decisionRow}>
                {(['APPROVED', 'REJECTED'] as const).map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.decisionBtn, simDecision === d && (d === 'APPROVED' ? styles.decisionApproved : styles.decisionRejected)]}
                    onPress={() => setSimDecision(d)}
                  >
                    <Text style={[styles.decisionBtnText, simDecision === d && styles.decisionBtnTextActive]}>{d}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {simDecision === 'APPROVED' && (
                <>
                  <Text style={styles.fieldLabel}>Effective Date (set by HOD)</Text>
                  <TextInput
                    style={styles.dateInput}
                    value={simEffectiveDate}
                    onChangeText={setSimEffectiveDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={Colors.textMuted}
                  />
                </>
              )}

              {simDecision === 'REJECTED' && (
                <>
                  <Text style={styles.fieldLabel}>Rejection Reason</Text>
                  <TextInput
                    style={styles.reasonInput}
                    value={simRejectReason}
                    onChangeText={setSimRejectReason}
                    placeholder="Reason for rejection…"
                    placeholderTextColor={Colors.textMuted}
                    multiline
                    numberOfLines={3}
                  />
                </>
              )}

              <TouchableOpacity
                style={[styles.submitBtn, simLoading && styles.submitBtnDisabled]}
                onPress={handleSimulate}
                disabled={simLoading}
              >
                {simLoading ? <ActivityIndicator size="small" color={Colors.surface} /> : (
                  <><Ionicons name="flash-outline" size={18} color={Colors.surface} /><Text style={styles.submitBtnText}>Apply Mock Decision</Text></>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const TransferCard: React.FC<{ transfer: TransferRequest; onSimulate: () => void }> = ({ transfer, onSimulate }) => {
  const cfg = STATUS_CONFIG[transfer.status];
  return (
    <View style={[tcStyles.card, { borderColor: cfg.border, backgroundColor: cfg.bg }]}>
      <View style={tcStyles.header}>
        <View>
          <Text style={tcStyles.name}>{transfer.studentName}</Text>
          <Text style={tcStyles.regNo}>Reg No: {transfer.regNo}</Text>
        </View>
        <View style={[tcStyles.statusPill, { borderColor: cfg.border }]}>
          <Text style={[tcStyles.statusText, { color: cfg.text }]}>{cfg.label}</Text>
        </View>
      </View>

      <View style={tcStyles.routeRow}>
        <View style={tcStyles.routeBox}>
          <Text style={tcStyles.routeLabel}>FROM</Text>
          <Text style={tcStyles.routeClass}>{transfer.fromClassLabel}</Text>
        </View>
        <Ionicons name="arrow-forward" size={20} color={Colors.textMuted} />
        <View style={tcStyles.routeBox}>
          <Text style={tcStyles.routeLabel}>TO</Text>
          <Text style={tcStyles.routeClass}>{transfer.toClassLabel}</Text>
        </View>
      </View>

      <Text style={tcStyles.reason}>"{transfer.reason}"</Text>

      <Text style={tcStyles.meta}>Requested: {new Date(transfer.requestedAt).toLocaleDateString()}</Text>

      {transfer.status === 'APPROVED' && (
        <View style={tcStyles.hodDecision}>
          <Ionicons name="checkmark-circle" size={14} color={Colors.accepted} />
          <Text style={tcStyles.hodText}>
            Approved by {transfer.reviewedBy} • Effective: {transfer.effectiveDate}
          </Text>
        </View>
      )}
      {transfer.status === 'REJECTED' && (
        <View style={tcStyles.hodDecision}>
          <Ionicons name="close-circle" size={14} color={Colors.rejected} />
          <Text style={[tcStyles.hodText, { color: Colors.rejected }]}>
            Rejected: {transfer.rejectionReason}
          </Text>
        </View>
      )}

      {transfer.status === 'PENDING' && (
        <TouchableOpacity style={tcStyles.simBtn} onPress={onSimulate}>
          <Ionicons name="construct-outline" size={13} color={Colors.pending} />
          <Text style={tcStyles.simBtnText}>Simulate HOD Decision (Mock)</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const tcStyles = StyleSheet.create({
  card: { margin: 16, marginBottom: 0, borderRadius: 14, padding: 16, borderWidth: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  name: { fontSize: 15, fontWeight: '700', color: Colors.text },
  regNo: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8, borderWidth: 1, backgroundColor: Colors.surface },
  statusText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  routeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.surface, borderRadius: 10, padding: 10, marginBottom: 10 },
  routeBox: { flex: 1, alignItems: 'center' },
  routeLabel: { fontSize: 10, fontWeight: '700', color: Colors.textMuted, textTransform: 'uppercase' },
  routeClass: { fontSize: 14, fontWeight: '800', color: Colors.primary, marginTop: 2 },
  reason: { fontSize: 12, color: Colors.textSecondary, fontStyle: 'italic', marginBottom: 8 },
  meta: { fontSize: 11, color: Colors.textMuted, marginBottom: 8 },
  hodDecision: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, backgroundColor: Colors.surface, borderRadius: 8, padding: 10 },
  hodText: { flex: 1, fontSize: 12, color: Colors.accepted, lineHeight: 17 },
  simBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, borderWidth: 1, borderColor: Colors.pendingBorder, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12, alignSelf: 'flex-start', backgroundColor: Colors.pendingSoft },
  simBtnText: { fontSize: 12, fontWeight: '700', color: Colors.pending },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30, marginTop: 40 },
  emptyList: { flexGrow: 1 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginTop: 12 },

  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  headerTitle: { fontSize: 18, fontWeight: '800', color: Colors.text },
  headerSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  newBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  newBtnText: { fontSize: 13, fontWeight: '700', color: Colors.surface },

  filterRow: { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  filterTab: { flex: 1, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.surfaceSubtle, alignItems: 'center' },
  filterTabActive: { backgroundColor: Colors.primarySoft, borderWidth: 1, borderColor: Colors.submittedBorder },
  filterTabText: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary },
  filterTabTextActive: { color: Colors.primary },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.65)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 17, fontWeight: '800', color: Colors.text },
  modalBody: { padding: 20, paddingBottom: 40 },

  fieldLabel: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  studentChip: { marginRight: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surfaceSubtle },
  studentChipActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primary },
  studentChipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  studentChipTextActive: { color: Colors.primary },

  reasonInput: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, padding: 12, fontSize: 13, color: Colors.text, backgroundColor: Colors.surfaceSubtle, textAlignVertical: 'top', marginBottom: 16 },
  dateInput: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, padding: 12, fontSize: 13, color: Colors.text, backgroundColor: Colors.surfaceSubtle, marginBottom: 16 },

  infoBox: { flexDirection: 'row', gap: 8, backgroundColor: Colors.primarySoft, borderRadius: 10, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: Colors.submittedBorder },
  infoText: { flex: 1, fontSize: 12, color: Colors.primary, lineHeight: 18 },

  simNotice: { flexDirection: 'row', gap: 8, backgroundColor: Colors.pendingSoft, borderRadius: 10, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: Colors.pendingBorder },
  simNoticeText: { flex: 1, fontSize: 12, color: Colors.pending, lineHeight: 18 },

  decisionRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  decisionBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', backgroundColor: Colors.surfaceSubtle },
  decisionApproved: { backgroundColor: Colors.acceptedSoft, borderColor: Colors.acceptedBorder },
  decisionRejected: { backgroundColor: Colors.rejectedSoft, borderColor: Colors.rejectedBorder },
  decisionBtnText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  decisionBtnTextActive: { color: Colors.text },

  submitBtn: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12 },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { fontSize: 15, fontWeight: '700', color: Colors.surface },
});
