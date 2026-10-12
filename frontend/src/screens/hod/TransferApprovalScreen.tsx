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
import { mockHODService } from '../../services/mock/mockHODService';

export const TransferApprovalScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const departmentId = currentUser?.departmentId || 'dept-cse';
  const hodStaffId = currentUser?.staffId || 'HOD001';
  const hodName = currentUser?.fullName || 'Dr. K. Meenakshi';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [tabFilter, setTabFilter] = useState<'PENDING' | 'HISTORY'>('PENDING');

  // Approval Modal
  const [approveModalVisible, setApproveModalVisible] = useState(false);
  const [transferToApprove, setTransferToApprove] = useState<any>(null);
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);

  // Reject Modal
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [transferToReject, setTransferToReject] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionInProgress, setActionInProgress] = useState(false);

  const loadTransfers = useCallback(async () => {
    try {
      const all = await mockHODService.getAllTransfers(departmentId);
      setTransfers(all);
    } catch (e) {
      console.error('Failed to load transfers', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [departmentId]);

  useEffect(() => {
    loadTransfers();
    const unsub = mockHODService.subscribe(() => {
      loadTransfers();
    });
    return unsub;
  }, [loadTransfers]);

  const onRefresh = () => {
    setRefreshing(true);
    loadTransfers();
  };

  const pendingList = transfers.filter((t) => t.status === 'PENDING');
  const historyList = transfers.filter((t) => t.status === 'APPROVED' || t.status === 'REJECTED');
  const displayedList = tabFilter === 'PENDING' ? pendingList : historyList;

  // Open Approve Modal
  const openApproveModal = (txfr: any) => {
    setTransferToApprove(txfr);
    setEffectiveDate(new Date().toISOString().split('T')[0]);
    setApproveModalVisible(true);
  };

  const handleConfirmApprove = async () => {
    if (!effectiveDate.trim()) {
      Alert.alert('Validation Error', 'HOD must specify the effective date of the section transfer.');
      return;
    }
    if (!transferToApprove) return;

    try {
      setActionInProgress(true);
      await mockHODService.approveTransfer(transferToApprove.id, effectiveDate.trim(), hodStaffId, hodName);
      setApproveModalVisible(false);
      Alert.alert(
        'Transfer Approved',
        `Student ${transferToApprove.studentName} will transfer to ${transferToApprove.toClassLabel} effective from ${effectiveDate}. Historical attendance remains intact.`
      );
      loadTransfers();
    } catch (err: any) {
      Alert.alert('Approval Failed', err.message || 'Could not approve transfer.');
    } finally {
      setActionInProgress(false);
    }
  };

  // Open Reject Modal
  const openRejectModal = (txfr: any) => {
    setTransferToReject(txfr);
    setRejectionReason('');
    setRejectModalVisible(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectionReason.trim()) {
      Alert.alert('Validation Error', 'A rejection reason is required.');
      return;
    }
    if (!transferToReject) return;

    try {
      setActionInProgress(true);
      await mockHODService.rejectTransfer(transferToReject.id, rejectionReason.trim(), hodStaffId, hodName);
      setRejectModalVisible(false);
      Alert.alert('Transfer Rejected', `Notification sent to requesting Class Coordinator.`);
      loadTransfers();
    } catch (err: any) {
      Alert.alert('Rejection Failed', err.message || 'Could not reject transfer.');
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
      <View style={styles.header}>
        <Text style={styles.title}>Section Transfer Decisions</Text>
        <Text style={styles.subtitle}>
          Review CC-submitted section change requests and select mandatory effective dates
        </Text>

        {/* Tab Filters */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tabBtn, tabFilter === 'PENDING' && styles.tabBtnActive]}
            onPress={() => setTabFilter('PENDING')}
          >
            <Text style={[styles.tabText, tabFilter === 'PENDING' && styles.tabTextActive]}>
              Pending Approval ({pendingList.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, tabFilter === 'HISTORY' && styles.tabBtnActive]}
            onPress={() => setTabFilter('HISTORY')}
          >
            <Text style={[styles.tabText, tabFilter === 'HISTORY' && styles.tabTextActive]}>
              Decision History ({historyList.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching transfer requests...</Text>
        </View>
      ) : displayedList.length === 0 ? (
        <EmptyState
          icon="git-branch-outline"
          title={tabFilter === 'PENDING' ? 'No Pending Transfers' : 'No Transfer History'}
          description={
            tabFilter === 'PENDING'
              ? 'All student section-transfer applications have been reviewed.'
              : 'Past transfer decisions will appear here.'
          }
        />
      ) : (
        <View style={styles.list}>
          {displayedList.map((item) => {
            const isPending = item.status === 'PENDING';
            const isApproved = item.status === 'APPROVED';

            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View>
                    <Text style={styles.studentName}>{item.studentName}</Text>
                    <Text style={styles.regNo}>Roll / Reg: {item.regNo}</Text>
                  </View>
                  <Badge
                    label={item.status}
                    variant={isPending ? 'warning' : isApproved ? 'success' : 'error'}
                    size="sm"
                  />
                </View>

                {/* Transfer Direction Banner */}
                <View style={styles.transferPathBox}>
                  <View style={styles.pathNode}>
                    <Text style={styles.pathNodeLabel}>Current Class</Text>
                    <Text style={styles.pathNodeClass}>{item.fromClassLabel}</Text>
                  </View>

                  <Ionicons name="arrow-forward" size={20} color={Colors.primary} />

                  <View style={styles.pathNode}>
                    <Text style={styles.pathNodeLabel}>Requested Class</Text>
                    <Text style={[styles.pathNodeClass, { color: Colors.primaryDark }]}>
                      {item.toClassLabel}
                    </Text>
                  </View>
                </View>

                {/* Reason & Meta */}
                <View style={styles.reasonBox}>
                  <Text style={styles.reasonTitle}>Coordinator Justification:</Text>
                  <Text style={styles.reasonText}>{item.reason}</Text>
                  <Text style={styles.metaTimestamp}>
                    Submitted by {item.requestedBy} • {item.requestedAt ? new Date(item.requestedAt).toLocaleDateString() : 'Today'}
                  </Text>
                </View>

                {/* Decision Details if reviewed */}
                {!isPending && (
                  <View style={[styles.decisionBox, isApproved ? styles.decisionApproved : styles.decisionRejected]}>
                    <Text style={styles.decisionTitle}>
                      {isApproved ? 'Approved by HOD' : 'Rejected by HOD'}
                    </Text>
                    {isApproved && item.effectiveDate && (
                      <Text style={styles.decisionText}>
                        📅 Effective Date: <Text style={{ fontWeight: '700' }}>{item.effectiveDate}</Text> (Historical attendance locked in source section)
                      </Text>
                    )}
                    {!isApproved && item.rejectionReason && (
                      <Text style={styles.decisionText}>Reason: {item.rejectionReason}</Text>
                    )}
                  </View>
                )}

                {/* Actions for Pending */}
                {isPending && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => openApproveModal(item)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="checkmark-circle" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
                      <Text style={styles.approveBtnText}>Approve Transfer</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => openRejectModal(item)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="close-circle" size={16} color={Colors.absentDark} style={{ marginRight: 4 }} />
                      <Text style={styles.rejectBtnText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* ------------------------------------------------------------- */}
      {/* APPROVE TRANSFER MODAL (With Mandatory Effective Date) */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={approveModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Approve Section Transfer</Text>
                <Text style={styles.modalSub}>
                  {transferToApprove?.studentName} • {transferToApprove?.fromClassLabel} ➔ {transferToApprove?.toClassLabel}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setApproveModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.effectiveNotice}>
              <Ionicons name="calendar-outline" size={18} color={Colors.presentDark} />
              <Text style={styles.effectiveNoticeText}>
                HOD must select the effective date. The student will appear on the new section roster starting from this date while preserving past roll calls.
              </Text>
            </View>

            <Text style={styles.inputLabel}>
              Effective Date (YYYY-MM-DD) <Text style={{ color: Colors.absentDark }}>*</Text>
            </Text>
            <TextInput
              style={styles.modalInput}
              value={effectiveDate}
              onChangeText={setEffectiveDate}
              placeholder="YYYY-MM-DD"
            />

            <View style={styles.dateChipsRow}>
              <TouchableOpacity
                style={styles.dateChip}
                onPress={() => setEffectiveDate(new Date().toISOString().split('T')[0])}
              >
                <Text style={styles.dateChipText}>Today</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dateChip}
                onPress={() => {
                  const d = new Date(Date.now() + 86400000);
                  setEffectiveDate(d.toISOString().split('T')[0]);
                }}
              >
                <Text style={styles.dateChipText}>Tomorrow</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dateChip}
                onPress={() => {
                  // Upcoming Monday
                  const d = new Date();
                  d.setDate(d.getDate() + ((1 + 7 - d.getDay()) % 7 || 7));
                  setEffectiveDate(d.toISOString().split('T')[0]);
                }}
              >
                <Text style={styles.dateChipText}>Next Monday</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setApproveModalVisible(false)}
                disabled={actionInProgress}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmApproveBtn}
                onPress={handleConfirmApprove}
                disabled={actionInProgress}
              >
                <Text style={styles.modalConfirmApproveBtnText}>
                  {actionInProgress ? 'Saving...' : 'Confirm Approval'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* REJECT TRANSFER MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={rejectModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: Colors.absentDark }]}>Reject Section Transfer</Text>
                <Text style={styles.modalSub}>{transferToReject?.studentName}</Text>
              </View>
              <TouchableOpacity onPress={() => setRejectModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>
              Rejection Reason <Text style={{ color: Colors.absentDark }}>*</Text>
            </Text>
            <TextInput
              style={styles.textArea}
              placeholder="e.g. Target section has reached maximum lab desk capacity."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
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
                  {actionInProgress ? 'Rejecting...' : 'Confirm Rejection'}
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
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabTextActive: {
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
    marginBottom: 10,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  regNo: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
  transferPathBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    padding: 12,
    borderRadius: 10,
    marginVertical: 6,
  },
  pathNode: {
    flex: 1,
  },
  pathNodeLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  pathNodeClass: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 2,
  },
  reasonBox: {
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 8,
    marginVertical: 6,
  },
  reasonTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  reasonText: {
    fontSize: 12,
    color: Colors.text,
    marginTop: 2,
  },
  metaTimestamp: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 4,
  },
  decisionBox: {
    padding: 10,
    borderRadius: 8,
    marginTop: 6,
    borderWidth: 1,
  },
  decisionApproved: {
    backgroundColor: Colors.presentSoft,
    borderColor: Colors.presentBorder,
  },
  decisionRejected: {
    backgroundColor: Colors.absentSoft,
    borderColor: Colors.absentBorder,
  },
  decisionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  decisionText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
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
    flex: 1,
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
    fontSize: 13,
    fontWeight: '700',
  },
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
  effectiveNotice: {
    flexDirection: 'row',
    backgroundColor: Colors.presentSoft,
    padding: 10,
    borderRadius: 8,
    gap: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
  },
  effectiveNoticeText: {
    fontSize: 11,
    color: Colors.presentDark,
    flex: 1,
    lineHeight: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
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
  dateChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  dateChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dateChipText: {
    fontSize: 11,
    color: Colors.primaryDark,
    fontWeight: '600',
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
  modalConfirmApproveBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.presentDark,
    alignItems: 'center',
  },
  modalConfirmApproveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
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
});
