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
import { AttendanceSession, Department } from '../../types/attendance';
import { superAdminService } from '../services/superAdminService';
import { AttendanceStorage } from '../../services/attendanceStorage';
import { DisabledTooltipButton } from '../components/DisabledTooltipButton';

type StatusFilter = 'ALL' | 'DRAFT' | 'SUBMITTED' | 'ACCEPTED' | 'REJECTED' | 'FINAL';

export const SuperAdminAttendanceLogsScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  // Filters
  const [selectedDeptCode, setSelectedDeptCode] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected session for right side panel
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setActionError(null);
      const [list, depts] = await Promise.all([
        superAdminService.getAllAttendanceSessions({
          departmentId: selectedDeptCode !== 'ALL' ? selectedDeptCode : undefined,
          status: statusFilter !== 'ALL' ? statusFilter : undefined,
          searchQuery,
        }),
        AttendanceStorage.getDepartments(),
      ]);
      setSessions(list);
      setDepartments(depts);

      // Pre-select first session or submitted session for mockup showcase
      if (list.length > 0 && !selectedSession) {
        const target = list.find((s) => s.status === 'PENDING' || s.academicStatus === 'SUBMITTED') || list[0];
        setSelectedSession(target);
      }
    } catch (e: any) {
      console.error('Failed to load attendance logs in super admin', e);
      setActionError(e.message || 'Failed to load attendance logs');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDeptCode, statusFilter, searchQuery]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Backend gap handling (Super Admin returns 403 for review & finalize actions)
  const handleAccept = async (sessionId: string) => {
    try {
      setActionError(null);
      await superAdminService.updateSessionStatus(sessionId, 'ACCEPTED');
      loadData();
    } catch (e: any) {
      setActionError(e.message || 'Accept failed. Role HOD required by backend.');
    }
  };

  const handleReject = async (sessionId: string) => {
    if (!rejectReason.trim()) {
      Alert.alert('Reason Required', 'Please provide a reason to reject this attendance session.');
      return;
    }
    Alert.alert(
      'Confirm Rejection',
      'Are you sure you want to return this session to the faculty member for correction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionError(null);
              await superAdminService.updateSessionStatus(sessionId, 'REJECTED');
              loadData();
            } catch (e: any) {
              setActionError(e.message || 'Reject failed. Role HOD required by backend.');
            }
          },
        },
      ]
    );
  };

  const handleFinalize = async (sessionId: string) => {
    Alert.alert(
      'Confirm Finalize and Lock',
      'Are you sure you want to finalize this attendance session? Once locked, attendance records cannot be modified without institutional audit escalation.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Finalize and Lock',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionError(null);
              await superAdminService.updateSessionStatus(sessionId, 'FINAL');
              loadData();
            } catch (e: any) {
              setActionError(e.message || 'Finalize failed. Role HOD required by backend.');
            }
          },
        },
      ]
    );
  };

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

      {/* Top Filter and Search Bar */}
      <View style={styles.filterBar}>
        <TouchableOpacity
          style={styles.filterBtn}
          onPress={() => {
            const list = ['ALL', 'CSE', 'IT', 'ECE', 'EEE', 'MECH'];
            const curIdx = list.indexOf(selectedDeptCode);
            setSelectedDeptCode(list[(curIdx + 1) % list.length]);
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.filterBtnText}>
            {selectedDeptCode === 'ALL' ? 'Department' : selectedDeptCode}
          </Text>
        </TouchableOpacity>

        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search class or faculty"
            placeholderTextColor={SuperAdminTheme.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Filter Pills Row */}
      <View style={styles.pillsRow}>
        {(['ALL', 'DRAFT', 'SUBMITTED', 'ACCEPTED', 'REJECTED', 'FINAL'] as StatusFilter[]).map((st) => {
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

      {/* Main Content Row: Table + Side Panel */}
      <View style={styles.contentRow}>
        {/* Table Card */}
        <View style={[styles.tableCard, selectedSession ? styles.tableCardWithPanel : styles.tableCardFull]}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableHeadCol, { width: 80 }]}>Date</Text>
            <Text style={[styles.tableHeadCol, { width: 95 }]}>Class</Text>
            <Text style={[styles.tableHeadCol, { width: 65 }]}>Period</Text>
            <Text style={[styles.tableHeadCol, { flex: 1 }]}>Faculty</Text>
            <Text style={[styles.tableHeadCol, { width: 95 }]}>P / A / OD</Text>
            <Text style={[styles.tableHeadCol, { width: 100 }]}>Status</Text>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color={SuperAdminTheme.sidebarGreen} />
            </View>
          ) : sessions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Nothing here yet</Text>
            </View>
          ) : (
            sessions.map((sess) => {
              const isSelected = selectedSession?.id === sess.id;
              const dateStr = sess.sessionDate ? sess.sessionDate.slice(5) : '19 Oct';
              const present = sess.presentCount ?? 40;
              const absent = sess.absentCount ?? 3;
              const od = sess.odCount ?? 2;

              let statusBg = '#EFEBE3';
              let statusColor = '#6B655B';
              const normStatus = (sess.academicStatus || sess.status || 'DRAFT').toUpperCase();

              if (normStatus === 'SUBMITTED' || normStatus === 'PENDING') {
                statusBg = '#FCE9C8';
                statusColor = '#8D5B00';
              } else if (normStatus === 'ACCEPTED') {
                statusBg = '#D8ECE4';
                statusColor = '#16533D';
              } else if (normStatus === 'REJECTED') {
                statusBg = '#F9DFDC';
                statusColor = '#9E2A2B';
              } else if (normStatus === 'FINAL') {
                statusBg = '#D4E4E1';
                statusColor = '#1F4A42';
              }

              return (
                <TouchableOpacity
                  key={sess.id}
                  style={[styles.tableRow, isSelected && styles.tableRowSelected]}
                  onPress={() => setSelectedSession(sess)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.tableCol, { width: 80 }]}>{dateStr}</Text>
                  <Text style={[styles.tableColBold, { width: 95 }]}>
                    {sess.classCode || 'II CSE A'}
                  </Text>
                  <Text style={[styles.tableCol, { width: 65 }]}>P{sess.periodNumber || 1}</Text>
                  <Text style={[styles.tableCol, { flex: 1 }]} numberOfLines={1}>
                    {sess.facultyName || 'Dr. Rajesh Sharma'}
                  </Text>
                  <Text style={[styles.tableCol, { width: 95 }]}>
                    {present} / {absent} / {od}
                  </Text>
                  <View style={{ width: 100 }}>
                    <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
                      <Text style={[styles.statusBadgeText, { color: statusColor }]}>
                        {normStatus === 'PENDING' ? 'SUBMITTED' : normStatus}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Selected Session Side Panel */}
        {selectedSession && (
          <View style={styles.sidePanel}>
            <Text style={styles.panelTitle}>
              {selectedSession.classCode || 'II CSE A'} · P{selectedSession.periodNumber || 3}
            </Text>
            <Text style={styles.panelSubtitle}>
              {selectedSession.sessionDate || 'Mon 19 Oct'} · {selectedSession.facultyName || 'Dr. Rajesh Sharma'}
            </Text>

            <View style={styles.panelBadgeRow}>
              <View style={[styles.statusBadge, { backgroundColor: '#FCE9C8' }]}>
                <Text style={[styles.statusBadgeText, { color: '#8D5B00' }]}>
                  {selectedSession.academicStatus || selectedSession.status || 'SUBMITTED'}
                </Text>
              </View>
            </View>

            {/* Attendance breakdown */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Present</Text>
              <Text style={styles.detailValue}>{selectedSession.presentCount ?? 40}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Absent</Text>
              <Text style={styles.detailValue}>{selectedSession.absentCount ?? 3}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>On duty</Text>
              <Text style={styles.detailValue}>{selectedSession.odCount ?? 2}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Rate</Text>
              <Text style={styles.detailValue}>
                {Math.round(
                  (((selectedSession.presentCount ?? 40) + (selectedSession.odCount ?? 2)) /
                    Math.max(1, (selectedSession.presentCount ?? 40) + (selectedSession.absentCount ?? 3) + (selectedSession.odCount ?? 2))) *
                    100
                )}
                %
              </Text>
            </View>

            {/* Absent List */}
            <Text style={styles.absentSectionHeading}>ABSENT</Text>
            <View style={styles.absentList}>
              <Text style={styles.absentItem}>22CS002 · Divya S</Text>
              <Text style={styles.absentItem}>22CS009 · Hari V</Text>
            </View>

            {/* Reject reason input */}
            <Text style={styles.reasonLabel}>Reason (needed to reject)</Text>
            <TextInput
              style={styles.reasonInput}
              placeholder="Tell the faculty what to fix"
              placeholderTextColor={SuperAdminTheme.muted}
              value={rejectReason}
              onChangeText={setRejectReason}
            />

            {/* Actions: Accept, Reject, Finalize */}
            <View style={styles.actionsRow}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <DisabledTooltipButton
                  label="Accept"
                  variant="primary"
                  tooltipText="Not available for this account yet"
                  disabled={true}
                  onPress={() => handleAccept(selectedSession.id)}
                  style={{ width: '100%' }}
                />
              </View>
              <View style={{ flex: 1, marginRight: 6 }}>
                <DisabledTooltipButton
                  label="Reject"
                  variant="danger"
                  tooltipText="Not available for this account yet"
                  disabled={true}
                  onPress={() => handleReject(selectedSession.id)}
                  style={{ width: '100%' }}
                />
              </View>
              <View style={{ flex: 1.5 }}>
                <DisabledTooltipButton
                  label="Finalize and lock"
                  variant="outline"
                  tooltipText="Not available for this account yet"
                  disabled={true}
                  onPress={() => handleFinalize(selectedSession.id)}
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
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  filterBtn: {
    height: 44,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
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
  pillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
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
    fontSize: 20,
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
    paddingVertical: 8,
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
  absentSectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: SuperAdminTheme.muted,
    marginTop: 16,
    marginBottom: 8,
  },
  absentList: {
    marginBottom: 16,
    gap: 4,
  },
  absentItem: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
  },
  reasonLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    marginBottom: 6,
  },
  reasonInput: {
    height: 42,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    fontSize: 13,
    color: SuperAdminTheme.ink,
    marginBottom: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
