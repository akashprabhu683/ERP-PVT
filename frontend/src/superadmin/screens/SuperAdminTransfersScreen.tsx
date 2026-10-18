import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../theme/colors';
import { SectionTransferItem } from '../types/superadmin';
import { superAdminService } from '../services/superAdminService';

export const SuperAdminTransfersScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [transfers, setTransfers] = useState<SectionTransferItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected item modal / drawer
  const [selectedItem, setSelectedItem] = useState<SectionTransferItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [effectiveDateInput, setEffectiveDateInput] = useState('');
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setActionErrorMessage(null);
      const list = await superAdminService.getSectionTransfers(statusFilter);
      setTransfers(list);
    } catch (err: any) {
      console.error('Failed to load transfers:', err);
      setActionErrorMessage(err.message || 'Unable to retrieve section transfer records. Please retry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleOpenDetail = (item: SectionTransferItem) => {
    setSelectedItem(item);
    setEffectiveDateInput(item.effectiveDate || new Date().toISOString().split('T')[0]);
    setRejectionReasonInput(item.rejectionReason || '');
    setActionSuccessMessage(null);
    setActionErrorMessage(null);
  };

  const handleApprove = async () => {
    if (!selectedItem) return;
    if (!effectiveDateInput.trim()) {
      setActionErrorMessage('Effective cutover date is required in YYYY-MM-DD format.');
      return;
    }

    try {
      setActionLoading(true);
      setActionErrorMessage(null);
      await superAdminService.approveTransfer(selectedItem.id, effectiveDateInput.trim());
      setActionSuccessMessage(`Transfer approved. Membership cutover scheduled for ${effectiveDateInput.trim()}.`);
      await loadData();
      setTimeout(() => {
        setSelectedItem(null);
        setActionSuccessMessage(null);
      }, 1500);
    } catch (err: any) {
      setActionErrorMessage(err.message || 'Failed to approve section transfer request.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedItem) return;
    if (!rejectionReasonInput.trim()) {
      setActionErrorMessage('A non-empty rejection reason is mandatory per institutional governance.');
      return;
    }

    try {
      setActionLoading(true);
      setActionErrorMessage(null);
      await superAdminService.rejectTransfer(selectedItem.id, rejectionReasonInput.trim());
      setActionSuccessMessage('Transfer request rejected and notice logged.');
      await loadData();
      setTimeout(() => {
        setSelectedItem(null);
        setActionSuccessMessage(null);
      }, 1500);
    } catch (err: any) {
      setActionErrorMessage(err.message || 'Failed to reject section transfer request.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredTransfers = transfers.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (t.studentName && t.studentName.toLowerCase().includes(q)) ||
      (t.studentRegNo && t.studentRegNo.toLowerCase().includes(q)) ||
      t.studentId.toLowerCase().includes(q) ||
      t.fromClassId.toLowerCase().includes(q) ||
      t.toClassId.toLowerCase().includes(q) ||
      (t.reason && t.reason.toLowerCase().includes(q))
    );
  });

  const pendingCount = transfers.filter((t) => t.status === 'PENDING').length;
  const approvedCount = transfers.filter((t) => t.status === 'APPROVED').length;
  const rejectedCount = transfers.filter((t) => t.status === 'REJECTED').length;

  return (
    <ScrollView
      style={styles.mainContainer}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* ── Page Header ── */}
      <View style={styles.header}>
        <View style={styles.headerTextGroup}>
          <Text style={styles.pageTitle}>Section transfers</Text>
          <Text style={styles.pageSubtitle}>
            Student class and section reallocation requests initiated by Class Coordinators with cutover scheduling.
          </Text>
        </View>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={onRefresh}
          activeOpacity={0.75}
          accessibilityLabel="Refresh transfer records"
        >
          <Ionicons name="refresh-outline" size={16} color={Colors.ink} />
          <Text style={styles.refreshButtonText}>Sync</Text>
        </TouchableOpacity>
      </View>

      {/* ── Stat Cards ── */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>TOTAL REQUESTS</Text>
          <Text style={styles.statValue}>{transfers.length}</Text>
          <Text style={styles.statSub}>All collegiate submissions</Text>
        </View>

        <View style={[styles.statCard, { borderLeftColor: Colors.marigold, borderLeftWidth: 4 }]}>
          <Text style={[styles.statLabel, { color: Colors.marigold }]}>PENDING DECISION</Text>
          <Text style={styles.statValue}>{pendingCount}</Text>
          <Text style={styles.statSub}>Awaiting administrative cutover</Text>
        </View>

        <View style={[styles.statCard, { borderLeftColor: Colors.linkGreen, borderLeftWidth: 4 }]}>
          <Text style={[styles.statLabel, { color: Colors.linkGreen }]}>APPROVED CUTOVERS</Text>
          <Text style={styles.statValue}>{approvedCount}</Text>
          <Text style={styles.statSub}>Scheduled & active in roster</Text>
        </View>

        <View style={[styles.statCard, { borderLeftColor: Colors.brick, borderLeftWidth: 4 }]}>
          <Text style={[styles.statLabel, { color: Colors.brick }]}>REJECTED</Text>
          <Text style={styles.statValue}>{rejectedCount}</Text>
          <Text style={styles.statSub}>Denied with governance record</Text>
        </View>
      </View>

      {/* ── Filters & Search ── */}
      <View style={styles.controlsCard}>
        <View style={styles.filterTabs}>
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((tab) => {
            const isActive = statusFilter === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.filterTabPill, isActive && styles.filterTabPillActive]}
                onPress={() => setStatusFilter(tab)}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={`Filter by ${tab} status`}
              >
                <Text style={[styles.filterTabText, isActive && styles.filterTabTextActive]}>
                  {tab === 'ALL' ? 'All Requests' : tab.charAt(0) + tab.slice(1).toLowerCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={17} color={Colors.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by student name, register number, or class..."
            placeholderTextColor={Colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            accessibilityLabel="Search section transfers"
          />
          {searchQuery ? (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearSearchBtn}
              accessibilityLabel="Clear search text"
            >
              <Ionicons name="close-circle" size={16} color={Colors.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* ── Table Container ── */}
      <View style={styles.tableCard}>
        {loading && !refreshing ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color={Colors.chalkboardGreen} />
            <Text style={styles.stateTitle}>Loading transfer records...</Text>
            <Text style={styles.stateSubtitle}>Retrieving authoritative cutover queue from backend.</Text>
          </View>
        ) : filteredTransfers.length === 0 ? (
          <View style={styles.stateBox}>
            <Ionicons name="file-tray-outline" size={44} color={Colors.muted} />
            <Text style={styles.stateTitle}>No transfer requests found</Text>
            <Text style={styles.stateSubtitle}>
              {searchQuery
                ? `No requests match "${searchQuery}". Try clearing filters.`
                : 'There are currently no student section transfer requests in this view.'}
            </Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.horizontalScroll}>
            <View style={styles.tableContent}>
              {/* Header Row */}
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.thCell, { width: 90 }]}>REQUEST ID</Text>
                <Text style={[styles.thCell, { width: 170 }]}>STUDENT</Text>
                <Text style={[styles.thCell, { width: 110 }]}>FROM SECTION</Text>
                <Text style={[styles.thCell, { width: 110 }]}>TO SECTION</Text>
                <Text style={[styles.thCell, { width: 150 }]}>REQUESTED BY</Text>
                <Text style={[styles.thCell, { width: 110 }]}>DATE</Text>
                <Text style={[styles.thCell, { width: 100 }]}>STATUS</Text>
                <Text style={[styles.thCell, { width: 110, textAlign: 'right' }]}>ACTIONS</Text>
              </View>

              {/* Data Rows */}
              {filteredTransfers.map((item, idx) => {
                const isPending = item.status === 'PENDING';
                const isApproved = item.status === 'APPROVED';

                const statusColor = isPending
                  ? Colors.marigold
                  : isApproved
                  ? Colors.linkGreen
                  : Colors.brick;
                const statusBg = isPending ? '#FCE9C8' : isApproved ? '#D8ECE4' : '#FCE8E2';

                return (
                  <View
                    key={item.id}
                    style={[styles.tableDataRow, idx % 2 === 1 && styles.tableDataRowAlt]}
                  >
                    <Text style={[styles.tdCell, styles.monoText, { width: 90 }]}>{item.id}</Text>
                    <View style={[{ width: 170, paddingRight: Spacing.sm }]}>
                      <Text style={styles.tdPrimaryText} numberOfLines={1}>
                        {item.studentName || item.studentId}
                      </Text>
                      {item.studentRegNo ? (
                        <Text style={styles.tdSubText}>{item.studentRegNo}</Text>
                      ) : null}
                    </View>
                    <View style={[{ width: 110 }]}>
                      <View style={styles.classPill}>
                        <Text style={styles.classPillText}>
                          {item.fromClassLabel || item.fromClassId}
                        </Text>
                      </View>
                    </View>
                    <View style={[{ width: 110 }]}>
                      <View style={[styles.classPill, { borderColor: Colors.linkGreen }]}>
                        <Text style={[styles.classPillText, { color: Colors.linkGreen }]}>
                          {item.toClassLabel || item.toClassId}
                        </Text>
                      </View>
                    </View>
                    <View style={[{ width: 150, paddingRight: Spacing.sm }]}>
                      <Text style={styles.tdCellText} numberOfLines={1}>
                        {item.requestedByName || item.requestedBy}
                      </Text>
                    </View>
                    <Text style={[styles.tdCell, { width: 110 }]}>
                      {item.requestedAt ? item.requestedAt.split('T')[0] : '—'}
                    </Text>
                    <View style={[{ width: 100 }]}>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: statusBg, borderColor: statusColor },
                        ]}
                      >
                        <Text style={[styles.statusBadgeText, { color: statusColor }]}>
                          {item.status}
                        </Text>
                      </View>
                    </View>
                    <View style={[{ width: 110, alignItems: 'flex-end' }]}>
                      <TouchableOpacity
                        style={styles.reviewBtn}
                        onPress={() => handleOpenDetail(item)}
                        activeOpacity={0.75}
                        accessibilityLabel={`Review transfer ${item.id}`}
                      >
                        <Text style={styles.reviewBtnText}>{isPending ? 'Decide' : 'View'}</Text>
                        <Ionicons name="chevron-forward" size={13} color={Colors.ink} />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        )}
      </View>

      {/* ── Detail / Decision Side Modal ── */}
      <Modal visible={!!selectedItem} transparent animationType="fade" onRequestClose={() => setSelectedItem(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Section transfer review</Text>
                <Text style={styles.modalSubtitle}>Request ID: {selectedItem?.id}</Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedItem(null)}
                accessibilityLabel="Close review modal"
              >
                <Ionicons name="close" size={20} color={Colors.ink} />
              </TouchableOpacity>
            </View>

            {selectedItem ? (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {/* Status Banners */}
                {actionSuccessMessage ? (
                  <View style={styles.successBanner}>
                    <Ionicons name="checkmark-circle" size={18} color={Colors.linkGreen} />
                    <Text style={styles.successBannerText}>{actionSuccessMessage}</Text>
                  </View>
                ) : null}

                {actionErrorMessage ? (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color={Colors.brick} />
                    <Text style={styles.errorBannerText}>{actionErrorMessage}</Text>
                  </View>
                ) : null}

                {/* Transfer Trajectory Box */}
                <View style={styles.trajectoryBox}>
                  <View style={styles.trajectoryCol}>
                    <Text style={styles.trajMeta}>ORIGIN CLASS</Text>
                    <Text style={styles.trajClass}>
                      {selectedItem.fromClassLabel || selectedItem.fromClassId}
                    </Text>
                  </View>
                  <View style={styles.trajArrow}>
                    <Ionicons name="arrow-forward" size={18} color={Colors.ink} />
                  </View>
                  <View style={styles.trajectoryCol}>
                    <Text style={styles.trajMeta}>DESTINATION</Text>
                    <Text style={[styles.trajClass, { color: Colors.linkGreen }]}>
                      {selectedItem.toClassLabel || selectedItem.toClassId}
                    </Text>
                  </View>
                </View>

                {/* Details List */}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Student Name:</Text>
                  <Text style={styles.detailValue}>{selectedItem.studentName || selectedItem.studentId}</Text>
                </View>

                {selectedItem.studentRegNo ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Register No:</Text>
                    <Text style={[styles.detailValue, styles.monoText]}>{selectedItem.studentRegNo}</Text>
                  </View>
                ) : null}

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Requested By (CC):</Text>
                  <Text style={styles.detailValue}>
                    {selectedItem.requestedByName || selectedItem.requestedBy}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Submitted At:</Text>
                  <Text style={styles.detailValue}>{selectedItem.requestedAt || '—'}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Current Status:</Text>
                  <Text style={[styles.detailValue, { fontWeight: '700' }]}>{selectedItem.status}</Text>
                </View>

                <View style={styles.justificationBox}>
                  <Text style={styles.justificationLabel}>CC Justification & Reason:</Text>
                  <Text style={styles.justificationText}>"{selectedItem.reason}"</Text>
                </View>

                {/* Action Inputs for Pending Requests */}
                {selectedItem.status === 'PENDING' ? (
                  <View style={styles.actionForm}>
                    <Text style={styles.actionFormHeader}>Administrative Cutover Decision</Text>

                    <View style={styles.formGroup}>
                      <Text style={styles.inputLabel}>
                        Effective Cutover Date (YYYY-MM-DD): <Text style={styles.requiredStar}>*</Text>
                      </Text>
                      <TextInput
                        style={styles.textInput}
                        value={effectiveDateInput}
                        onChangeText={setEffectiveDateInput}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={Colors.muted}
                        accessibilityLabel="Effective cutover date"
                      />
                      <Text style={styles.inputHint}>
                        Roster membership is atomically updated on this date.
                      </Text>
                    </View>

                    <View style={styles.formGroup}>
                      <Text style={styles.inputLabel}>Rejection Reason (if denying):</Text>
                      <TextInput
                        style={[styles.textInput, styles.textArea]}
                        value={rejectionReasonInput}
                        onChangeText={setRejectionReasonInput}
                        placeholder="State clear institutional reason if rejecting this transfer request..."
                        placeholderTextColor={Colors.muted}
                        multiline
                        numberOfLines={3}
                        accessibilityLabel="Rejection reason notes"
                      />
                    </View>

                    <View style={styles.actionBtnGroup}>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.approveBtn, actionLoading && styles.btnDisabled]}
                        onPress={handleApprove}
                        disabled={actionLoading}
                        accessibilityLabel="Approve and schedule cutover"
                      >
                        {actionLoading ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Ionicons name="checkmark-circle-outline" size={17} color="#FFFFFF" />
                            <Text style={styles.approveBtnText}>Approve Cutover</Text>
                          </>
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionBtn, styles.rejectBtn, actionLoading && styles.btnDisabled]}
                        onPress={handleReject}
                        disabled={actionLoading}
                        accessibilityLabel="Reject transfer request"
                      >
                        <Ionicons name="close-circle-outline" size={17} color={Colors.brick} />
                        <Text style={styles.rejectBtnText}>Reject Request</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View style={styles.historicalDecisionBox}>
                    <Text style={styles.historicalHeader}>DECISION RECORD</Text>
                    {selectedItem.reviewedBy ? (
                      <Text style={styles.historicalDetail}>
                        Reviewed by: {selectedItem.reviewedByName || selectedItem.reviewedBy}
                      </Text>
                    ) : null}
                    {selectedItem.effectiveDate ? (
                      <Text style={styles.historicalDetail}>
                        Effective cutover date: {selectedItem.effectiveDate}
                      </Text>
                    ) : null}
                    {selectedItem.rejectionReason ? (
                      <Text style={styles.historicalDetail}>
                        Rejection reason: "{selectedItem.rejectionReason}"
                      </Text>
                    ) : null}
                  </View>
                )}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: Colors.paper,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    gap: Spacing.md,
    flexWrap: 'wrap',
  },
  headerTextGroup: {
    flex: 1,
    minWidth: 260,
  },
  pageTitle: {
    fontSize: Typography.headline,
    fontWeight: '700',
    fontFamily: Typography.fontFamilyHeading,
    color: Colors.ink,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: Typography.sm,
    color: Colors.muted,
    fontFamily: Typography.fontFamilyBody,
    marginTop: 4,
    lineHeight: 20,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.sand,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.landingBorder,
  },
  refreshButtonText: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.ink,
    fontFamily: Typography.fontFamilyBody,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  statCard: {
    flex: 1,
    minWidth: 160,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.muted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 26,
    fontWeight: '800',
    fontFamily: Typography.fontFamilyHeading,
    color: Colors.ink,
    marginTop: 4,
  },
  statSub: {
    fontSize: 11,
    color: Colors.muted,
    marginTop: 2,
  },
  controlsCard: {
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  filterTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  filterTabPill: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.sand,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterTabPillActive: {
    backgroundColor: Colors.chalkboardGreen,
    borderColor: Colors.chalkboardGreen,
  },
  filterTabText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.ink,
  },
  filterTabTextActive: {
    color: '#FFFFFF',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: Typography.sm,
    color: Colors.ink,
    marginLeft: Spacing.sm,
    paddingVertical: 8,
  },
  clearSearchBtn: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  stateBox: {
    padding: Spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  stateTitle: {
    fontSize: Typography.md,
    fontWeight: '700',
    color: Colors.ink,
  },
  stateSubtitle: {
    fontSize: Typography.xs,
    color: Colors.muted,
    textAlign: 'center',
    maxWidth: 360,
  },
  horizontalScroll: {
    width: '100%',
  },
  tableContent: {
    minWidth: 920,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.sand,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  thCell: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: 0.6,
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    minHeight: 52,
  },
  tableDataRowAlt: {
    backgroundColor: '#FCFAF6',
  },
  tdCell: {
    fontSize: Typography.xs,
    color: Colors.ink,
  },
  tdPrimaryText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.ink,
  },
  tdSubText: {
    fontSize: 10,
    color: Colors.muted,
    fontFamily: Typography.fontFamilyMono,
  },
  tdCellText: {
    fontSize: Typography.xs,
    color: Colors.ink,
  },
  monoText: {
    fontFamily: Typography.fontFamilyMono,
  },
  classPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: Colors.sand,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    alignSelf: 'flex-start',
  },
  classPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.ink,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  reviewBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.sand,
  },
  reviewBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.ink,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(31, 42, 39, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 580,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.sand,
  },
  modalTitle: {
    fontSize: Typography.md,
    fontWeight: '700',
    fontFamily: Typography.fontFamilyHeading,
    color: Colors.ink,
  },
  modalSubtitle: {
    fontSize: Typography.xs,
    color: Colors.muted,
  },
  modalCloseBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    padding: Spacing.lg,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    backgroundColor: '#D8ECE4',
    borderWidth: 1,
    borderColor: Colors.linkGreen,
    borderRadius: Radius.xs,
    marginBottom: Spacing.md,
  },
  successBannerText: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.linkGreen,
    flex: 1,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    backgroundColor: '#FCE8E2',
    borderWidth: 1,
    borderColor: Colors.brick,
    borderRadius: Radius.xs,
    marginBottom: Spacing.md,
  },
  errorBannerText: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.brick,
    flex: 1,
  },
  trajectoryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    padding: Spacing.md,
    backgroundColor: Colors.sand,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  trajectoryCol: {
    alignItems: 'center',
  },
  trajMeta: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.muted,
    letterSpacing: 0.5,
  },
  trajClass: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
    marginTop: 2,
  },
  trajArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE1',
  },
  detailLabel: {
    fontSize: Typography.xs,
    color: Colors.muted,
  },
  detailValue: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.ink,
  },
  justificationBox: {
    backgroundColor: Colors.paper,
    padding: Spacing.md,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  justificationLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.muted,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  justificationText: {
    fontSize: Typography.xs,
    fontStyle: 'italic',
    color: Colors.ink,
    lineHeight: 18,
  },
  actionForm: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
  },
  actionFormHeader: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: Colors.ink,
    marginBottom: Spacing.md,
  },
  formGroup: {
    marginBottom: Spacing.md,
  },
  inputLabel: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.ink,
    marginBottom: 4,
  },
  requiredStar: {
    color: Colors.brick,
  },
  inputHint: {
    fontSize: 10,
    color: Colors.muted,
    marginTop: 3,
  },
  textInput: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.xs,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.paper,
    fontSize: Typography.xs,
    color: Colors.ink,
  },
  textArea: {
    minHeight: 70,
    paddingTop: Spacing.xs,
    textAlignVertical: 'top',
  },
  actionBtnGroup: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
  },
  approveBtn: {
    backgroundColor: Colors.linkGreen,
  },
  approveBtnText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  rejectBtn: {
    backgroundColor: Colors.sand,
    borderWidth: 1,
    borderColor: Colors.brick,
  },
  rejectBtnText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.brick,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  historicalDecisionBox: {
    padding: Spacing.md,
    backgroundColor: Colors.sand,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: Spacing.md,
    gap: 4,
  },
  historicalHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.muted,
    letterSpacing: 0.6,
  },
  historicalDetail: {
    fontSize: Typography.xs,
    color: Colors.ink,
  },
});
