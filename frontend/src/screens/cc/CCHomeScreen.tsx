import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { mockCCService } from '../../services/mock/mockCCService';
import { mockTeachingService } from '../../services/mock/mockTeachingService';
import { PeriodScheduleService } from '../../utils/periodSchedule';
import { StudentLeaveODRecord, LeaveODType, CCAssignment } from '../../types/cc';
import { AttendanceSession } from '../../types/attendance';
import { Badge } from '../../components/common/Badge';

interface CCHomeScreenProps {
  onNavigateToAttendance: () => void;
  onNavigateToSchedule: () => void;
  onNavigateToOversight: () => void;
  onNavigateToProfile: () => void;
  onNavigateToNotifications?: () => void;
  onNavigateToRoster?: () => void;
  onNavigateToTransfers?: () => void;
  onNavigateToImport?: () => void;
}

export const CCHomeScreen: React.FC<CCHomeScreenProps> = ({
  onNavigateToAttendance,
  onNavigateToSchedule,
  onNavigateToOversight,
  onNavigateToProfile,
  onNavigateToNotifications,
  onNavigateToRoster,
  onNavigateToTransfers,
  onNavigateToImport,
}) => {
  const { currentUser } = useAuth();
  const staffId = currentUser?.staffId || 'CC001';
  const facultyName = currentUser?.fullName?.replace('Prof. ', '').replace('Dr. ', '') || 'Punitha';
  const classLabel = currentUser?.ccClassId || 'III CSE A';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [assignments, setAssignments] = useState<CCAssignment[]>([]);
  const [leaveODRecords, setLeaveODRecords] = useState<StudentLeaveODRecord[]>([]);
  const [todaySessions, setTodaySessions] = useState<AttendanceSession[]>([]);
  const [activeTab, setActiveTab] = useState<'ALL' | 'LEAVE' | 'OD'>('ALL');
  const [currentPeriodLabel, setCurrentPeriodLabel] = useState('');

  // Add Leave/OD Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [regNo, setRegNo] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [leaveType, setLeaveType] = useState<LeaveODType>('LEAVE');
  const [reason, setReason] = useState('');
  const [periodsText, setPeriodsText] = useState('Full Day (P1 - P7)');
  const [savingRecord, setSavingRecord] = useState(false);

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const loadData = useCallback(async () => {
    try {
      const [asgs, records, allSessions] = await Promise.all([
        mockCCService.getAssignmentsForCC(staffId),
        mockCCService.getLeaveODRecords(),
        mockTeachingService.getAllSessions(),
      ]);

      setAssignments(asgs);
      setLeaveODRecords(records);

      // Filter today's sessions for this CC's class (Year 3, CSE, Sec A)
      const todayDate = new Date().toISOString().split('T')[0];
      const classSessions = allSessions.filter((s) => {
        const matchesDate = s.sessionDate === todayDate;
        const matchesClass = s.year === 3 && s.section === 'A' && s.departmentId === 'dept-cse';
        return matchesDate && matchesClass;
      });
      setTodaySessions(classSessions);

      const { slot, statusText } = PeriodScheduleService.resolveCurrentSlot();
      setCurrentPeriodLabel(slot ? `${slot.id}: ${slot.name}` : statusText);
    } catch (e) {
      console.warn('Failed to load CC Home data', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [staffId]);

  useEffect(() => {
    loadData();
    const unsubCC = mockCCService.subscribe(loadData);
    const unsubTeaching = mockTeachingService.subscribe(loadData);
    const unsubPeriod = PeriodScheduleService.subscribe(() => {
      const { slot, statusText } = PeriodScheduleService.resolveCurrentSlot();
      setCurrentPeriodLabel(slot ? `${slot.id}: ${slot.name}` : statusText);
    });

    return () => {
      unsubCC();
      unsubTeaching();
      unsubPeriod();
    };
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Calculate live Attendance % for the class today
  const attendanceStats = useMemo(() => {
    const totalStudents = 45;
    if (todaySessions.length === 0) {
      return {
        percent: 96,
        present: 43,
        absent: 2,
        od: 0,
        total: totalStudents,
        sessionsCount: 0,
      };
    }

    let latestSess = todaySessions[0];
    for (const s of todaySessions) {
      if (s.createdAt > latestSess.createdAt) {
        latestSess = s;
      }
    }

    const present = latestSess.presentCount ?? 43;
    const absent = latestSess.absentCount ?? 2;
    const od = latestSess.odCount ?? 0;
    const total = latestSess.totalStudents || totalStudents;
    const rate = Math.round(((present + od) / (total || 1)) * 100);

    return {
      percent: rate || 96,
      present,
      absent,
      od,
      total,
      sessionsCount: todaySessions.length,
    };
  }, [todaySessions]);

  // Filter Leave/OD records by selected tab
  const filteredLeaveOD = useMemo(() => {
    if (activeTab === 'ALL') return leaveODRecords;
    return leaveODRecords.filter((r) => r.type === activeTab);
  }, [leaveODRecords, activeTab]);

  const leaveCount = useMemo(() => leaveODRecords.filter((r) => r.type === 'LEAVE').length, [leaveODRecords]);
  const odCount = useMemo(() => leaveODRecords.filter((r) => r.type === 'OD').length, [leaveODRecords]);

  // Handle Add Leave/OD
  const handleSaveLeaveOD = async () => {
    if (!studentName.trim() || !reason.trim()) {
      Alert.alert('Missing Fields', 'Please enter student name and reason.');
      return;
    }

    try {
      setSavingRecord(true);
      await mockCCService.submitLeaveODRecord(staffId, {
        studentId: `stud-${Date.now()}`,
        studentName: studentName.trim().toUpperCase(),
        regNo: regNo.trim() || `1108241040${rollNo.padStart(2, '0')}`,
        rollNo: rollNo.trim() || '---',
        sectionId: 'sec-3-dept-cse-a',
        classLabel,
        type: leaveType,
        reason: reason.trim(),
        date: new Date().toISOString().split('T')[0],
        periodsText: periodsText.trim() || 'Full Day (P1 - P7)',
        status: 'APPROVED',
      });

      setIsAddModalOpen(false);
      setStudentName('');
      setRegNo('');
      setRollNo('');
      setReason('');
      Alert.alert('Success', `${leaveType === 'OD' ? 'On-Duty' : 'Leave'} record added for ${studentName}.`);
      loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save record.');
    } finally {
      setSavingRecord(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading Class Coordinator Desk…</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
    >
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* FRAME 1 HEADER: "CC OF III CSE A" • Punitha • Live Period Status    */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <View style={styles.headerCard}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIconCircle}>
              <Ionicons name="school" size={22} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.headerTitleRow}>
                <Text style={styles.headerTitle}>CC OF {classLabel.toUpperCase()}</Text>
                <Badge label="COORDINATOR" variant="primary" size="sm" />
              </View>
              <Text style={styles.headerSubtitle}>
                {facultyName} • 📅 {formattedDate}
              </Text>
            </View>
          </View>
        </View>

        {/* Live Period Banner */}
        <TouchableOpacity
          style={styles.periodPillBanner}
          onPress={onNavigateToSchedule}
          activeOpacity={0.8}
        >
          <View style={styles.periodDot} />
          <Text style={styles.periodPillText} numberOfLines={1}>
            Slot: {currentPeriodLabel}
          </Text>
          <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* HERO CARD 1: "Today class Attendence" • 96% click ->                */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <TouchableOpacity
        style={styles.attendanceHeroCard}
        onPress={onNavigateToOversight}
        activeOpacity={0.88}
      >
        <View style={styles.heroTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroCardLabel}>Today's Class Attendance</Text>
            <Text style={styles.heroClassSub}>
              {classLabel} • Total Strength: {attendanceStats.total} Students
            </Text>
          </View>
          <View style={styles.liveTag}>
            <View style={styles.livePulse} />
            <Text style={styles.liveTagText}>LIVE</Text>
          </View>
        </View>

        {/* Main Metric & Breakdown */}
        <View style={styles.heroMetricRow}>
          <View style={styles.heroPercentBox}>
            <Text style={styles.heroPercentText}>{attendanceStats.percent}%</Text>
            <View style={styles.clickArrowPill}>
              <Text style={styles.clickArrowText}>click ➔</Text>
            </View>
          </View>

          <View style={styles.heroBreakdownBox}>
            <View style={styles.heroStatItem}>
              <Text style={[styles.heroStatNum, { color: Colors.presentDark }]}>
                {attendanceStats.present}
              </Text>
              <Text style={styles.heroStatLabel}>Present</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStatItem}>
              <Text style={[styles.heroStatNum, { color: Colors.absentDark }]}>
                {attendanceStats.absent}
              </Text>
              <Text style={styles.heroStatLabel}>Absent</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStatItem}>
              <Text style={[styles.heroStatNum, { color: Colors.od }]}>
                {attendanceStats.od}
              </Text>
              <Text style={styles.heroStatLabel}>On Duty</Text>
            </View>
          </View>
        </View>

        {/* Visual Progress Bar */}
        <View style={styles.progressContainer}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${Math.min(100, Math.max(0, attendanceStats.percent))}%` },
            ]}
          />
        </View>

        <View style={styles.heroFooterRow}>
          <Ionicons name="sparkles-outline" size={14} color={Colors.primary} />
          <Text style={styles.heroFooterText}>
            Tap to review hourly roll calls, edit records & submit to HOD
          </Text>
        </View>
      </TouchableOpacity>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* SECTION 2: "leave | od" Students Registry                           */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <View style={styles.leaveODSection}>
        <View style={styles.sectionHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Leave | OD Students</Text>
            <Text style={styles.sectionSubtitle}>
              Official approved exemptions for {classLabel}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addLeaveBtn}
            onPress={() => setIsAddModalOpen(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="add-circle" size={16} color={Colors.textInverse} />
            <Text style={styles.addLeaveBtnText}>Add Leave / OD</Text>
          </TouchableOpacity>
        </View>

        {/* Tab Selector: All | Leave | OD */}
        <View style={styles.segmentedFilter}>
          <TouchableOpacity
            style={[styles.filterTab, activeTab === 'ALL' && styles.filterTabActive]}
            onPress={() => setActiveTab('ALL')}
            activeOpacity={0.7}
          >
            <Text style={[styles.filterTabText, activeTab === 'ALL' && styles.filterTabTextActive]}>
              All ({leaveODRecords.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterTab, activeTab === 'LEAVE' && styles.filterTabActive]}
            onPress={() => setActiveTab('LEAVE')}
            activeOpacity={0.7}
          >
            <Text style={[styles.filterTabText, activeTab === 'LEAVE' && styles.filterTabTextActive]}>
              Leave ({leaveCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterTab, activeTab === 'OD' && styles.filterTabActive]}
            onPress={() => setActiveTab('OD')}
            activeOpacity={0.7}
          >
            <Text style={[styles.filterTabText, activeTab === 'OD' && styles.filterTabTextActive]}>
              On Duty ({odCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* List of Leave & OD Students */}
        {filteredLeaveOD.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="checkmark-done-circle-outline" size={36} color={Colors.presentDark} />
            <Text style={styles.emptyTitle}>No {activeTab === 'ALL' ? 'Leave or OD' : activeTab} Records Today</Text>
            <Text style={styles.emptySub}>All students are present in regular classes.</Text>
          </View>
        ) : (
          <View style={styles.recordsList}>
            {filteredLeaveOD.map((item) => {
              const isLeave = item.type === 'LEAVE';
              return (
                <View
                  key={item.id}
                  style={[
                    styles.recordCard,
                    isLeave ? styles.recordCardLeave : styles.recordCardOD,
                  ]}
                >
                  <View style={styles.recordTopRow}>
                    <View style={styles.studentIdentRow}>
                      <View style={[styles.rollBadge, isLeave ? styles.rollBadgeLeave : styles.rollBadgeOD]}>
                        <Text style={[styles.rollBadgeText, isLeave ? { color: Colors.absentDark } : { color: '#0284C7' }]}>
                          {item.rollNo || '00'}
                        </Text>
                      </View>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={styles.studentNameText} numberOfLines={1}>{item.studentName}</Text>
                        <Text style={styles.regNoSubText}>Reg: {item.regNo}</Text>
                      </View>
                    </View>

                    <Badge
                      label={isLeave ? 'LEAVE' : 'ON DUTY (OD)'}
                      variant={isLeave ? 'danger' : 'info'}
                      size="sm"
                    />
                  </View>

                  <View style={styles.reasonBox}>
                    <Text style={styles.reasonText} numberOfLines={2}>
                      <Text style={styles.reasonLabel}>Reason: </Text>
                      {item.reason}
                    </Text>
                  </View>

                  <View style={styles.recordMetaRow}>
                    <View style={styles.metaItem}>
                      <Ionicons name="time-outline" size={13} color={Colors.textMuted} />
                      <Text style={styles.metaText}>{item.periodsText}</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Ionicons name="shield-checkmark-outline" size={13} color={Colors.textMuted} />
                      <Text style={styles.metaText}>{item.approvedBy || 'Approved by CC'}</Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* QUICK SHORTCUTS GRID                                                */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <View style={styles.shortcutsSection}>
        <Text style={styles.shortcutsTitle}>Class Operations</Text>
        <View style={styles.shortcutsGrid}>
          <TouchableOpacity style={styles.shortcutCard} onPress={onNavigateToAttendance} activeOpacity={0.75}>
            <View style={[styles.shortcutIconBox, { backgroundColor: Colors.primarySoft }]}>
              <Ionicons name="checkbox-outline" size={20} color={Colors.primary} />
            </View>
            <Text style={styles.shortcutName}>Mark Roll Call</Text>
            <Text style={styles.shortcutDesc}>Take hourly period attendance</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.shortcutCard} onPress={onNavigateToSchedule} activeOpacity={0.75}>
            <View style={[styles.shortcutIconBox, { backgroundColor: Colors.presentSoft }]}>
              <Ionicons name="calendar-outline" size={20} color={Colors.presentDark} />
            </View>
            <Text style={styles.shortcutName}>Timetable</Text>
            <Text style={styles.shortcutDesc}>Class master schedule</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.shortcutCard} onPress={onNavigateToOversight} activeOpacity={0.75}>
            <View style={[styles.shortcutIconBox, { backgroundColor: Colors.pendingSoft }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color={Colors.pending} />
            </View>
            <Text style={styles.shortcutName}>Day Detail</Text>
            <Text style={styles.shortcutDesc}>Approve & send to HOD</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.shortcutCard} onPress={onNavigateToProfile} activeOpacity={0.75}>
            <View style={[styles.shortcutIconBox, { backgroundColor: Colors.purpleSoft }]}>
              <Ionicons name="person-outline" size={20} color={Colors.purple} />
            </View>
            <Text style={styles.shortcutName}>CC Profile</Text>
            <Text style={styles.shortcutDesc}>Class coordinator authority</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* MODAL: ADD LEAVE / OD                                               */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <Modal
        visible={isAddModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsAddModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Add Leave / OD Student</Text>
                <Text style={styles.modalSub}>{classLabel} • Official Attendance Exemption</Text>
              </View>
              <TouchableOpacity onPress={() => setIsAddModalOpen(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalFormScroll}>
              <Text style={styles.inputLabel}>Exemption Type</Text>
              <View style={styles.typeSelectorRow}>
                <TouchableOpacity
                  style={[styles.typeBtn, leaveType === 'LEAVE' && styles.typeBtnActiveLeave]}
                  onPress={() => setLeaveType('LEAVE')}
                >
                  <Ionicons name="medkit-outline" size={16} color={leaveType === 'LEAVE' ? Colors.absentDark : Colors.textMuted} />
                  <Text style={[styles.typeBtnText, leaveType === 'LEAVE' && styles.typeBtnTextActiveLeave]}>
                    Medical / Personal Leave
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.typeBtn, leaveType === 'OD' && styles.typeBtnActiveOD]}
                  onPress={() => setLeaveType('OD')}
                >
                  <Ionicons name="trophy-outline" size={16} color={leaveType === 'OD' ? '#0284C7' : Colors.textMuted} />
                  <Text style={[styles.typeBtnText, leaveType === 'OD' && styles.typeBtnTextActiveOD]}>
                    On Duty (OD / Sports)
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Student Full Name *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. S. KARTHICK"
                value={studentName}
                onChangeText={setStudentName}
                placeholderTextColor={Colors.textMuted}
              />

              <View style={styles.inputRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Roll Number</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. 031"
                    value={rollNo}
                    onChangeText={setRollNo}
                    keyboardType="number-pad"
                    placeholderTextColor={Colors.textMuted}
                  />
                </View>
                <View style={{ flex: 2 }}>
                  <Text style={styles.inputLabel}>Registration Number</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. 110824104031"
                    value={regNo}
                    onChangeText={setRegNo}
                    keyboardType="number-pad"
                    placeholderTextColor={Colors.textMuted}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Applicable Periods</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Full Day (P1 - P7) or P3 - P7"
                value={periodsText}
                onChangeText={setPeriodsText}
                placeholderTextColor={Colors.textMuted}
              />

              <Text style={styles.inputLabel}>Reason / Event Details *</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="Doctor prescription, Zonal sports event, Hackathon, etc."
                value={reason}
                onChangeText={setReason}
                multiline
                numberOfLines={3}
                placeholderTextColor={Colors.textMuted}
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsAddModalOpen(false)}
                disabled={savingRecord}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalSubmitBtn}
                onPress={handleSaveLeaveOD}
                disabled={savingRecord}
              >
                {savingRecord ? (
                  <ActivityIndicator size="small" color={Colors.textInverse} />
                ) : (
                  <Text style={styles.modalSubmitText}>Save & Sanction</Text>
                )}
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
    padding: 14,
    paddingBottom: 40,
    maxWidth: 760,
    alignSelf: 'center',
    width: '100%',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },

  // Header Card
  headerCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  periodPillBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 8,
  },
  periodDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  periodPillText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },

  // Hero Card
  attendanceHeroCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: Colors.primaryBorder,
    marginBottom: 14,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  heroCardLabel: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  heroClassSub: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.presentSoft,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 5,
  },
  livePulse: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.presentDark,
  },
  liveTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.presentDark,
  },
  heroMetricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 12,
  },
  heroPercentBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  heroPercentText: {
    fontSize: 34,
    fontWeight: '900',
    color: Colors.primary,
    letterSpacing: -1,
  },
  clickArrowPill: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  clickArrowText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
  },
  heroBreakdownBox: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: 8,
  },
  heroStatItem: {
    alignItems: 'center',
  },
  heroStatNum: {
    fontSize: 14,
    fontWeight: '900',
  },
  heroStatLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    marginTop: 1,
  },
  heroStatDivider: {
    width: 1,
    height: 18,
    backgroundColor: Colors.border,
  },
  progressContainer: {
    height: 6,
    backgroundColor: Colors.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  heroFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroFooterText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
    flex: 1,
  },

  // Leave / OD Section
  leaveODSection: {
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.text,
  },
  sectionSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 1,
  },
  addLeaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  addLeaveBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  segmentedFilter: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  filterTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 6,
  },
  filterTabActive: {
    backgroundColor: Colors.primary,
  },
  filterTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterTabTextActive: {
    color: Colors.textInverse,
    fontWeight: '800',
  },
  recordsList: {
    gap: 8,
  },
  recordCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 12,
  },
  recordCardLeave: {
    borderColor: Colors.absentBorder,
  },
  recordCardOD: {
    borderColor: '#BAE6FD',
  },
  recordTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  studentIdentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  rollBadge: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rollBadgeLeave: {
    backgroundColor: Colors.absentSoft,
  },
  rollBadgeOD: {
    backgroundColor: '#E0F2FE',
  },
  rollBadgeText: {
    fontSize: 11,
    fontWeight: '900',
  },
  studentNameText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  regNoSubText: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  reasonBox: {
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  reasonLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  reasonText: {
    fontSize: 11,
    color: Colors.text,
    lineHeight: 15,
  },
  recordMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 6,
  },
  emptySub: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },

  // Shortcuts Grid
  shortcutsSection: {
    marginTop: 4,
    marginBottom: 16,
  },
  shortcutsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  shortcutsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  shortcutCard: {
    width: '48.5%',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  shortcutIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  shortcutName: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.text,
  },
  shortcutDesc: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  modalFormScroll: {
    maxHeight: 340,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 4,
    marginTop: 8,
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    gap: 6,
  },
  typeBtnActiveLeave: {
    backgroundColor: Colors.absentSoft,
    borderColor: Colors.absentBorder,
  },
  typeBtnActiveOD: {
    backgroundColor: '#E0F2FE',
    borderColor: '#BAE6FD',
  },
  typeBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  typeBtnTextActiveLeave: {
    color: Colors.absentDark,
    fontWeight: '800',
  },
  typeBtnTextActiveOD: {
    color: '#0369A1',
    fontWeight: '800',
  },
  textInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    fontSize: 12,
    color: Colors.text,
  },
  textArea: {
    height: 64,
    textAlignVertical: 'top',
    paddingTop: 8,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  modalCancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalCancelText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  modalSubmitBtn: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.primary,
  },
  modalSubmitText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textInverse,
  },
});
