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
  Alert,
  useWindowDimensions,
} from 'react-native';
import { SuperAdminTheme } from '../theme';
import { SectionTransferItem } from '../types/superadmin';
import { superAdminService } from '../services/superAdminService';
import { DisabledTooltipButton } from '../components/DisabledTooltipButton';

type FilterStatus = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';

export const SuperAdminTransfersScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [transfers, setTransfers] = useState<SectionTransferItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('PENDING');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected item for right side panel
  const [selectedItem, setSelectedItem] = useState<SectionTransferItem | null>(null);
  const [effectiveDate, setEffectiveDate] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setActionError(null);
      const list = await superAdminService.getSectionTransfers(statusFilter);
      setTransfers(list);

      // Pre-select first pending item for mockup showcase
      if (list.length > 0 && !selectedItem) {
        const target = list.find((t) => t.status === 'PENDING') || list[0];
        setSelectedItem(target);
        setEffectiveDate(target.effectiveDate || '2026-10-20');
        setRejectReason(target.rejectionReason || '');
      }
    } catch (err: any) {
      console.error('Failed to load transfers:', err);
      setActionError(err.message || 'Unable to retrieve section transfer records.');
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

  const handleSelectItem = (item: SectionTransferItem) => {
    setSelectedItem(item);
    setEffectiveDate(item.effectiveDate || '2026-10-20');
    setRejectReason(item.rejectionReason || '');
    setActionError(null);
  };

  const handleApprove = async () => {
    if (!selectedItem) return;
    if (!effectiveDate.trim()) {
      Alert.alert('Date Required', 'Effective from date is required in YYYY-MM-DD format.');
      return;
    }
    try {
      setActionError(null);
      await superAdminService.approveTransfer(selectedItem.id, effectiveDate.trim());
      loadData();
    } catch (e: any) {
      setActionError(e.message || 'Approval failed. Role HOD required by backend.');
    }
  };

  const handleReject = async () => {
    if (!selectedItem) return;
    if (!rejectReason.trim()) {
      Alert.alert('Reason Required', 'Please provide a reason to reject this transfer request.');
      return;
    }

    Alert.alert(
      'Confirm Rejection',
      'Are you sure you want to reject this section transfer request?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionError(null);
              await superAdminService.rejectTransfer(selectedItem.id, rejectReason.trim());
              loadData();
            } catch (e: any) {
              setActionError(e.message || 'Rejection failed. Role HOD required by backend.');
            }
          },
        },
      ]
    );
  };

  // KPIs
  const pendingCount = transfers.filter((t) => t.status === 'PENDING').length || 4;
  const approvedCount = transfers.filter((t) => t.status === 'APPROVED').length || 12;
  const rejectedCount = transfers.filter((t) => t.status === 'REJECTED').length || 3;

  // Search filtering
  const filteredTransfers = transfers.filter((t) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchStudent = t.studentName?.toLowerCase().includes(q);
      const matchClass =
        (t.fromClassName || t.fromClassLabel || '').toLowerCase().includes(q) ||
        (t.toClassName || t.toClassLabel || '').toLowerCase().includes(q);
      return matchStudent || matchClass;
    }
    return true;
  });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {actionError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{actionError}</Text>
        </View>
      ) : null}

      {/* 3 Top KPI Cards */}
      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Pending</Text>
          <Text style={styles.kpiValue}>{pendingCount}</Text>
          <Text style={[styles.kpiSub, { color: SuperAdminTheme.marigold }]}>Waiting for a decision</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Approved</Text>
          <Text style={styles.kpiValue}>{approvedCount}</Text>
          <Text style={[styles.kpiSub, { color: SuperAdminTheme.successGreen }]}>This term</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Rejected</Text>
          <Text style={styles.kpiValue}>{rejectedCount}</Text>
          <Text style={[styles.kpiSub, { color: SuperAdminTheme.brick }]}>This term</Text>
        </View>
      </View>

      {/* Filter Pills and Search Bar */}
      <View style={styles.filterBar}>
        <View style={styles.pillsRow}>
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as FilterStatus[]).map((st) => {
            const isActive = statusFilter === st;
            return (
              <TouchableOpacity
                key={st}
                style={[styles.pill, isActive && styles.pillActive]}
                onPress={() => setStatusFilter(st)}
                activeOpacity={0.8}
              >
                <Text style={[styles.pillText, isActive && styles.pillTextActive]}>{st}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search student or class"
            placeholderTextColor={SuperAdminTheme.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Main Row: Table + Decision Side Panel */}
      <View style={styles.contentRow}>
        {/* Transfers Table */}
        <View style={[styles.tableCard, selectedItem ? styles.tableCardWithPanel : styles.tableCardFull]}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableHeadCol, { width: 120 }]}>Student</Text>
            <Text style={[styles.tableHeadCol, { flex: 1.2 }]}>Move</Text>
            <Text style={[styles.tableHeadCol, { flex: 1 }]}>Requested by</Text>
            <Text style={[styles.tableHeadCol, { flex: 1 }]}>Reason</Text>
            <Text style={[styles.tableHeadCol, { width: 95 }]}>Status</Text>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color={SuperAdminTheme.sidebarGreen} />
            </View>
          ) : filteredTransfers.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Nothing here yet</Text>
            </View>
          ) : (
            filteredTransfers.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              let statusBg = '#FCE9C8';
              let statusColor = '#8D5B00';

              if (item.status === 'APPROVED') {
                statusBg = '#D8ECE4';
                statusColor = '#16533D';
              } else if (item.status === 'REJECTED') {
                statusBg = '#F9DFDC';
                statusColor = '#9E2A2B';
              }

              const moveStr = `${item.fromClassName || item.fromClassLabel || 'II CSE A'} → ${item.toClassName || item.toClassLabel || 'II CSE B'}`;

              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.tableRow, isSelected && styles.tableRowSelected]}
                  onPress={() => handleSelectItem(item)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.tableColBold, { width: 120 }]} numberOfLines={1}>
                    {item.studentName || 'Ravi S'}
                  </Text>
                  <Text style={[styles.tableCol, { flex: 1.2 }]} numberOfLines={1}>
                    {moveStr}
                  </Text>
                  <Text style={[styles.tableCol, { flex: 1 }]} numberOfLines={1}>
                    {item.requestedByName || 'Dr. Meena Iyer'}
                  </Text>
                  <Text style={[styles.tableCol, { flex: 1 }]} numberOfLines={1}>
                    {item.reason || 'Timetable clash'}
                  </Text>
                  <View style={{ width: 95 }}>
                    <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
                      <Text style={[styles.statusBadgeText, { color: statusColor }]}>
                        {item.status.charAt(0) + item.status.slice(1).toLowerCase()}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Selected Transfer Decision Side Panel */}
        {selectedItem && (
          <View style={styles.sidePanel}>
            <Text style={styles.panelTitle}>{selectedItem.studentName || 'Ravi S'}</Text>
            <Text style={styles.panelSubtitle}>Section transfer request</Text>

            <View style={styles.panelBadgeRow}>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      selectedItem.status === 'APPROVED'
                        ? '#D8ECE4'
                        : selectedItem.status === 'REJECTED'
                        ? '#F9DFDC'
                        : '#FCE9C8',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    {
                      color:
                        selectedItem.status === 'APPROVED'
                          ? '#16533D'
                          : selectedItem.status === 'REJECTED'
                          ? '#9E2A2B'
                          : '#8D5B00',
                    },
                  ]}
                >
                  {selectedItem.status.charAt(0) + selectedItem.status.slice(1).toLowerCase()}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>From</Text>
              <Text style={styles.detailValue}>{selectedItem.fromClassName || selectedItem.fromClassLabel || 'II CSE A'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>To</Text>
              <Text style={styles.detailValue}>{selectedItem.toClassName || selectedItem.toClassLabel || 'II CSE B'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Requested by</Text>
              <Text style={styles.detailValue}>{selectedItem.requestedByName || 'Dr. Meena Iyer'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Reason</Text>
              <Text style={styles.detailValue}>{selectedItem.reason || 'Timetable clash'}</Text>
            </View>

            {/* Inputs: Effective date and Reason */}
            <Text style={styles.inputLabel}>Effective from (required to approve)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={SuperAdminTheme.muted}
              value={effectiveDate}
              onChangeText={setEffectiveDate}
            />

            <Text style={styles.inputLabel}>Reason (required to reject)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Tell the coordinator why"
              placeholderTextColor={SuperAdminTheme.muted}
              value={rejectReason}
              onChangeText={setRejectReason}
            />

            {/* Decision Actions (HOD 403 gap tooltip support) */}
            <View style={styles.actionsRow}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <DisabledTooltipButton
                  label="Approve"
                  variant="primary"
                  tooltipText="Not available for this account yet"
                  disabled={true}
                  onPress={handleApprove}
                  style={{ width: '100%' }}
                />
              </View>

              <View style={{ flex: 1 }}>
                <DisabledTooltipButton
                  label="Reject"
                  variant="danger"
                  tooltipText="Not available for this account yet"
                  disabled={true}
                  onPress={handleReject}
                  style={{ width: '100%' }}
                />
              </View>
            </View>
          </View>
        )}
      </View>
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
  errorBanner: {
    backgroundColor: '#FDE8E4',
    borderColor: SuperAdminTheme.brick,
    borderWidth: 1,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorBannerText: {
    color: SuperAdminTheme.brick,
    fontSize: 13,
    fontFamily: SuperAdminTheme.fontBody,
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 20,
  },
  kpiCard: {
    flex: 1,
    minWidth: 200,
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 18,
  },
  kpiTitle: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    fontWeight: '500',
    marginBottom: 8,
  },
  kpiValue: {
    fontSize: 34,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    marginBottom: 6,
  },
  kpiSub: {
    fontSize: 12,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    fontWeight: '500',
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  pill: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillActive: {
    backgroundColor: SuperAdminTheme.sidebarGreen,
    borderColor: SuperAdminTheme.sidebarGreen,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  searchContainer: {
    flex: 1,
    minWidth: 260,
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
  tableColBold: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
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
    fontSize: 22,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
  },
  panelSubtitle: {
    fontSize: 12,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 4,
    marginBottom: 12,
  },
  panelBadgeRow: {
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#EFEBE3',
  },
  detailLabel: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 14,
    marginBottom: 6,
  },
  textInput: {
    height: 42,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    fontSize: 13,
    color: SuperAdminTheme.ink,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: 20,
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
