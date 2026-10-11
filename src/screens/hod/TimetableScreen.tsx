import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  Platform,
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
  TimetableSlot,
} from '../../types/hod';
import { mockHODService } from '../../services/mock/mockHODService';
import {
  TimetableUploadModal,
  TimetableUploadPayload,
} from '../../components/timetable/TimetableUploadModal';
import { TimetableSlotModal } from '../../components/timetable/TimetableSlotModal';
import { WeeklyTimetableGrid } from '../../components/timetable/WeeklyTimetableGrid';

export const TimetableScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const departmentId = currentUser?.departmentId || 'dept-cse';
  const hodStaffId = currentUser?.staffId || 'HOD001';
  const hodName = currentUser?.fullName || 'Dr. K. Meenakshi';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Active Navigation Tab
  const [viewTab, setViewTab] = useState<'OVERVIEW' | 'REQUESTS' | 'SATURDAY' | 'VERSIONS'>('OVERVIEW');
  const [viewMode, setViewMode] = useState<'GRID' | 'CARDS'>('GRID');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Monday');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('ALL');

  // Timetable State
  const [timetableVersions, setTimetableVersions] = useState<TimetableVersion[]>([]);
  const [activeTimetable, setActiveTimetable] = useState<TimetableVersion | null>(null);
  const [requests, setRequests] = useState<TimetableModificationRequest[]>([]);
  const [saturdayConfig, setSaturdayConfig] = useState<SaturdayScheduleConfig | null>(null);

  // Upload Timetable Modal State
  const [uploadModalVisible, setUploadModalVisible] = useState(false);

  // Slot Edit / Add Modal State
  const [slotModalVisible, setSlotModalVisible] = useState(false);
  const [slotToEdit, setSlotToEdit] = useState<TimetableSlot | null>(null);
  const [defaultDayForAdd, setDefaultDayForAdd] = useState<DayOfWeek>('Monday');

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

  // Distinct Classes list
  const availableClasses = useMemo(() => {
    const fromSlots = Array.from(new Set(activeTimetable?.slots.map((s) => s.className) || []));
    if (fromSlots.length > 0) return fromSlots;
    return ['CSE III-A', 'CSE III-B', 'CSE II-A', 'CSE II-B', 'CSE IV-A'];
  }, [activeTimetable]);

  // Day slots from active timetable
  const activeSlots = activeTimetable?.slots || [];
  const filteredDaySlots = activeSlots.filter((s) => {
    const matchDay = s.dayOfWeek === selectedDay;
    const matchClass = selectedClassFilter === 'ALL' || s.className === selectedClassFilter;
    return matchDay && matchClass;
  });

  // ---------------------------------------------------------------------------
  // TIMETABLE UPLOAD HANDLER
  // ---------------------------------------------------------------------------
  const handleUploadTimetable = async (payload: TimetableUploadPayload) => {
    try {
      setActionInProgress(true);
      const newVersion = await mockHODService.uploadTimetable(
        {
          departmentId,
          versionNumber: payload.versionNumber,
          notes: payload.notes,
          effectiveFrom: payload.effectiveFrom,
          academicYear: payload.academicYear,
          semester: payload.semester,
          slots: payload.slots,
          makeActive: payload.makeActive,
        },
        hodStaffId,
        hodName
      );

      Alert.alert(
        'Weekly Timetable Set Successfully! 🚀',
        `Version ${newVersion.versionNumber} containing ${newVersion.slots.length} period slots has been configured and ${payload.makeActive ? 'activated' : 'saved as draft'}.`
      );
      await loadData();
    } catch (err: any) {
      Alert.alert('Upload Error', err.message || 'Failed to upload weekly timetable.');
      throw err;
    } finally {
      setActionInProgress(false);
    }
  };

  // ---------------------------------------------------------------------------
  // SLOT ADD / EDIT / DELETE HANDLERS
  // ---------------------------------------------------------------------------
  const handleOpenAddSlot = (day: DayOfWeek = 'Monday') => {
    setSlotToEdit(null);
    setDefaultDayForAdd(day);
    setSlotModalVisible(true);
  };

  const handleOpenEditSlot = (slot: TimetableSlot) => {
    setSlotToEdit(slot);
    setSlotModalVisible(true);
  };

  const handleSaveSlot = async (slotData: Omit<TimetableSlot, 'id'>, slotId?: string) => {
    if (!activeTimetable) {
      Alert.alert('Error', 'No active timetable found to update.');
      return;
    }

    try {
      setActionInProgress(true);
      if (slotId) {
        await mockHODService.updateTimetableSlot(
          activeTimetable.id,
          { ...slotData, id: slotId },
          hodStaffId,
          hodName
        );
        Alert.alert('Slot Updated', `Updated ${slotData.periodId} (${slotData.subjectCode}) on ${slotData.dayOfWeek}.`);
      } else {
        await mockHODService.addTimetableSlot(
          activeTimetable.id,
          slotData,
          hodStaffId,
          hodName
        );
        Alert.alert('Slot Added', `Added ${slotData.periodId} (${slotData.subjectCode}) on ${slotData.dayOfWeek}.`);
      }
      await loadData();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save slot.');
      throw err;
    } finally {
      setActionInProgress(false);
    }
  };

  const handleDeleteSlot = (slot: TimetableSlot) => {
    if (!activeTimetable) return;

    Alert.alert(
      'Delete Timetable Slot',
      `Are you sure you want to delete ${slot.periodId} • ${slot.subjectCode} (${slot.subjectName}) for ${slot.className} on ${slot.dayOfWeek}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Slot',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionInProgress(true);
              await mockHODService.deleteTimetableSlot(
                activeTimetable.id,
                slot.id,
                hodStaffId,
                hodName
              );
              Alert.alert('Slot Removed', `Slot deleted from active timetable.`);
              await loadData();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete slot.');
            } finally {
              setActionInProgress(false);
            }
          },
        },
      ]
    );
  };

  // ---------------------------------------------------------------------------
  // TIMETABLE VERSION MANAGEMENT HANDLERS
  // ---------------------------------------------------------------------------
  const handleActivateVersion = (version: TimetableVersion) => {
    Alert.alert(
      'Activate Weekly Timetable',
      `Set ${version.versionNumber} (${version.notes || 'Master Schedule'}) as the current ACTIVE timetable for the department?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Activate Now',
          style: 'default',
          onPress: async () => {
            try {
              setActionInProgress(true);
              await mockHODService.setActiveTimetableVersion(version.id, hodStaffId, hodName);
              Alert.alert('Active Version Updated', `${version.versionNumber} is now active.`);
              await loadData();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Activation failed.');
            } finally {
              setActionInProgress(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteVersion = (version: TimetableVersion) => {
    Alert.alert(
      'Delete Timetable Version',
      `Delete version ${version.versionNumber}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionInProgress(true);
              await mockHODService.deleteTimetableVersion(version.id, hodStaffId, hodName);
              Alert.alert('Deleted', `Version ${version.versionNumber} has been removed.`);
              await loadData();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete version.');
            } finally {
              setActionInProgress(false);
            }
          },
        },
      ]
    );
  };

  // ---------------------------------------------------------------------------
  // CSV EXPORT HANDLER
  // ---------------------------------------------------------------------------
  const handleExportCsv = () => {
    if (!activeTimetable || activeTimetable.slots.length === 0) {
      Alert.alert('Export Notice', 'No timetable slots found to export.');
      return;
    }

    const header = 'Day,Period,Class,SubjectCode,SubjectName,FacultyId,FacultyName,Room,IsLab';
    const rows = activeTimetable.slots.map((s) =>
      `"${s.dayOfWeek}","${s.periodId}","${s.className}","${s.subjectCode}","${s.subjectName}","${s.facultyId}","${s.facultyName}","${s.room}",${!!s.isLab}`
    );
    const csvString = [header, ...rows].join('\n');

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `timetable_${activeTimetable.versionNumber.replace(/\s+/g, '_')}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      Alert.alert(
        'CSV Generated',
        `Successfully generated CSV with ${activeTimetable.slots.length} rows for ${activeTimetable.versionNumber}.`
      );
    }
  };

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
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Department Timetable Master</Text>
            <Text style={styles.subtitle}>
              Master course delivery schedules, weekly timetable setup & version control
            </Text>
          </View>

          {/* Action Buttons Row */}
          <View style={styles.headerActionBtns}>
            {/* Primary CTA: Upload Timetable */}
            <TouchableOpacity
              style={styles.uploadBtn}
              onPress={() => setUploadModalVisible(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="cloud-upload" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
              <Text style={styles.uploadBtnText}>Upload Timetable</Text>
            </TouchableOpacity>

            {/* Add Single Slot */}
            <TouchableOpacity
              style={styles.addSlotBtn}
              onPress={() => handleOpenAddSlot(selectedDay)}
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle-outline" size={16} color={Colors.primary} style={{ marginRight: 4 }} />
              <Text style={styles.addSlotBtnText}>Add Slot</Text>
            </TouchableOpacity>

            {/* Export CSV */}
            <TouchableOpacity
              style={styles.exportBtn}
              onPress={handleExportCsv}
              activeOpacity={0.8}
            >
              <Ionicons name="download-outline" size={16} color={Colors.text} style={{ marginRight: 4 }} />
              <Text style={styles.exportBtnText}>Export</Text>
            </TouchableOpacity>

            {/* Saturday Setup */}
            <TouchableOpacity
              style={styles.satBtn}
              onPress={() => setSaturdayModalVisible(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="calendar-outline" size={15} color={Colors.text} style={{ marginRight: 4 }} />
              <Text style={styles.satBtnText}>Saturday</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Navigation Tabs */}
        <View style={styles.viewTabsRow}>
          <TouchableOpacity
            style={[styles.viewTabBtn, viewTab === 'OVERVIEW' && styles.viewTabBtnActive]}
            onPress={() => setViewTab('OVERVIEW')}
          >
            <Text style={[styles.viewTabText, viewTab === 'OVERVIEW' && styles.viewTabTextActive]}>
              Master Schedule ({activeSlots.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.viewTabBtn, viewTab === 'REQUESTS' && styles.viewTabBtnActive]}
            onPress={() => setViewTab('REQUESTS')}
          >
            <Text style={[styles.viewTabText, viewTab === 'REQUESTS' && styles.viewTabTextActive]}>
              Change Requests ({pendingRequestsCount})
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
          {/* Active Version Info Banner & Upload Shortcut */}
          <View style={styles.versionCard}>
            <View style={styles.versionCardRow}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <Text style={styles.versionTitle}>
                    {activeTimetable?.versionNumber || 'Master Weekly Schedule'}
                  </Text>
                  <Badge label="ACTIVE WEEKLY TIMETABLE" variant="success" size="sm" />
                </View>
                <Text style={styles.versionSub}>
                  {activeTimetable?.notes || 'Master Semester Schedule'} • Effective from {activeTimetable?.effectiveFrom || 'Current Academic Week'}
                </Text>
                <Text style={styles.versionStatsText}>
                  {activeSlots.length} scheduled periods ({activeSlots.filter((s) => !s.isLab).length} lectures, {activeSlots.filter((s) => s.isLab).length} labs) across {availableClasses.length} class sections
                </Text>
              </View>

              <TouchableOpacity
                style={styles.cardUploadBtn}
                onPress={() => setUploadModalVisible(true)}
              >
                <Ionicons name="cloud-upload-outline" size={16} color={Colors.primaryDark} style={{ marginRight: 4 }} />
                <Text style={styles.cardUploadBtnText}>Set New Week</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Controls Bar: View Toggle (Grid vs Cards) & Class Filters */}
          <View style={styles.controlsBar}>
            {/* View Mode Toggle */}
            <View style={styles.viewModeToggle}>
              <TouchableOpacity
                style={[styles.viewModeBtn, viewMode === 'GRID' && styles.viewModeBtnActive]}
                onPress={() => setViewMode('GRID')}
              >
                <Ionicons
                  name="grid"
                  size={14}
                  color={viewMode === 'GRID' ? Colors.textInverse : Colors.textSecondary}
                  style={{ marginRight: 4 }}
                />
                <Text style={[styles.viewModeText, viewMode === 'GRID' && styles.viewModeTextActive]}>
                  Weekly Matrix Grid
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.viewModeBtn, viewMode === 'CARDS' && styles.viewModeBtnActive]}
                onPress={() => setViewMode('CARDS')}
              >
                <Ionicons
                  name="list"
                  size={14}
                  color={viewMode === 'CARDS' ? Colors.textInverse : Colors.textSecondary}
                  style={{ marginRight: 4 }}
                />
                <Text style={[styles.viewModeText, viewMode === 'CARDS' && styles.viewModeTextActive]}>
                  Day Cards
                </Text>
              </TouchableOpacity>
            </View>

            {/* Class Filter Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.classChipsScroll}>
              <TouchableOpacity
                style={[styles.classChip, selectedClassFilter === 'ALL' && styles.classChipActive]}
                onPress={() => setSelectedClassFilter('ALL')}
              >
                <Text style={[styles.classChipText, selectedClassFilter === 'ALL' && styles.classChipTextActive]}>
                  All Classes
                </Text>
              </TouchableOpacity>

              {availableClasses.map((cls) => (
                <TouchableOpacity
                  key={cls}
                  style={[styles.classChip, selectedClassFilter === cls && styles.classChipActive]}
                  onPress={() => setSelectedClassFilter(cls)}
                >
                  <Text style={[styles.classChipText, selectedClassFilter === cls && styles.classChipTextActive]}>
                    {cls}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* RENDERING BASED ON VIEW MODE */}
          {viewMode === 'GRID' ? (
            /* --- WEEKLY GRID MATRIX VIEW --- */
            <View>
              <WeeklyTimetableGrid
                slots={activeSlots}
                selectedClass={selectedClassFilter}
                onEditSlot={handleOpenEditSlot}
                onDeleteSlot={handleDeleteSlot}
                onAddSlotForCell={(day, periodId) => handleOpenAddSlot(day)}
                isSaturdayWorking={!!saturdayConfig?.isWorkingDay}
              />
            </View>
          ) : (
            /* --- DAY CARDS VIEW --- */
            <View>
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
                    <Text style={[styles.dayCountText, selectedDay === day && styles.dayCountTextActive]}>
                      {activeSlots.filter((s) => s.dayOfWeek === day).length}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Day Header with Quick Add */}
              <View style={styles.dayHeaderRow}>
                <Text style={styles.daySectionTitle}>
                  {selectedDay} Schedule ({filteredDaySlots.length} sessions)
                </Text>
                <TouchableOpacity
                  style={styles.addSlotMiniBtn}
                  onPress={() => handleOpenAddSlot(selectedDay)}
                >
                  <Ionicons name="add" size={14} color={Colors.primary} style={{ marginRight: 2 }} />
                  <Text style={styles.addSlotMiniText}>Add Slot for {selectedDay.slice(0, 3)}</Text>
                </TouchableOpacity>
              </View>

              {/* Slots List */}
              {filteredDaySlots.length === 0 ? (
                <EmptyState
                  icon="calendar-outline"
                  title={`No Scheduled Slots for ${selectedDay}`}
                  description="No teaching periods found matching your active filter. Use 'Upload Timetable' or 'Add Slot' to configure schedule."
                />
              ) : (
                <View style={styles.slotsList}>
                  {filteredDaySlots.map((slot) => (
                    <View key={slot.id} style={styles.slotCard}>
                      <View style={styles.slotTimeBox}>
                        <Text style={styles.slotPeriod}>{slot.periodId}</Text>
                        <Text style={styles.slotTime}>{slot.isLab ? 'Lab Slot' : 'Lecture'}</Text>
                      </View>

                      <View style={styles.slotDetails}>
                        <View style={styles.slotTopRow}>
                          <Text style={styles.subjectText}>{slot.subjectName}</Text>
                          <Badge
                            label={slot.className}
                            variant={slot.isLab ? 'secondary' : 'primary'}
                            size="sm"
                          />
                        </View>
                        <View style={styles.slotMetaRow}>
                          <Text style={styles.slotMeta}>👤 {slot.facultyName}</Text>
                          <Text style={styles.metaDivider}>•</Text>
                          <Text style={styles.slotMeta}>📍 {slot.room}</Text>
                          <Text style={styles.metaDivider}>•</Text>
                          <Text style={styles.slotMeta}>{slot.subjectCode}</Text>
                        </View>
                      </View>

                      {/* Card Action Buttons */}
                      <View style={styles.cardActions}>
                        <TouchableOpacity
                          style={styles.cardActionBtn}
                          onPress={() => handleOpenEditSlot(slot)}
                        >
                          <Ionicons name="pencil" size={16} color={Colors.primary} />
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.cardActionBtn}
                          onPress={() => handleDeleteSlot(slot)}
                        >
                          <Ionicons name="trash-outline" size={16} color={Colors.absentDark} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}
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
                Per academic policy, HOD configures working Saturdays and specifies the weekday timetable it will follow.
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
        /* TAB 4: TIMETABLE VERSIONS CONTROL */
        /* ----------------------------------------------------------- */
        <View style={styles.versionsList}>
          {timetableVersions.map((v) => {
            const isActive = v.status === 'ACTIVE';

            return (
              <View key={v.id} style={[styles.versionListItem, isActive && styles.versionListItemActive]}>
                <View style={styles.versionListHeader}>
                  <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={styles.versionNumber}>{v.versionNumber}</Text>
                      <Badge
                        label={v.status}
                        variant={isActive ? 'success' : v.status === 'DRAFT' ? 'warning' : 'neutral'}
                        size="sm"
                      />
                    </View>
                    <Text style={styles.versionMeta}>Effective from: {v.effectiveFrom}</Text>
                  </View>

                  {/* Activation / Deletion Controls */}
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {!isActive && (
                      <TouchableOpacity
                        style={styles.activateVersionBtn}
                        onPress={() => handleActivateVersion(v)}
                      >
                        <Ionicons name="checkmark-done" size={14} color={Colors.textInverse} style={{ marginRight: 4 }} />
                        <Text style={styles.activateVersionBtnText}>Activate</Text>
                      </TouchableOpacity>
                    )}

                    {!isActive && (
                      <TouchableOpacity
                        style={styles.deleteVersionBtn}
                        onPress={() => handleDeleteVersion(v)}
                      >
                        <Ionicons name="trash-outline" size={14} color={Colors.absentDark} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {v.notes && <Text style={styles.versionNotes}>{v.notes}</Text>}
                <Text style={styles.versionSlotCount}>
                  Contains {v.slots.length} scheduled classroom and laboratory sessions
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TIMETABLE UPLOAD MODAL */}
      {/* ------------------------------------------------------------- */}
      <TimetableUploadModal
        visible={uploadModalVisible}
        onClose={() => setUploadModalVisible(false)}
        onUploadSuccess={handleUploadTimetable}
        departmentId={departmentId}
      />

      {/* ------------------------------------------------------------- */}
      {/* TIMETABLE SLOT MODAL (ADD / EDIT) */}
      {/* ------------------------------------------------------------- */}
      <TimetableSlotModal
        visible={slotModalVisible}
        onClose={() => setSlotModalVisible(false)}
        slotToEdit={slotToEdit}
        defaultDay={defaultDayForAdd}
        onSave={handleSaveSlot}
        departmentClasses={availableClasses}
      />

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
    maxWidth: 960,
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
    flexWrap: 'wrap',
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
    marginBottom: 10,
  },
  headerActionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  uploadBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  addSlotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  addSlotBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  exportBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  satBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  satBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  viewTabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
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
    gap: 10,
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
  versionStatsText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primaryDark,
    marginTop: 4,
  },
  cardUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  cardUploadBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  viewModeToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  viewModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  viewModeBtnActive: {
    backgroundColor: Colors.primary,
  },
  viewModeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  viewModeTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  classChipsScroll: {
    flexGrow: 0,
  },
  classChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: 6,
  },
  classChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  classChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  classChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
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
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  dayTextActive: {
    color: Colors.textInverse,
  },
  dayCountText: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
  dayCountTextActive: {
    color: Colors.textInverse,
    opacity: 0.85,
  },
  dayHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  daySectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  addSlotMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: Colors.primaryLight,
  },
  addSlotMiniText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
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
  cardActions: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderLeftWidth: 1,
    borderLeftColor: Colors.border,
    paddingLeft: 10,
  },
  cardActionBtn: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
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
    fontWeight: '600',
    color: Colors.textMuted,
  },
  swapNodeVal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  reqReasonLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 6,
  },
  reqReasonText: {
    fontSize: 12,
    color: Colors.text,
    marginTop: 2,
    lineHeight: 16,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.presentDark,
    paddingVertical: 9,
    borderRadius: 8,
  },
  approveBtnText: {
    color: Colors.textInverse,
    fontSize: 13,
    fontWeight: '700',
  },
  rejectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  rejectBtnText: {
    color: Colors.absentDark,
    fontSize: 13,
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
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  satCardTitle: {
    fontSize: 16,
    fontWeight: '800',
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
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  satStatusLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  satFollowsText: {
    fontSize: 13,
    color: Colors.text,
  },
  satReasonNote: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 8,
  },
  satUpdateBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  satUpdateBtnText: {
    color: Colors.textInverse,
    fontWeight: '700',
    fontSize: 13,
  },

  // Tab 4: Versions
  versionsList: {
    gap: 12,
  },
  versionListItem: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  versionListItemActive: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
    backgroundColor: '#F8FAFC',
  },
  versionListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  versionNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  versionMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  activateVersionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryDark,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  activateVersionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  deleteVersionBtn: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  versionNotes: {
    fontSize: 12,
    color: Colors.text,
    marginVertical: 4,
    lineHeight: 16,
  },
  versionSlotCount: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 4,
  },

  // Modals Shared
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 500,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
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
    marginBottom: 12,
  },
  modalChoiceBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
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
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  dayPickBtnActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  dayPickText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  dayPickTextActive: {
    color: Colors.primaryDark,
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
    height: 80,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalConfirmBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  modalConfirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  modalConfirmRejectBtn: {
    backgroundColor: Colors.absentDark,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  modalConfirmRejectBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
  },
});
