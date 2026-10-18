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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../theme/colors';
import { Badge } from '../../components/common/Badge';
import { AttendanceSession, Department } from '../../types/attendance';
import { superAdminService } from '../services/superAdminService';
import { AttendanceStorage } from '../../services/attendanceStorage';
import { formatDateIST } from '../../utils/dateTime';

type AttendanceViewTab = 'LOGS' | 'HOLIDAYS';

interface CalendarEvent {
  day: number;
  dateStr: string;
  title: string;
  type: 'HOLIDAY' | 'WORKING_SATURDAY';
  orderFollowed?: string;
  reason: string;
}

export const SuperAdminAttendanceScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AttendanceViewTab>('LOGS');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectPromptVisible, setRejectPromptVisible] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Calendar State for October 2026 (matching 30-Web-Holidays-and-Saturdays.png)
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([
    { day: 2, dateStr: '2026-10-02', title: 'Gandhi Jayanti', type: 'HOLIDAY', reason: 'National Gazetted Holiday' },
    { day: 10, dateStr: '2026-10-10', title: 'Working Saturday (Monday Order)', type: 'WORKING_SATURDAY', orderFollowed: 'Monday Time Table', reason: 'Compensatory shift for storm day' },
    { day: 20, dateStr: '2026-10-20', title: 'Ayutha Pooja', type: 'HOLIDAY', reason: 'Festival Institutional Holiday' },
    { day: 21, dateStr: '2026-10-21', title: 'Vijaya Dasami', type: 'HOLIDAY', reason: 'State Festival Holiday' },
    { day: 24, dateStr: '2026-10-24', title: 'Working Saturday (Friday Order)', type: 'WORKING_SATURDAY', orderFollowed: 'Friday Time Table', reason: 'Internal Assessment prep shift' },
    { day: 31, dateStr: '2026-10-31', title: 'Deepavali Eve', type: 'HOLIDAY', reason: 'Festival Holiday' },
  ]);

  // Add event modal state
  const [addEventModal, setAddEventModal] = useState(false);
  const [newDayNum, setNewDayNum] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<'HOLIDAY' | 'WORKING_SATURDAY'>('HOLIDAY');
  const [newReason, setNewReason] = useState('');

  const loadSessions = async () => {
    try {
      setLoading(true);
      const [list, depts] = await Promise.all([
        superAdminService.getAllAttendanceSessions({
          departmentId: selectedDept,
          status: selectedStatus,
          searchQuery,
        }),
        AttendanceStorage.getDepartments(),
      ]);
      setSessions(list);
      setDepartments(depts);
    } catch (e) {
      console.error('Failed to load attendance in super admin', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, [selectedDept, selectedStatus, searchQuery]);

  const onRefresh = () => {
    setRefreshing(true);
    loadSessions();
  };

  const handleAcceptSession = async (sessionId: string) => {
    setActionLoading(true);
    setActionFeedback(null);
    try {
      await superAdminService.updateSessionStatus(sessionId, 'ACCEPTED');
      setActionFeedback({ type: 'success', message: 'Attendance session reviewed and accepted.' });
      await loadSessions();
      if (selectedSession && selectedSession.id === sessionId) {
        setSelectedSession({ ...selectedSession, academicStatus: 'ACCEPTED', status: 'ACCEPTED' });
      }
    } catch (err: any) {
      setActionFeedback({ type: 'error', message: err?.message || 'Failed to accept session.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectSession = async (sessionId: string) => {
    if (!rejectReason.trim()) {
      Alert.alert('Reason Required', 'Please specify a reason for rejecting this attendance submission.');
      return;
    }
    setActionLoading(true);
    setActionFeedback(null);
    try {
      await superAdminService.updateSessionStatus(sessionId, 'REJECTED');
      setActionFeedback({ type: 'success', message: 'Attendance session rejected and returned to faculty.' });
      setRejectPromptVisible(false);
      setRejectReason('');
      await loadSessions();
      if (selectedSession && selectedSession.id === sessionId) {
        setSelectedSession({
          ...selectedSession,
          academicStatus: 'REJECTED',
          status: 'REJECTED',
          rejectionReason: rejectReason,
        });
      }
    } catch (err: any) {
      setActionFeedback({ type: 'error', message: err?.message || 'Failed to reject session.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleFinalizeSession = async (sessionId: string) => {
    setActionLoading(true);
    setActionFeedback(null);
    try {
      const res = await superAdminService.finalizeAttendanceSession(sessionId);
      setActionFeedback({ type: 'success', message: res.message });
      await loadSessions();
      if (selectedSession && selectedSession.id === sessionId) {
        setSelectedSession({ ...selectedSession, academicStatus: 'FINAL' });
      }
    } catch (err: any) {
      setActionFeedback({ type: 'error', message: err?.message || 'Failed to lock session.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddEvent = () => {
    if (!newDayNum || !newTitle) {
      Alert.alert('Required Fields', 'Please enter a day of the month and title.');
      return;
    }
    const day = parseInt(newDayNum);
    if (isNaN(day) || day < 1 || day > 31) {
      Alert.alert('Invalid Day', 'Please enter a day between 1 and 31.');
      return;
    }

    const created: CalendarEvent = {
      day,
      dateStr: `2026-10-${day < 10 ? '0' + day : day}`,
      title: newTitle,
      type: newType,
      orderFollowed: newType === 'WORKING_SATURDAY' ? 'Monday Order' : undefined,
      reason: newReason || 'Approved by Principal & Administration',
    };

    setCalendarEvents((prev) => [...prev.filter((e) => e.day !== day), created].sort((a, b) => a.day - b.day));
    setAddEventModal(false);
    setNewDayNum('');
    setNewTitle('');
    setNewReason('');
    Alert.alert('Calendar Updated', `${created.title} added to October 2026.`);
  };

  // October 2026 starts on Thursday (index 3 if Monday=0)
  // Days in October: 31
  const startDayOffset = 3; // Thu
  const totalDays = 31;
  const calendarCells = [];
  for (let i = 0; i < startDayOffset; i++) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= totalDays; d++) {
    calendarCells.push(d);
  }

  return (
    <ScrollView
      style={styles.mainContainer}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* ── Top Header matching 30-Web-Holidays-and-Saturdays.png ── */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.pageTitle}>Attendance & academic calendar</Text>
          <Text style={styles.pageSubtitle}>
            Institutional attendance records, official holidays, and compensatory working Saturdays.
          </Text>
        </View>

        {activeTab === 'HOLIDAYS' ? (
          <TouchableOpacity
            style={styles.primaryAmberBtn}
            onPress={() => setAddEventModal(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar-outline" size={16} color="#132B23" />
            <Text style={styles.primaryAmberBtnText}>+ Add Special Day</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.primaryAmberBtn}
            onPress={() => setActiveTab('HOLIDAYS')}
            activeOpacity={0.8}
          >
            <Ionicons name="sunny-outline" size={16} color="#132B23" />
            <Text style={styles.primaryAmberBtnText}>Holidays & Saturdays</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Toggle Pills ── */}
      <View style={styles.togglePillRow}>
        <TouchableOpacity
          style={[styles.togglePill, activeTab === 'LOGS' && styles.togglePillActive]}
          onPress={() => setActiveTab('LOGS')}
          activeOpacity={0.8}
        >
          <Text style={[styles.togglePillText, activeTab === 'LOGS' && styles.togglePillTextActive]}>
            Roll Call Logs ({sessions.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.togglePill, activeTab === 'HOLIDAYS' && styles.togglePillActive]}
          onPress={() => setActiveTab('HOLIDAYS')}
          activeOpacity={0.8}
        >
          <Text style={[styles.togglePillText, activeTab === 'HOLIDAYS' && styles.togglePillTextActive]}>
            Holidays & Saturdays (October 2026)
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'HOLIDAYS' ? (
        /* ── Calendar Month View (30-Web-Holidays-and-Saturdays.png) ── */
        <View style={styles.calendarSection}>
          <View style={styles.calendarCard}>
            {/* Month Header */}
            <View style={styles.monthHeaderRow}>
              <View>
                <Text style={styles.monthTitle}>October 2026</Text>
                <Text style={styles.monthSubtitle}>Odd Semester 2026-27 · Institutional Master</Text>
              </View>
              <View style={styles.monthNavRow}>
                <TouchableOpacity style={styles.monthNavBtn}>
                  <Ionicons name="chevron-back" size={14} color="#1C1917" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.monthNavBtn}>
                  <Ionicons name="chevron-forward" size={14} color="#1C1917" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Days of week header */}
            <View style={styles.weekDaysRow}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w, i) => (
                <Text key={i} style={[styles.weekDayText, (w === 'Sat' || w === 'Sun') && { color: '#9E2A2B' }]}>
                  {w}
                </Text>
              ))}
            </View>

            {/* Calendar Grid */}
            <View style={styles.calendarGrid}>
              {calendarCells.map((dayNum, idx) => {
                if (dayNum === null) {
                  return <View key={idx} style={styles.emptyDayCell} />;
                }

                const event = calendarEvents.find((e) => e.day === dayNum);
                const isHoliday = event?.type === 'HOLIDAY';
                const isWorkingSat = event?.type === 'WORKING_SATURDAY';

                return (
                  <View
                    key={idx}
                    style={[
                      styles.dayCell,
                      isHoliday && styles.dayCellHoliday,
                      isWorkingSat && styles.dayCellWorkingSat,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNum,
                        isHoliday && styles.dayNumHoliday,
                        isWorkingSat && styles.dayNumWorkingSat,
                      ]}
                    >
                      {dayNum}
                    </Text>

                    {event && (
                      <View
                        style={[
                          styles.eventPill,
                          isHoliday ? styles.eventPillHoliday : styles.eventPillSat,
                        ]}
                      >
                        <Text
                          style={[
                            styles.eventPillText,
                            isHoliday ? styles.eventPillTextHoliday : styles.eventPillTextSat,
                          ]}
                          numberOfLines={1}
                        >
                          {event.title}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </View>

          {/* List of Special Days Card */}
          <View style={styles.legendCard}>
            <Text style={styles.legendCardTitle}>October 2026 Institutional Schedule</Text>
            <View style={styles.legendList}>
              {calendarEvents.map((evt) => (
                <View key={evt.day} style={styles.legendRow}>
                  <View style={styles.dateCircle}>
                    <Text style={styles.dateCircleNum}>{evt.day}</Text>
                    <Text style={styles.dateCircleMonth}>OCT</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.evtTitle}>{evt.title}</Text>
                    <Text style={styles.evtReason}>{evt.reason}</Text>
                    {evt.orderFollowed && (
                      <Text style={styles.orderBadgeText}>Timetable: {evt.orderFollowed}</Text>
                    )}
                  </View>
                  <Badge
                    label={evt.type === 'HOLIDAY' ? 'HOLIDAY' : 'WORKING SATURDAY'}
                    variant={evt.type === 'HOLIDAY' ? 'error' : 'success'}
                    size="sm"
                  />
                </View>
              ))}
            </View>
          </View>
        </View>
      ) : (
        /* ── Roll Call Logs Table View ── */
        <View style={styles.logsSection}>
          <View style={styles.filterCard}>
            <View style={styles.searchBar}>
              <Ionicons name="search" size={16} color="#78716C" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by faculty, subject, time slot, or department..."
                placeholderTextColor="#A8A29E"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color="#78716C" />
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.chipRow}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <TouchableOpacity
                  style={[styles.filterChip, selectedDept === 'ALL' && styles.filterChipActive]}
                  onPress={() => setSelectedDept('ALL')}
                >
                  <Text style={[styles.filterChipText, selectedDept === 'ALL' && styles.filterChipTextActive]}>
                    All Departments
                  </Text>
                </TouchableOpacity>
                {departments.map((d) => (
                  <TouchableOpacity
                    key={d.id}
                    style={[styles.filterChip, selectedDept === d.id && styles.filterChipActive]}
                    onPress={() => setSelectedDept(d.id)}
                  >
                    <Text style={[styles.filterChipText, selectedDept === d.id && styles.filterChipTextActive]}>
                      {d.code}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={[styles.chipRow, { marginTop: 8 }]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {['ALL', 'DRAFT', 'SUBMITTED', 'REJECTED', 'RESUBMITTED', 'ACCEPTED', 'FINAL'].map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.filterChip, selectedStatus === st && styles.filterChipActive]}
                    onPress={() => setSelectedStatus(st)}
                  >
                    <Text style={[styles.filterChipText, selectedStatus === st && styles.filterChipTextActive]}>
                      {st === 'ALL' ? 'All Lifecycle States' : st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>

          {/* Table */}
          <View style={styles.tableCard}>
            <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ minWidth: 780 }}>
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.th, { flex: 2 }]}>SESSION & SUBJECT</Text>
                  <Text style={[styles.th, { flex: 1.8 }]}>FACULTY</Text>
                  <Text style={[styles.th, { flex: 1.5 }]}>DEPT & CLASS</Text>
                  <Text style={[styles.th, { flex: 1.2 }]}>DATE & TIME</Text>
                  <Text style={[styles.th, { flex: 1.4, textAlign: 'center' }]}>ATTENDANCE (OD=P)</Text>
                  <Text style={[styles.th, { flex: 1.2, textAlign: 'right' }]}>STATUS</Text>
                </View>

                {sessions.length === 0 ? (
                  <View style={styles.emptyTableBox}>
                    <Ionicons name="clipboard-outline" size={32} color="#78716C" />
                    <Text style={styles.emptyTableTitle}>No attendance sessions found</Text>
                    <Text style={styles.emptyTableSub}>Nothing here yet for the selected filters.</Text>
                  </View>
                ) : (
                  sessions.map((s) => {
                    const effectivePresent = (s.presentCount || 0) + (s.odCount || 0);
                    const total = s.totalStudents || 0;
                    const pct = total > 0 ? Math.round((effectivePresent / total) * 100) : 0;
                    const st = s.academicStatus || s.status || 'DRAFT';
                    return (
                      <TouchableOpacity
                        key={s.id}
                        style={styles.tableRow}
                        onPress={() => setSelectedSession(s)}
                        activeOpacity={0.7}
                      >
                        {/* Subject */}
                        <View style={{ flex: 2 }}>
                          <Text style={styles.rowMainText}>{s.subjectCode || 'Session'}</Text>
                          <Text style={styles.rowSubText} numberOfLines={1}>{s.subjectName || (s as any).subjectId || 'Roll Call Session'}</Text>
                        </View>

                        {/* Faculty */}
                        <View style={{ flex: 1.8 }}>
                          <Text style={styles.rowMainText} numberOfLines={1}>{s.facultyName || 'Faculty'}</Text>
                          <Text style={styles.rowSubText}>{s.facultyId}</Text>
                        </View>

                        {/* Dept & Class */}
                        <View style={{ flex: 1.5 }}>
                          <Text style={styles.deptClassText}>
                            {s.departmentName || s.departmentId.replace('dept-', '').toUpperCase()}
                          </Text>
                          <Text style={styles.rowSubText}>Yr {s.year} · Sec {s.section}</Text>
                        </View>

                        {/* Date & Time */}
                        <View style={{ flex: 1.2 }}>
                          <Text style={styles.rowMainText}>{s.timeSlot?.split(' - ')[0] || s.periodId || 'Roll Call'}</Text>
                          <Text style={styles.rowSubText}>{formatDateIST(s.sessionDate)}</Text>
                        </View>

                        {/* Attendance */}
                        <View style={{ flex: 1.4, alignItems: 'center' }}>
                          <Text style={styles.attdCountText}>
                            {effectivePresent} / {total}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Text style={[styles.attdPctText, pct < 75 && { color: Colors.brick }]}>
                              {pct}%
                            </Text>
                            {(s.odCount || 0) > 0 && (
                              <Text style={{ fontSize: 10, color: Colors.muted }}>
                                (+{s.odCount} OD)
                              </Text>
                            )}
                          </View>
                        </View>

                        {/* Status */}
                        <View style={{ flex: 1.2, alignItems: 'flex-end' }}>
                          <Badge
                            label={st === 'FINAL' ? '🔒 FINAL' : st}
                            variant={
                              st === 'ACCEPTED' || st === 'FINAL'
                                ? 'success'
                                : st === 'SUBMITTED' || st === 'RESUBMITTED'
                                ? 'warning'
                                : st === 'REJECTED'
                                ? 'error'
                                : 'secondary'
                            }
                            size="sm"
                          />
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
            </ScrollView>

            <View style={styles.paginationFooter}>
              <Text style={styles.paginationText}>
                {sessions.length === 0
                  ? 'Showing 0 attendance records'
                  : `Showing 1-${sessions.length} of ${sessions.length} attendance records`}
              </Text>
              <View style={styles.pageBtnActive}>
                <Text style={styles.pageBtnTextActive}>1</Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* ── Add Event Modal ── */}
      <Modal visible={addEventModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Calendar Special Day</Text>
              <TouchableOpacity onPress={() => setAddEventModal(false)}>
                <Ionicons name="close" size={20} color="#1C1917" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalForm}>
              <Text style={styles.inputLabel}>Day of Month (1 - 31)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. 15"
                value={newDayNum}
                onChangeText={setNewDayNum}
                keyboardType="numeric"
              />

              <Text style={styles.inputLabel}>Day Title</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Founder's Commemoration Day"
                value={newTitle}
                onChangeText={setNewTitle}
              />

              <Text style={styles.inputLabel}>Classification</Text>
              <View style={styles.typeSelectorRow}>
                <TouchableOpacity
                  style={[styles.typeBtn, newType === 'HOLIDAY' && styles.typeBtnActive]}
                  onPress={() => setNewType('HOLIDAY')}
                >
                  <Text style={[styles.typeBtnText, newType === 'HOLIDAY' && styles.typeBtnTextActive]}>
                    Institutional Holiday
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.typeBtn, newType === 'WORKING_SATURDAY' && styles.typeBtnActive]}
                  onPress={() => setNewType('WORKING_SATURDAY')}
                >
                  <Text style={[styles.typeBtnText, newType === 'WORKING_SATURDAY' && styles.typeBtnTextActive]}>
                    Working Saturday
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Order / Reason</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Monday Timetable Order"
                value={newReason}
                onChangeText={setNewReason}
              />
            </View>

            <View style={styles.modalActionRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAddEventModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalSubmitBtn}
                onPress={handleAddEvent}
              >
                <Text style={styles.modalSubmitText}>Save to Calendar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Attendance Session Detail Modal ── */}
      <Modal visible={!!selectedSession} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: 640 }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>
                  {selectedSession?.subjectCode} · {selectedSession?.subjectName}
                </Text>
                <Text style={styles.modalSub}>
                  {selectedSession?.departmentName} · Year {selectedSession?.year} Section {selectedSession?.section}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setSelectedSession(null);
                  setActionFeedback(null);
                  setRejectPromptVisible(false);
                }}
                accessibilityLabel="Close session detail"
                style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name="close" size={22} color="#1C1917" />
              </TouchableOpacity>
            </View>

            {actionFeedback && (
              <View
                style={[
                  styles.feedbackBanner,
                  actionFeedback.type === 'success' ? styles.feedbackSuccess : styles.feedbackError,
                ]}
              >
                <Ionicons
                  name={actionFeedback.type === 'success' ? 'checkmark-circle' : 'alert-circle'}
                  size={16}
                  color={actionFeedback.type === 'success' ? Colors.linkGreen : Colors.brick}
                />
                <Text
                  style={[
                    styles.feedbackText,
                    { color: actionFeedback.type === 'success' ? Colors.linkGreen : Colors.brick },
                  ]}
                >
                  {actionFeedback.message}
                </Text>
              </View>
            )}

            {selectedSession && (
              <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator>
                {/* Status & Lifecycle Banner */}
                <View style={styles.sessionMetaGrid}>
                  <View style={styles.sessionMetaTile}>
                    <Text style={styles.metaLabel}>LIFECYCLE STATUS</Text>
                    <Badge
                      label={selectedSession.academicStatus === 'FINAL' ? '🔒 FINAL (Locked)' : (selectedSession.academicStatus || selectedSession.status || 'DRAFT')}
                      variant={
                        (selectedSession.academicStatus || selectedSession.status) === 'ACCEPTED' || selectedSession.academicStatus === 'FINAL'
                          ? 'success'
                          : (selectedSession.academicStatus || selectedSession.status) === 'SUBMITTED' || (selectedSession.academicStatus || selectedSession.status) === 'RESUBMITTED'
                          ? 'warning'
                          : 'error'
                      }
                      size="sm"
                    />
                  </View>

                  <View style={styles.sessionMetaTile}>
                    <Text style={styles.metaLabel}>FACULTY INSTRUCTOR</Text>
                    <Text style={styles.metaValue}>{selectedSession.facultyName}</Text>
                    <Text style={styles.metaSub}>{selectedSession.facultyId}</Text>
                  </View>

                  <View style={styles.sessionMetaTile}>
                    <Text style={styles.metaLabel}>DATE & TIME</Text>
                    <Text style={styles.metaValue}>{selectedSession.sessionDate}</Text>
                    <Text style={styles.metaSub}>{selectedSession.timeSlot || selectedSession.periodId}</Text>
                  </View>

                  <View style={styles.sessionMetaTile}>
                    <Text style={styles.metaLabel}>CALCULATED ATTENDANCE</Text>
                    {(() => {
                      const eff = (selectedSession.presentCount || 0) + (selectedSession.odCount || 0);
                      const tot = selectedSession.totalStudents || 0;
                      const rate = tot > 0 ? Math.round((eff / tot) * 100) : 0;
                      return (
                        <>
                          <Text style={[styles.metaValue, rate < 75 && { color: Colors.brick }]}>
                            {rate}%
                          </Text>
                          <Text style={styles.metaSub}>OD strictly counted as Present</Text>
                        </>
                      );
                    })()}
                  </View>
                </View>

                {/* Counts Breakdown Strip */}
                <View style={styles.countsBreakdownStrip}>
                  <View style={styles.countItem}>
                    <Text style={styles.countNumber}>{selectedSession.presentCount || 0}</Text>
                    <Text style={styles.countTitle}>Present</Text>
                  </View>
                  <View style={styles.countDivider} />
                  <View style={styles.countItem}>
                    <Text style={[styles.countNumber, { color: Colors.linkGreen }]}>{selectedSession.odCount || 0}</Text>
                    <Text style={styles.countTitle}>On Duty (OD=P)</Text>
                  </View>
                  <View style={styles.countDivider} />
                  <View style={styles.countItem}>
                    <Text style={[styles.countNumber, { color: Colors.brick }]}>{selectedSession.absentCount || 0}</Text>
                    <Text style={styles.countTitle}>Absent</Text>
                  </View>
                  <View style={styles.countDivider} />
                  <View style={styles.countItem}>
                    <Text style={styles.countNumber}>{selectedSession.totalStudents || 0}</Text>
                    <Text style={styles.countTitle}>Total Enrolled</Text>
                  </View>
                </View>

                {selectedSession.rejectionReason && (
                  <View style={styles.rejectionNoticeCard}>
                    <Ionicons name="alert-circle" size={16} color={Colors.brick} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rejectionNoticeTitle}>Rejection Reason:</Text>
                      <Text style={styles.rejectionNoticeText}>{selectedSession.rejectionReason}</Text>
                    </View>
                  </View>
                )}

                {/* Reject Reason Input Prompt */}
                {rejectPromptVisible && (
                  <View style={styles.rejectInputCard}>
                    <Text style={styles.rejectInputLabel}>Reason for Rejection:</Text>
                    <TextInput
                      style={styles.rejectInput}
                      placeholder="e.g. Discrepancy in roll count or period timetable"
                      value={rejectReason}
                      onChangeText={setRejectReason}
                      multiline
                    />
                    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                      <TouchableOpacity
                        style={styles.cancelRejectBtn}
                        onPress={() => setRejectPromptVisible(false)}
                      >
                        <Text style={styles.cancelRejectBtnText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.confirmRejectBtn}
                        onPress={() => handleRejectSession(selectedSession.id)}
                        disabled={actionLoading}
                      >
                        {actionLoading ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Text style={styles.confirmRejectBtnText}>Confirm Rejection</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </ScrollView>
            )}

            {/* Lifecycle Action Buttons */}
            {selectedSession && !rejectPromptVisible && (
              <View style={styles.sessionActionRow}>
                {selectedSession.academicStatus === 'FINAL' ? (
                  <View style={styles.lockedBanner}>
                    <Ionicons name="lock-closed" size={16} color={Colors.muted} />
                    <Text style={styles.lockedBannerText}>
                      This session is FINAL and locked in the audit trail. Edits cannot be made.
                    </Text>
                  </View>
                ) : (
                  <>
                    {(selectedSession.academicStatus === 'SUBMITTED' || selectedSession.academicStatus === 'RESUBMITTED') && (
                      <>
                        <TouchableOpacity
                          style={styles.rejectActionBtn}
                          onPress={() => setRejectPromptVisible(true)}
                          disabled={actionLoading}
                        >
                          <Ionicons name="close-circle-outline" size={16} color={Colors.brick} />
                          <Text style={styles.rejectActionBtnText}>Reject Review</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.acceptActionBtn}
                          onPress={() => handleAcceptSession(selectedSession.id)}
                          disabled={actionLoading}
                        >
                          {actionLoading ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <>
                              <Ionicons name="checkmark-circle-outline" size={16} color="#FFFFFF" />
                              <Text style={styles.acceptActionBtnText}>Accept Session</Text>
                            </>
                          )}
                        </TouchableOpacity>
                      </>
                    )}

                    {selectedSession.academicStatus === 'ACCEPTED' && (
                      <TouchableOpacity
                        style={styles.finalizeActionBtn}
                        onPress={() => handleFinalizeSession(selectedSession.id)}
                        disabled={actionLoading}
                      >
                        {actionLoading ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Ionicons name="lock-closed-outline" size={16} color="#FFFFFF" />
                            <Text style={styles.finalizeActionBtnText}>Lock as FINAL</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 60,
    gap: 18,
    maxWidth: 1340,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerLeft: {
    gap: 4,
  },
  pageTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#1C1917',
    fontFamily: Typography.fontFamilySerif,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    color: '#78716C',
    fontWeight: '500',
  },
  primaryAmberBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EAA338',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  primaryAmberBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#132B23',
  },
  togglePillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  togglePill: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: Radius.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
  },
  togglePillActive: {
    backgroundColor: '#132B23',
    borderColor: '#132B23',
  },
  togglePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#78716C',
  },
  togglePillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // ── Calendar Month View (30-Web-Holidays-and-Saturdays.png) ──
  calendarSection: {
    gap: 18,
  },
  calendarCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  monthHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  monthTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1C1917',
    fontFamily: Typography.fontFamilySerif,
  },
  monthSubtitle: {
    fontSize: 12,
    color: '#78716C',
    marginTop: 2,
  },
  monthNavRow: {
    flexDirection: 'row',
    gap: 6,
  },
  monthNavBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDaysRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F4EFE6',
    paddingBottom: 8,
    marginBottom: 6,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: '#78716C',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  emptyDayCell: {
    width: '14.28%',
    height: 72,
    padding: 4,
  },
  dayCell: {
    width: '14.28%',
    height: 72,
    borderWidth: 0.5,
    borderColor: '#F4EFE6',
    padding: 6,
    justifyContent: 'flex-start',
  },
  dayCellHoliday: {
    backgroundColor: '#FFF9F9',
  },
  dayCellWorkingSat: {
    backgroundColor: '#F6FCF9',
  },
  dayNum: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1C1917',
  },
  dayNumHoliday: {
    color: '#9E2A2B',
  },
  dayNumWorkingSat: {
    color: '#16533D',
  },
  eventPill: {
    marginTop: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 3,
  },
  eventPillHoliday: {
    backgroundColor: '#F9DFDC',
  },
  eventPillSat: {
    backgroundColor: '#D8ECE4',
  },
  eventPillText: {
    fontSize: 9,
    fontWeight: '700',
  },
  eventPillTextHoliday: {
    color: '#9E2A2B',
  },
  eventPillTextSat: {
    color: '#16533D',
  },

  // Legend Card
  legendCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    padding: 20,
    gap: 14,
  },
  legendCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1C1917',
    fontFamily: Typography.fontFamilySerif,
  },
  legendList: {
    gap: 12,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#FAF7F2',
  },
  dateCircle: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    backgroundColor: '#F4EFE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCircleNum: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1C1917',
    fontFamily: Typography.fontFamilySerif,
  },
  dateCircleMonth: {
    fontSize: 8,
    fontWeight: '800',
    color: '#78716C',
  },
  evtTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1C1917',
  },
  evtReason: {
    fontSize: 11,
    color: '#78716C',
    marginTop: 2,
  },
  orderBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16533D',
    marginTop: 2,
  },

  // ── Roll Call Logs Table ──
  logsSection: {
    gap: 16,
  },
  filterCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1C1917',
    outlineStyle: 'none' as any,
  },
  chipRow: {
    flexDirection: 'row',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: '#16533D',
    borderColor: '#16533D',
  },
  filterChipText: {
    fontSize: 12,
    color: '#78716C',
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  table: {
    overflow: 'hidden',
  },
  emptyTableBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyTableTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1C1917',
    marginTop: 8,
  },
  emptyTableSub: {
    fontSize: 12,
    color: '#78716C',
    marginTop: 2,
    textAlign: 'center',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F8F5EE',
    borderRadius: Radius.sm,
    marginBottom: 4,
  },
  th: {
    fontSize: 11,
    fontWeight: '700',
    color: '#78716C',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F4EFE6',
  },
  rowMainText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1C1917',
  },
  rowSubText: {
    fontSize: 11,
    color: '#78716C',
    marginTop: 2,
  },
  deptClassText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#16533D',
  },
  attdCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1C1917',
  },
  attdPctText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#16533D',
  },
  paginationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F4EFE6',
  },
  paginationText: {
    fontSize: 12,
    color: '#78716C',
  },
  pageBtnActive: {
    width: 26,
    height: 26,
    borderRadius: Radius.xs,
    backgroundColor: '#132B23',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnTextActive: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F4EFE6',
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1C1917',
    fontFamily: Typography.fontFamilySerif,
  },
  modalSub: {
    fontSize: 12,
    color: '#78716C',
    marginTop: 2,
  },
  modalForm: {
    gap: 10,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#44403C',
  },
  modalInput: {
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#1C1917',
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    alignItems: 'center',
  },
  typeBtnActive: {
    backgroundColor: '#132B23',
    borderColor: '#132B23',
  },
  typeBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#78716C',
  },
  typeBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#E8E2D8',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#78716C',
  },
  modalSubmitBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.md,
    backgroundColor: '#EAA338',
  },
  modalSubmitText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#132B23',
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginBottom: Spacing.xs,
  },
  feedbackSuccess: {
    backgroundColor: '#E8F5E9',
    borderColor: Colors.linkGreen,
  },
  feedbackError: {
    backgroundColor: '#FFEBEE',
    borderColor: Colors.brick,
  },
  feedbackText: {
    flex: 1,
    fontSize: Typography.xs,
    fontWeight: '600',
  },
  sessionMetaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  sessionMetaTile: {
    flex: 1,
    minWidth: 130,
    backgroundColor: Colors.sand,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.muted,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  metaValue: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: Colors.ink,
  },
  metaSub: {
    fontSize: 10,
    color: Colors.muted,
    marginTop: 1,
  },
  countsBreakdownStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  countItem: {
    flex: 1,
    alignItems: 'center',
  },
  countNumber: {
    fontSize: Typography.md,
    fontWeight: '800',
    color: Colors.ink,
  },
  countTitle: {
    fontSize: 10,
    color: Colors.muted,
    fontWeight: '600',
    marginTop: 2,
  },
  countDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
  rejectionNoticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: Colors.brick,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  rejectionNoticeTitle: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.brick,
  },
  rejectionNoticeText: {
    fontSize: Typography.xs,
    color: Colors.ink,
    marginTop: 2,
  },
  rejectInputCard: {
    backgroundColor: '#FFF8F8',
    borderWidth: 1,
    borderColor: Colors.brick,
    borderRadius: Radius.sm,
    padding: Spacing.md,
    marginTop: Spacing.sm,
  },
  rejectInputLabel: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.brick,
    marginBottom: 6,
  },
  rejectInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.xs,
    padding: Spacing.sm,
    fontSize: Typography.sm,
    color: Colors.ink,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  cancelRejectBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.sand,
    minHeight: 40,
    justifyContent: 'center',
  },
  cancelRejectBtnText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.muted,
  },
  confirmRejectBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.xs,
    backgroundColor: Colors.brick,
    minHeight: 40,
    justifyContent: 'center',
  },
  confirmRejectBtnText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sessionActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  rejectActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.brick,
    backgroundColor: Colors.sand,
    minHeight: 44,
  },
  rejectActionBtnText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.brick,
  },
  acceptActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.linkGreen,
    minHeight: 44,
  },
  acceptActionBtnText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  finalizeActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.chalkboard,
    minHeight: 44,
  },
  finalizeActionBtnText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  lockedBanner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    backgroundColor: Colors.sand,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  lockedBannerText: {
    fontSize: Typography.xs,
    color: Colors.muted,
    fontWeight: '600',
  },
});
