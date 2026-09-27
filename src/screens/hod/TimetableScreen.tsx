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
import {
  DayOfWeek,
  TimetableVersion,
  TimetableModificationRequest,
  SaturdayScheduleConfig,
} from '../../types/hod';
import { mockHODService } from '../../services/mock/mockHODService';

export const TimetableScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const departmentId = currentUser?.departmentId || 'dept-cse';
  const hodStaffId = currentUser?.staffId || 'HOD001';
  const hodName = currentUser?.fullName || 'Dr. K. Meenakshi';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Active Tab: Timetable Overview vs Modification Requests vs Versions
  const [viewTab, setViewTab] = useState<'OVERVIEW' | 'REQUESTS' | 'SATURDAY' | 'VERSIONS'>('OVERVIEW');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Monday');

  const [timetableVersions, setTimetableVersions] = useState<TimetableVersion[]>([]);
  const [activeTimetable, setActiveTimetable] = useState<TimetableVersion | null>(null);
  const [requests, setRequests] = useState<TimetableModificationRequest[]>([]);
  const [saturdayConfig, setSaturdayConfig] = useState<SaturdayScheduleConfig | null>(null);

  // Saturday Config Modal
  const [saturdayModalVisible, setSaturdayModalVisible] = useState(false);
  const [isSatWorking, setIsSatWorking] = useState(true);
  const [satFollowsDay, setSatFollowsDay] = useState<DayOfWeek>('Tuesday');
  const [satReason, setSatReason] = useState('');

  // Reject Request Modal
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<TimetableModificationRequest | null>(null);
  const [requestRejectReason, setRequestRejectReason] = useState('');
  const [actionInProgress, setActionInProgress] = useState(false);

  const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const loadData = useCallback(async () => {
    try {
      const [versions, active, reqList, sat] = await Promise.all([
        mockHODService.getTimetableVersions(departmentId),
        mockHODService.getActiveTimetable(departmentId),
        mockHODService.getTimetableRequests(departmentId),
        mockHODService.getSaturdayScheduleConfig(),
      ]);
      setTimetableVersions(versions);
      setActiveTimetable(active);
      setRequests(reqList);
      setSaturdayConfig(sat);
      if (sat) {
        setIsSatWorking(sat.isWorkingDay);
        setSatFollowsDay(sat.followsWeekday || 'Tuesday');
        setSatReason(sat.reason || '');
      }
    } catch (e) {
      console.error('Failed to load timetable data', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [departmentId]);

  useEffect(() => {
    loadData();
    const unsub = mockHODService.subscribe(() => {
      loadData();
    });
    return unsub;
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Day slots from active timetable
  const daySlots = (activeTimetable?.slots || []).filter((s) => s.dayOfWeek === selectedDay);

  // Handle Approve Request
  const handleApproveRequest = async (req: TimetableModificationRequest) => {
    Alert.alert(
      'Approve Timetable Modification',
      `Approve schedule swap for ${req.facultyName} (${req.className} • ${req.subjectCode}) from ${req.currentDay} ${req.currentPeriodId} to ${req.requestedDay} ${req.requestedPeriodId}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve Swap',
          style: 'default',
          onPress: async () => {
            try {
              setActionInProgress(true);
              await mockHODService.approveTimetableRequest(req.id, hodStaffId, hodName);
              Alert.alert('Approved', `Timetable change approved. Affected faculty and students notified.`);
              loadData();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Approval failed.');
            } finally {
              setActionInProgress(false);
            }
          },
        },
      ]
    );
  };

  // Handle Reject Request
  const openRejectRequest = (req: TimetableModificationRequest) => {
    setSelectedRequest(req);
    setRequestRejectReason('');
    setRejectModalVisible(true);
  };

  const handleConfirmRejectRequest = async () => {
    if (!requestRejectReason.trim()) {
      Alert.alert('Validation Error', 'A rejection reason is required.');
      return;
    }
    if (!selectedRequest) return;

    try {
      setActionInProgress(true);
      await mockHODService.rejectTimetableRequest(selectedRequest.id, requestRejectReason.trim(), hodStaffId, hodName);
      setRejectModalVisible(false);
      Alert.alert('Request Rejected', `Notification sent to ${selectedRequest.facultyName}.`);
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Rejection failed.');
    } finally {
      setActionInProgress(false);
    }
  };

  // Save Saturday Config
  const handleSaveSaturday = async () => {
    try {
      setActionInProgress(true);
      await mockHODService.setSaturdayScheduleConfig(
        {
          isWorkingDay: isSatWorking,
          followsWeekday: isSatWorking ? satFollowsDay : undefined,
          reason: isSatWorking ? undefined : satReason.trim() || 'Department holiday',
        },
        hodStaffId,
        hodName
      );
      setSaturdayModalVisible(false);
      Alert.alert(
        'Saturday Configured',
        isSatWorking
          ? `Saturday will follow the ${satFollowsDay} master timetable.`
          : 'Saturday declared as non-working day.'
      );
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save Saturday schedule.');
    } finally {
      setActionInProgress(false);
    }
  };

  const pendingRequestsCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.title}>Department Timetable Master</Text>
            <Text style={styles.subtitle}>
              Master course delivery schedules, version control, and temporary Saturday scheduling
            </Text>
          </View>

          <TouchableOpacity
            style={styles.satBtn}
            onPress={() => setSaturdayModalVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
            <Text style={styles.satBtnText}>Saturday Setup</Text>
          </TouchableOpacity>
        </View>

        {/* Navigation Tabs */}
        <View style={styles.viewTabsRow}>
          <TouchableOpacity
            style={[styles.viewTabBtn, viewTab === 'OVERVIEW' && styles.viewTabBtnActive]}
            onPress={() => setViewTab('OVERVIEW')}
          >
            <Text style={[styles.viewTabText, viewTab === 'OVERVIEW' && styles.viewTabTextActive]}>
              Master Schedule
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.viewTabBtn, viewTab === 'REQUESTS' && styles.viewTabBtnActive]}
            onPress={() => setViewTab('REQUESTS')}
          >
            <Text style={[styles.viewTabText, viewTab === 'REQUESTS' && styles.viewTabTextActive]}>
              Requests ({pendingRequestsCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.viewTabBtn, viewTab === 'SATURDAY' && styles.viewTabBtnActive]}
            onPress={() => setViewTab('SATURDAY')}
          >
            <Text style={[styles.viewTabText, viewTab === 'SATURDAY' && styles.viewTabTextActive]}>
              Saturday Config
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.viewTabBtn, viewTab === 'VERSIONS' && styles.viewTabBtnActive]}
            onPress={() => setViewTab('VERSIONS')}
          >
            <Text style={[styles.viewTabText, viewTab === 'VERSIONS' && styles.viewTabTextActive]}>
              Versions ({timetableVersions.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching department schedules...</Text>
        </View>
      ) : viewTab === 'OVERVIEW' ? (
        /* ----------------------------------------------------------- */
        /* TAB 1: MASTER SCHEDULE OVERVIEW */
        /* ----------------------------------------------------------- */
        <View>
          {/* Active Version Info Card */}
          <View style={styles.versionCard}>
            <View style={styles.versionCardRow}>
              <View>
                <Text style={styles.versionTitle}>
                  Active Timetable: {activeTimetable?.versionNumber || 'v1.0'}
                </Text>
                <Text style={styles.versionSub}>{activeTimetable?.notes || 'Master Semester Schedule'}</Text>
              </View>
              <Badge label="ACTIVE VERSION" variant="success" size="sm" />
            </View>
          </View>

          {/* Day of Week Selector */}
          <View style={styles.daySelector}>
            {DAYS.map((day) => (
              <TouchableOpacity
                key={day}
                style={[styles.dayBtn, selectedDay === day && styles.dayBtnActive]}
                onPress={() => setSelectedDay(day)}
              >
                <Text style={[styles.dayText, selectedDay === day && styles.dayTextActive]}>
                  {day.slice(0, 3)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Slots List */}
          {daySlots.length === 0 ? (
            <EmptyState
              icon="calendar-outline"
              title={`No Slots for ${selectedDay}`}
              description="No master timetable sessions scheduled on this day."
            />
          ) : (
            <View style={styles.slotsList}>
              {daySlots.map((slot) => (
                <View key={slot.id} style={styles.slotCard}>
                  <View style={styles.slotTimeBox}>
                    <Text style={styles.slotPeriod}>{slot.periodId}</Text>
                    <Text style={styles.slotTime}>{slot.isLab ? 'Lab Slot' : 'Lecture'}</Text>
                  </View>

                  <View style={styles.slotDetails}>
                    <View style={styles.slotTopRow}>
                      <Text style={styles.subjectText}>{slot.subjectName}</Text>
                      <Badge label={slot.className} variant="primary" size="sm" />
                    </View>
                    <View style={styles.slotMetaRow}>
                      <Text style={styles.slotMeta}>👤 {slot.facultyName}</Text>
                      <Text style={styles.metaDivider}>•</Text>
                      <Text style={styles.slotMeta}>📍 {slot.room}</Text>
                      <Text style={styles.metaDivider}>•</Text>
                      <Text style={styles.slotMeta}>{slot.subjectCode}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      ) : viewTab === 'REQUESTS' ? (
        /* ----------------------------------------------------------- */
        /* TAB 2: FACULTY TIMETABLE MODIFICATION REQUESTS */
        /* ----------------------------------------------------------- */
        <View>
          {requests.length === 0 ? (
            <EmptyState
              icon="checkmark-circle-outline"
              iconColor={Colors.presentDark}
              title="No Pending Timetable Requests"
              description="Faculty members have not submitted any pending schedule slot change requests."
            />
          ) : (
            <View style={styles.requestsList}>
              {requests.map((req) => {
                const isPending = req.status === 'PENDING';
                const isApproved = req.status === 'APPROVED';

                return (
                  <View key={req.id} style={styles.requestCard}>
                    <View style={styles.reqTopRow}>
                      <View>
                        <Text style={styles.reqFacultyName}>{req.facultyName}</Text>
                        <Text style={styles.reqClassSub}>{req.className} • {req.subjectCode}</Text>
                      </View>
                      <Badge
                        label={req.status}
                        variant={isPending ? 'warning' : isApproved ? 'success' : 'error'}
                        size="sm"
                      />
                    </View>

                    {/* Swap Diagram */}
                    <View style={styles.swapBox}>
                      <View style={styles.swapNode}>
                        <Text style={styles.swapNodeLabel}>Current Slot</Text>
                        <Text style={styles.swapNodeVal}>{req.currentDay} • {req.currentPeriodId}</Text>
                      </View>
                      <Ionicons name="swap-horizontal" size={20} color={Colors.primary} />
                      <View style={styles.swapNode}>
                        <Text style={styles.swapNodeLabel}>Requested Slot</Text>
                        <Text style={[styles.swapNodeVal, { color: Colors.primaryDark }]}>
                          {req.requestedDay} • {req.requestedPeriodId}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.reqReasonLabel}>Justification:</Text>
                    <Text style={styles.reqReasonText}>{req.reason}</Text>

                    {isPending && (
                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={styles.approveBtn}
                          onPress={() => handleApproveRequest(req)}
                          activeOpacity={0.8}
                          disabled={actionInProgress}
                        >
                          <Ionicons name="checkmark-circle" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
                          <Text style={styles.approveBtnText}>Approve Swap</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.rejectBtn}
                          onPress={() => openRejectRequest(req)}
                          activeOpacity={0.8}
                          disabled={actionInProgress}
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
        </View>
      ) : viewTab === 'SATURDAY' ? (
        /* ----------------------------------------------------------- */
        /* TAB 3: SATURDAY SCHEDULE CONFIGURATION */
        /* ----------------------------------------------------------- */
        <View style={styles.satCard}>
          <View style={styles.satCardHeader}>
            <Ionicons name="calendar-outline" size={28} color={Colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.satCardTitle}>Upcoming Saturday Scheduling</Text>
              <Text style={styles.satCardSub}>
                Per academic policy, HOD configures working Saturdays on Fridays and specifies the weekday timetable it will follow.
              </Text>
            </View>
          </View>

          <View style={styles.satStatusBox}>
            <Text style={styles.satStatusLabel}>Current Decision for {saturdayConfig?.date || 'Upcoming Saturday'}:</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
              <Badge
                label={saturdayConfig?.isWorkingDay ? 'WORKING DAY' : 'DECLARED HOLIDAY'}
                variant={saturdayConfig?.isWorkingDay ? 'success' : 'neutral'}
                size="md"
              />
              {saturdayConfig?.isWorkingDay && (
                <Text style={styles.satFollowsText}>
                  Follows: <Text style={{ fontWeight: '800', color: Colors.primaryDark }}>{saturdayConfig.followsWeekday}</Text> Timetable
                </Text>
              )}
            </View>
            {!saturdayConfig?.isWorkingDay && saturdayConfig?.reason && (
              <Text style={styles.satReasonNote}>Reason: {saturdayConfig.reason}</Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.satUpdateBtn}
            onPress={() => setSaturdayModalVisible(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.satUpdateBtnText}>Modify Saturday Decision</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* ----------------------------------------------------------- */
        /* TAB 4: TIMETABLE VERSIONS */
        /* ----------------------------------------------------------- */
        <View style={styles.versionsList}>
          {timetableVersions.map((v) => (
            <View key={v.id} style={styles.versionListItem}>
              <View style={styles.versionListHeader}>
                <View>
                  <Text style={styles.versionNumber}>{v.versionNumber}</Text>
                  <Text style={styles.versionMeta}>Effective from: {v.effectiveFrom}</Text>
                </View>
                <Badge
                  label={v.status}
                  variant={v.status === 'ACTIVE' ? 'success' : v.status === 'DRAFT' ? 'warning' : 'neutral'}
                  size="sm"
                />
              </View>
              {v.notes && <Text style={styles.versionNotes}>{v.notes}</Text>}
              <Text style={styles.versionSlotCount}>
                Contains {v.slots.length} scheduled classroom and laboratory slots
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SATURDAY CONFIG MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={saturdayModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Configure Saturday Schedule</Text>
                <Text style={styles.modalSub}>Temporary mapping for upcoming Saturday</Text>
              </View>
              <TouchableOpacity onPress={() => setSaturdayModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {/* Toggle Working / Non-Working */}
            <Text style={styles.inputLabel}>Is Saturday a Working Day?</Text>
            <View style={styles.modalChoiceRow}>
              <TouchableOpacity
                style={[styles.modalChoiceBtn, isSatWorking && styles.modalChoiceBtnActive]}
                onPress={() => setIsSatWorking(true)}
              >
                <Ionicons name="checkmark-circle" size={16} color={isSatWorking ? Colors.textInverse : Colors.textMuted} />
                <Text style={[styles.modalChoiceText, isSatWorking && styles.modalChoiceTextActive]}>
                  Working Day
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalChoiceBtn, !isSatWorking && styles.modalChoiceBtnActive]}
                onPress={() => setIsSatWorking(false)}
              >
                <Ionicons name="close-circle" size={16} color={!isSatWorking ? Colors.textInverse : Colors.textMuted} />
                <Text style={[styles.modalChoiceText, !isSatWorking && styles.modalChoiceTextActive]}>
                  Declared Holiday
                </Text>
              </TouchableOpacity>
            </View>

            {isSatWorking ? (
              <View style={{ marginTop: 12 }}>
                <Text style={styles.inputLabel}>Select Weekday Timetable Saturday Follows</Text>
                <View style={styles.dayPickRow}>
                  {DAYS.map((day) => (
                    <TouchableOpacity
                      key={day}
                      style={[styles.dayPickBtn, satFollowsDay === day && styles.dayPickBtnActive]}
                      onPress={() => setSatFollowsDay(day)}
                    >
                      <Text style={[styles.dayPickText, satFollowsDay === day && styles.dayPickTextActive]}>
                        {day}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : (
              <View style={{ marginTop: 12 }}>
                <Text style={styles.inputLabel}>Reason for Declaring Holiday</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Compensatory leave / College festival / Maintenance"
                  placeholderTextColor={Colors.textMuted}
                  value={satReason}
                  onChangeText={setSatReason}
                />
              </View>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setSaturdayModalVisible(false)}
                disabled={actionInProgress}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleSaveSaturday}
                disabled={actionInProgress}
              >
                <Text style={styles.modalConfirmBtnText}>
                  {actionInProgress ? 'Saving...' : 'Save Decision'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ------------------------------------------------------------- */}
      {/* REJECT MODIFICATION REQUEST MODAL */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={rejectModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: Colors.absentDark }]}>Reject Slot Request</Text>
                <Text style={styles.modalSub}>{selectedRequest?.facultyName}</Text>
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
              placeholder="e.g. Requested slot conflicts with shared department computer lab reservation."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
              value={requestRejectReason}
              onChangeText={setRequestRejectReason}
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
                style={[styles.modalConfirmRejectBtn, !requestRejectReason.trim() && { opacity: 0.5 }]}
                onPress={handleConfirmRejectRequest}
                disabled={!requestRejectReason.trim() || actionInProgress}
              >
                <Text style={styles.modalConfirmRejectBtnText}>
                  {actionInProgress ? 'Processing...' : 'Confirm Rejection'}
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
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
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
  satBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  satBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  viewTabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  viewTabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  viewTabBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  viewTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  viewTabTextActive: {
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
  versionCard: {
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  versionCardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  versionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  versionSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  daySelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  dayBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  dayBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dayText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  dayTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  slotsList: {
    gap: 10,
  },
  slotCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 12,
  },
  slotTimeBox: {
    width: 65,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotPeriod: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  slotTime: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
  slotDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  slotTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  subjectText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    flex: 1,
  },
  slotMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  slotMeta: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  metaDivider: {
    fontSize: 10,
    color: Colors.textMuted,
  },

  // Tab 2: Requests
  requestsList: {
    gap: 12,
  },
  requestCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  reqTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reqFacultyName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  reqClassSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  swapBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 8,
    marginVertical: 6,
  },
  swapNode: {
    flex: 1,
  },
  swapNodeLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  swapNodeVal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 1,
  },
  reqReasonLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 4,
  },
  reqReasonText: {
    fontSize: 12,
    color: Colors.text,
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
    paddingVertical: 9,
    borderRadius: 8,
  },
  approveBtnText: {
    color: Colors.textInverse,
    fontSize: 12,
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
    paddingVertical: 9,
    borderRadius: 8,
  },
  rejectBtnText: {
    color: Colors.absentDark,
    fontSize: 12,
    fontWeight: '700',
  },

  // Tab 3: Saturday
  satCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
  },
  satCardHeader: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  satCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  satCardSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  satStatusBox: {
    backgroundColor: Colors.surfaceSubtle,
    padding: 14,
    borderRadius: 10,
    marginBottom: 16,
  },
  satStatusLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  satFollowsText: {
    fontSize: 13,
    color: Colors.text,
  },
  satReasonNote: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 6,
  },
  satUpdateBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  satUpdateBtnText: {
    color: Colors.textInverse,
    fontSize: 13,
    fontWeight: '700',
  },

  // Tab 4: Versions
  versionsList: {
    gap: 10,
  },
  versionListItem: {
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  versionListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  versionNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  versionMeta: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  versionNotes: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 6,
  },
  versionSlotCount: {
    fontSize: 11,
    color: Colors.primaryDark,
    fontWeight: '600',
    marginTop: 4,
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
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  modalChoiceRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modalChoiceBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  modalChoiceBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  modalChoiceText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalChoiceTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  dayPickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  dayPickBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dayPickBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dayPickText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  dayPickTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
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
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  modalConfirmBtnText: {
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
