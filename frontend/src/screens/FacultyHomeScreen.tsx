import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { mockTeachingService } from '../services/mock/mockTeachingService';
import {
  PeriodScheduleService,
  PeriodOverrideValue,
  COLLEGE_PERIODS,
} from '../utils/periodSchedule';
import {
  TeachingAssignment,
  AttendanceSession,
  FacultyAvailability,
  PeriodId,
} from '../types/attendance';
import { Badge } from '../components/common/Badge';
import { getAcademicStatusConfig } from '../utils/attendanceCalculations';
import { isActiveClassCoordinator } from '../utils/permissions';

interface FacultyHomeScreenProps {
  onNavigateToAttendance: (assignment?: TeachingAssignment, sessionToCorrect?: AttendanceSession) => void;
  onNavigateToHistory: () => void;
  onNavigateToAvailability: () => void;
  onNavigateToNotifications: () => void;
}

export const FacultyHomeScreen: React.FC<FacultyHomeScreenProps> = ({
  onNavigateToAttendance,
  onNavigateToHistory,
  onNavigateToAvailability,
  onNavigateToNotifications,
}) => {
  const { currentUser } = useAuth();
  const staffId = currentUser?.staffId || 'FAC001';
  const isCC = isActiveClassCoordinator(currentUser);

  // Period state & mock clock
  const [periodState, setPeriodState] = useState(PeriodScheduleService.resolveCurrentSlot());
  const [isPeriodPickerOpen, setIsPeriodPickerOpen] = useState(false);

  // Data states
  const [assignments, setAssignments] = useState<TeachingAssignment[]>([]);
  const [currentAssignment, setCurrentAssignment] = useState<TeachingAssignment | null>(null);
  const [todaySessions, setTodaySessions] = useState<AttendanceSession[]>([]);
  const [currentSession, setCurrentSession] = useState<AttendanceSession | null>(null);
  const [availability, setAvailability] = useState<FacultyAvailability | null>(null);

  // Subscribe to Period & Teaching updates
  useEffect(() => {
    const unsubPeriod = PeriodScheduleService.subscribe(() => {
      setPeriodState(PeriodScheduleService.resolveCurrentSlot());
    });

    const unsubTeaching = mockTeachingService.subscribe(() => {
      loadData();
    });

    loadData();

    return () => {
      unsubPeriod();
      unsubTeaching();
    };
  }, [staffId, periodState.overrideValue]);

  // Re-evaluate current assignment when period changes
  useEffect(() => {
    evaluateCurrentPeriod();
  }, [periodState, assignments, todaySessions]);

  const loadData = async () => {
    const [asgs, sess, avail] = await Promise.all([
      mockTeachingService.getAssignmentsForFaculty(staffId),
      mockTeachingService.getSessionsForFaculty(staffId),
      mockTeachingService.getAvailability(staffId),
    ]);

    setAssignments(asgs);
    setTodaySessions(sess);
    setAvailability(avail);
  };

  const evaluateCurrentPeriod = () => {
    if (!periodState.slot || periodState.slot.type !== 'PERIOD') {
      setCurrentAssignment(null);
      setCurrentSession(null);
      return;
    }

    const currentPeriodId = periodState.slot.id as PeriodId;
    const found = assignments.find((a) => a.periodId === currentPeriodId) || null;
    setCurrentAssignment(found);

    if (found) {
      const today = new Date().toISOString().split('T')[0];
      const match = todaySessions.find(
        (s) => s.sessionDate === today && s.periodId === currentPeriodId
      ) || null;
      setCurrentSession(match);
    } else {
      setCurrentSession(null);
    }
  };

  const isCurrentPeriodUnavailable =
    periodState.slot?.type === 'PERIOD'
      ? mockTeachingService.isPeriodUnavailable(staffId, periodState.slot.id as PeriodId)
      : false;

  const remainingPeriods = PeriodScheduleService.getRemainingPeriods(periodState.slot?.id);

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const getAvailabilityBadge = () => {
    if (!availability || availability.type === 'AVAILABLE') {
      return <Badge label="AVAILABLE TODAY" variant="success" size="sm" />;
    }
    if (availability.type === 'FULL_DAY_UNAVAILABLE') {
      return <Badge label="ON LEAVE (FULL DAY)" variant="danger" size="sm" />;
    }
    return <Badge label={`LEAVE (${availability.unavailablePeriods.length} PERIODS)`} variant="warning" size="sm" />;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Testable Period Resolver / Mock Clock Bar */}
      <View style={styles.mockClockBar}>
        <View style={styles.clockLeft}>
          <Ionicons name="time" size={16} color={Colors.primary} />
          <Text style={styles.clockTitle}>College Schedule Simulator:</Text>
          <Text style={styles.clockActiveSlot} numberOfLines={1}>
            {periodState.slot ? periodState.slot.name : periodState.statusText}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.overrideBtn}
          onPress={() => setIsPeriodPickerOpen(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.overrideBtnText}>
            {periodState.isOverridden ? `Demo: ${periodState.overrideValue}` : 'Live IST'}
          </Text>
          <Ionicons name="chevron-down" size={14} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Faculty Profile Summary & Greeting */}
      <View style={styles.profileHeader}>
        <View style={styles.headerTopRow}>
          <View style={styles.avatarBox}>
            <Text style={styles.avatarInitials}>
              {currentUser?.fullName
                ? currentUser.fullName
                    .replace('Dr. ', '')
                    .replace('Prof. ', '')
                    .slice(0, 2)
                    .toUpperCase()
                : 'FA'}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.facultyName} numberOfLines={1}>
                {currentUser?.fullName || 'Prof. S. Arun Kumar'}
              </Text>
              {isCC && <Badge label={`CC • ${currentUser?.ccClassId}`} variant="success" size="sm" />}
            </View>
            <Text style={styles.designationText}>
              {currentUser?.designation || 'Assistant Professor'} • Staff ID: {currentUser?.staffId || 'FAC001'}
            </Text>
            <Text style={styles.deptText}>
              Home Dept: {currentUser?.departmentName || 'Computer Science & Engineering'}
            </Text>
          </View>
        </View>

        <View style={styles.dateAvailabilityRow}>
          <Text style={styles.dateLabel}>📅 {formattedDate}</Text>
          <TouchableOpacity onPress={onNavigateToAvailability} activeOpacity={0.7}>
            {getAvailabilityBadge()}
          </TouchableOpacity>
        </View>
      </View>

      {/* CC Assignment Banner if active */}
      {isCC && (
        <View style={styles.ccCard}>
          <View style={styles.ccCardHeader}>
            <View style={styles.ccIconBox}>
              <Ionicons name="ribbon" size={18} color={Colors.presentDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.ccTitle}>Class Coordinator Assignment: {currentUser?.ccClassId}</Text>
              <Text style={styles.ccSubtitle}>Monitor daily roll call & academic condonation reports</Text>
            </View>
          </View>
        </View>
      )}

      {/* CURRENT TEACHING ASSIGNMENT / HERO CARD */}
      <View style={styles.heroSection}>
        <View style={styles.sectionTitleRow}>
          <Text style={styles.sectionHeaderTitle}>Current Teaching Slot</Text>
          <Badge
            label={periodState.slot?.label || 'SCHEDULE'}
            variant={periodState.isTeachingPeriod ? 'primary' : 'neutral'}
            size="sm"
          />
        </View>

        {isCurrentPeriodUnavailable ? (
          // Faculty is marked unavailable for this period
          <View style={styles.unavailableHeroCard}>
            <View style={styles.unavailIconCircle}>
              <Ionicons name="hand-left" size={28} color={Colors.absent} />
            </View>
            <Text style={styles.unavailTitle}>You are Marked Unavailable</Text>
            <Text style={styles.unavailDesc}>
              You have declared leave or duty absence for this period. Relief substitute coverage has been notified to the HOD.
            </Text>
            <TouchableOpacity style={styles.editAvailBtn} onPress={onNavigateToAvailability} activeOpacity={0.8}>
              <Text style={styles.editAvailBtnText}>Update Availability</Text>
            </TouchableOpacity>
          </View>
        ) : periodState.isBreakOrLunch ? (
          // Break / Lunch interval
          <View style={styles.breakHeroCard}>
            <View style={styles.breakIconCircle}>
              <Ionicons name={periodState.slot?.type === 'LUNCH' ? 'restaurant-outline' : 'cafe-outline'} size={28} color={Colors.pending} />
            </View>
            <Text style={styles.breakTitle}>{periodState.slot?.name}</Text>
            <Text style={styles.breakDesc}>
              No teaching sessions scheduled during break interval. Next regular teaching period starts at {periodState.slot?.endTime}.
            </Text>
          </View>
        ) : periodState.isOutsideHours ? (
          // Outside college hours
          <View style={styles.inactiveHeroCard}>
            <View style={styles.inactiveIconCircle}>
              <Ionicons name="moon-outline" size={28} color={Colors.textMuted} />
            </View>
            <Text style={styles.inactiveTitle}>{periodState.statusText}</Text>
            <Text style={styles.inactiveDesc}>
              College teaching hours are 08:30 to 15:30 IST. Use the Simulator toolbar above to preview any period slot.
            </Text>
          </View>
        ) : currentAssignment ? (
          // Active teaching assignment found!
          <View style={styles.activeAssignmentCard}>
            {/* Cross-department callout if applicable */}
            {currentAssignment.homeDepartmentId !== currentAssignment.teachingDepartmentId && (
              <View style={styles.crossDeptPill}>
                <Ionicons name="swap-horizontal" size={14} color={Colors.purple} />
                <Text style={styles.crossDeptText}>
                  Cross-Department Session: Teaching in {currentAssignment.teachingDepartmentName}
                </Text>
              </View>
            )}

            <View style={styles.cardMain}>
              <View style={styles.classSubjectRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.className}>{currentAssignment.className}</Text>
                  <Text style={styles.subjectName}>{currentAssignment.subjectName}</Text>
                  <Text style={styles.subjectCode}>Code: {currentAssignment.subjectCode} • {currentAssignment.room}</Text>
                </View>

                {currentSession && (
                  <View style={styles.statusBadgeWrapper}>
                    <Badge
                      label={getAcademicStatusConfig(currentSession.academicStatus).label}
                      variant={getAcademicStatusConfig(currentSession.academicStatus).variant}
                      size="sm"
                    />
                  </View>
                )}
              </View>

              {/* Status Specific Information & Action */}
              {currentSession ? (
                <View style={styles.submittedSessionBox}>
                  <View style={styles.sessionTallyRow}>
                    <Text style={styles.tallyItem}>
                      <Text style={{ fontWeight: '800', color: Colors.presentDark }}>{currentSession.presentCount} P</Text>
                    </Text>
                    <Text style={styles.tallyDivider}>•</Text>
                    <Text style={styles.tallyItem}>
                      <Text style={{ fontWeight: '800', color: Colors.absentDark }}>{currentSession.absentCount} A</Text>
                    </Text>
                    <Text style={styles.tallyDivider}>•</Text>
                    <Text style={styles.tallyItem}>
                      <Text style={{ fontWeight: '800', color: Colors.odDark }}>{currentSession.odCount} OD</Text>
                    </Text>
                    <Text style={styles.tallyDivider}>•</Text>
                    <Text style={styles.tallyPercentage}>
                      {Math.round(((currentSession.presentCount + currentSession.odCount) / (currentSession.totalStudents || 1)) * 100)}% Rate
                    </Text>
                  </View>

                  {/* If Rejected: Show HOD Rejection Reason & Immediate Correction button */}
                  {currentSession.academicStatus === 'REJECTED' && (
                    <View style={styles.rejectionNoticeBox}>
                      <View style={styles.rejectionTitleRow}>
                        <Ionicons name="alert-circle" size={16} color={Colors.absentDark} />
                        <Text style={styles.rejectionTitle}>HOD Review Feedback:</Text>
                      </View>
                      <Text style={styles.rejectionReasonText}>{currentSession.rejectionReason}</Text>

                      <TouchableOpacity
                        style={styles.correctActionBtn}
                        onPress={() => onNavigateToAttendance(currentAssignment, currentSession)}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="create-outline" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
                        <Text style={styles.correctActionBtnText}>Correct & Resubmit Attendance</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {currentSession.academicStatus === 'SUBMITTED' && (
                    <Text style={styles.awaitingNotice}>
                      ⏳ Awaiting HOD review and sign-off for {currentAssignment.teachingDepartmentName}.
                    </Text>
                  )}

                  {currentSession.academicStatus === 'ACCEPTED' && (
                    <Text style={styles.acceptedNotice}>
                      ✅ Verified and approved by Department HOD.
                    </Text>
                  )}

                  {currentSession.academicStatus !== 'REJECTED' && (
                    <TouchableOpacity
                      style={styles.viewSessionBtn}
                      onPress={() => onNavigateToAttendance(currentAssignment, currentSession)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="eye-outline" size={16} color={Colors.primary} style={{ marginRight: 6 }} />
                      <Text style={styles.viewSessionBtnText}>View Full Session Roster</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                // Not yet marked: Provide Primary "Mark Attendance" Hero Button!
                <TouchableOpacity
                  style={styles.markAttendanceBtn}
                  onPress={() => onNavigateToAttendance(currentAssignment)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="checkbox" size={20} color={Colors.textInverse} style={{ marginRight: 8 }} />
                  <Text style={styles.markAttendanceBtnText}>
                    Mark Attendance for {currentAssignment.className}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : (
          // Active period, but faculty has no assignment in this slot
          <View style={styles.freePeriodCard}>
            <View style={styles.freePeriodIconCircle}>
              <Ionicons name="book-outline" size={26} color={Colors.primary} />
            </View>
            <Text style={styles.freePeriodTitle}>No Class Assigned for {periodState.slot?.label}</Text>
            <Text style={styles.freePeriodDesc}>
              You have a free period or lab preparation slot during {periodState.slot?.startTime} - {periodState.slot?.endTime}.
            </Text>
          </View>
        )}
      </View>

      {/* TODAY'S REMAINING SCHEDULE */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Today's Schedule & Assignments</Text>
          <TouchableOpacity onPress={onNavigateToHistory} activeOpacity={0.7}>
            <Text style={styles.viewHistoryLink}>History ➔</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.scheduleList}>
          {COLLEGE_PERIODS.filter((p) => p.type === 'PERIOD').map((p) => {
            const asg = assignments.find((a) => a.periodId === p.id);
            const isCurrent = periodState.slot?.id === p.id;
            const isUnavail = mockTeachingService.isPeriodUnavailable(staffId, p.id as PeriodId);

            return (
              <View
                key={p.id}
                style={[
                  styles.scheduleItem,
                  isCurrent && styles.scheduleItemCurrent,
                  !asg && styles.scheduleItemFree,
                ]}
              >
                <View style={styles.schedulePeriodBox}>
                  <Text style={[styles.schedPeriodText, isCurrent && { color: Colors.primary }]}>
                    {p.id}
                  </Text>
                  <Text style={styles.schedTimeText}>{p.startTime}</Text>
                </View>

                <View style={styles.scheduleInfo}>
                  {asg ? (
                    <>
                      <View style={styles.schedClassRow}>
                        <Text style={styles.schedClassName}>{asg.className}</Text>
                        {isUnavail && <Badge label="UNAVAILABLE" variant="danger" size="sm" />}
                        {asg.homeDepartmentId !== asg.teachingDepartmentId && (
                          <Badge label="ECE" variant="purple" size="sm" />
                        )}
                      </View>
                      <Text style={styles.schedSubject}>{asg.subjectName}</Text>
                      <Text style={styles.schedRoom}>📍 {asg.room} • {asg.teachingDepartmentName}</Text>
                    </>
                  ) : (
                    <Text style={styles.schedFreeText}>Free Slot</Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* PERIOD SELECTOR MODAL FOR TESTING / DEMONSTRATION */}
      <Modal
        visible={isPeriodPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsPeriodPickerOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsPeriodPickerOpen(false)}
        >
          <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Select College Period</Text>
                <Text style={styles.modalSub}>Simulate any period without altering system clock</Text>
              </View>
              <TouchableOpacity onPress={() => setIsPeriodPickerOpen(false)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.periodSelectList}>
              <TouchableOpacity
                style={[styles.periodSelectRow, periodState.overrideValue === 'LIVE' && styles.periodSelectRowActive]}
                onPress={() => {
                  PeriodScheduleService.setOverride('LIVE');
                  setIsPeriodPickerOpen(false);
                }}
              >
                <Text style={[styles.periodSelectName, periodState.overrideValue === 'LIVE' && styles.periodSelectNameActive]}>
                  ⏱ Live System Time (Auto IST)
                </Text>
                {periodState.overrideValue === 'LIVE' && <Ionicons name="checkmark" size={18} color={Colors.primary} />}
              </TouchableOpacity>

              {COLLEGE_PERIODS.map((p) => {
                const isActive = periodState.overrideValue === p.id;
                const asg = assignments.find((a) => a.periodId === p.id);
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.periodSelectRow, isActive && styles.periodSelectRowActive]}
                    onPress={() => {
                      PeriodScheduleService.setOverride(p.id as PeriodOverrideValue);
                      setIsPeriodPickerOpen(false);
                    }}
                  >
                    <View>
                      <Text style={[styles.periodSelectName, isActive && styles.periodSelectNameActive]}>
                        {p.name}
                      </Text>
                      {asg && (
                        <Text style={styles.periodSelectSub}>
                          📖 {asg.className} • {asg.subjectName}
                        </Text>
                      )}
                    </View>
                    {isActive && <Ionicons name="checkmark" size={18} color={Colors.primary} />}
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={[styles.periodSelectRow, periodState.overrideValue === 'AFTER' && styles.periodSelectRowActive]}
                onPress={() => {
                  PeriodScheduleService.setOverride('AFTER');
                  setIsPeriodPickerOpen(false);
                }}
              >
                <Text style={[styles.periodSelectName, periodState.overrideValue === 'AFTER' && styles.periodSelectNameActive]}>
                  🌙 After College Hours (Post 15:30)
                </Text>
                {periodState.overrideValue === 'AFTER' && <Ionicons name="checkmark" size={18} color={Colors.primary} />}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </TouchableOpacity>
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
    paddingBottom: 48,
    maxWidth: 900,
    alignSelf: 'center',
    width: '100%',
  },
  mockClockBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.primarySoft,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    gap: 8,
  },
  clockLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  clockTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  clockActiveSlot: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.text,
    flex: 1,
  },
  overrideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  overrideBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  profileHeader: {
    backgroundColor: Colors.surface,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 14,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  avatarBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primarySoft,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
  },
  profileInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  facultyName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    flex: 1,
    marginRight: 6,
  },
  designationText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  deptText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  dateAvailabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSubtle,
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  ccCard: {
    backgroundColor: Colors.presentSoft,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
    padding: 12,
    marginBottom: 14,
  },
  ccCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ccIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.presentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ccTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.presentDark,
  },
  ccSubtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  heroSection: {
    marginBottom: 20,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  activeAssignmentCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.primaryLight,
    padding: 18,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  crossDeptPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.purpleSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 12,
    gap: 6,
  },
  crossDeptText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.purple,
  },
  cardMain: {
    gap: 12,
  },
  classSubjectRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  className: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  subjectName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 2,
  },
  subjectCode: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statusBadgeWrapper: {
    alignSelf: 'flex-start',
  },
  markAttendanceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 4,
  },
  markAttendanceBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  submittedSessionBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
    gap: 8,
  },
  sessionTallyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tallyItem: {
    fontSize: 13,
  },
  tallyDivider: {
    color: Colors.textMuted,
  },
  tallyPercentage: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
    marginLeft: 'auto',
  },
  rejectionNoticeBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
    gap: 6,
  },
  rejectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rejectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.absentDark,
  },
  rejectionReasonText: {
    fontSize: 12,
    color: Colors.text,
    lineHeight: 16,
  },
  correctActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.absentDark,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 4,
  },
  correctActionBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  awaitingNotice: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  acceptedNotice: {
    fontSize: 12,
    color: Colors.presentDark,
    fontWeight: '700',
  },
  viewSessionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  viewSessionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  breakHeroCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    alignItems: 'center',
  },
  breakIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.pendingSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  breakTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  breakDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  inactiveHeroCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    alignItems: 'center',
  },
  inactiveIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  inactiveTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  inactiveDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  freePeriodCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    alignItems: 'center',
  },
  freePeriodIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  freePeriodTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  freePeriodDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  unavailableHeroCard: {
    backgroundColor: Colors.absentSoft,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    padding: 20,
    alignItems: 'center',
  },
  unavailIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.absentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  unavailTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.absentDark,
  },
  unavailDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  editAvailBtn: {
    marginTop: 12,
    backgroundColor: Colors.absentDark,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  editAvailBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  viewHistoryLink: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  scheduleList: {
    gap: 8,
  },
  scheduleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  scheduleItemCurrent: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  scheduleItemFree: {
    opacity: 0.7,
  },
  schedulePeriodBox: {
    width: 54,
    paddingRight: 8,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    alignItems: 'center',
  },
  schedPeriodText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  schedTimeText: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 1,
  },
  scheduleInfo: {
    flex: 1,
  },
  schedClassRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  schedClassName: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  schedSubject: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  schedRoom: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  schedFreeText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  periodSelectList: {
    maxHeight: 340,
  },
  periodSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 4,
  },
  periodSelectRowActive: {
    backgroundColor: Colors.primarySoft,
  },
  periodSelectName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  periodSelectNameActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  periodSelectSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
});
