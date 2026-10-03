import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { mockCCService } from '../../services/mock/mockCCService';
import { mockTeachingService } from '../../services/mock/mockTeachingService';
import { PeriodScheduleService } from '../../utils/periodSchedule';
import { ClassTimetableSlot } from '../../types/cc';
import { TeachingAssignment, PeriodId } from '../../types/attendance';
import { Badge } from '../../components/common/Badge';

interface CCScheduleScreenProps {
  onNavigateToAttendance?: (periodId?: PeriodId) => void;
}

type DayName = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
const DAYS: DayName[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

type ScheduleViewMode = 'COMBINED' | 'CLASS_MASTER' | 'STAFF_DUTY';

const PERIOD_TIMINGS: Record<string, string> = {
  P1: '08:30 - 09:20',
  P2: '09:20 - 10:10',
  P3: '10:25 - 11:15',
  P4: '11:15 - 12:05',
  P5: '12:50 - 13:40',
  P6: '13:40 - 14:30',
  P7: '14:40 - 15:30',
};

export const CCScheduleScreen: React.FC<CCScheduleScreenProps> = ({ onNavigateToAttendance }) => {
  const { currentUser } = useAuth();
  const staffId = currentUser?.staffId || 'CC001';
  const facultyName = currentUser?.fullName || 'Prof. Punitha';
  const classLabel = currentUser?.ccClassId || 'III CSE A';

  // Default to today's day of week or Monday if weekend
  const currentDayOfWeek = useMemo<DayName>(() => {
    const dayIndex = new Date().getDay();
    const map: Record<number, DayName> = {
      1: 'Monday',
      2: 'Tuesday',
      3: 'Wednesday',
      4: 'Thursday',
      5: 'Friday',
    };
    return map[dayIndex] || 'Monday';
  }, []);

  const [selectedDay, setSelectedDay] = useState<DayName>(currentDayOfWeek);
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('COMBINED');

  const [timetableSlots, setTimetableSlots] = useState<ClassTimetableSlot[]>([]);
  const [facultyAssignments, setFacultyAssignments] = useState<TeachingAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activePeriodId, setActivePeriodId] = useState<string | null>(null);

  const loadSchedule = useCallback(async () => {
    try {
      const [slots, allAsgs] = await Promise.all([
        mockCCService.getClassTimetable(selectedDay),
        mockTeachingService.getAssignmentsForFaculty(staffId),
      ]);

      setTimetableSlots(slots);
      setFacultyAssignments(allAsgs);

      const { slot } = PeriodScheduleService.resolveCurrentSlot();
      setActivePeriodId(slot?.id || null);
    } catch (e) {
      console.warn('Failed to load schedule', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDay, staffId]);

  useEffect(() => {
    loadSchedule();
    const unsub = PeriodScheduleService.subscribe(() => {
      const { slot } = PeriodScheduleService.resolveCurrentSlot();
      setActivePeriodId(slot?.id || null);
    });
    return unsub;
  }, [loadSchedule]);

  const onRefresh = () => {
    setRefreshing(true);
    loadSchedule();
  };

  // Filter staff's personal teaching assignments for the selected day
  const staffDayAssignments = useMemo(() => {
    return facultyAssignments.filter(
      (a) => a.dayOfWeek.toLowerCase() === selectedDay.toLowerCase()
    ).sort((a, b) => (a.periodId || '').localeCompare(b.periodId || ''));
  }, [facultyAssignments, selectedDay]);

  // Determine the next/current class Prof. Punitha has to go teach
  const nextStaffClass = useMemo(() => {
    if (staffDayAssignments.length === 0) return null;
    if (activePeriodId) {
      const current = staffDayAssignments.find((a) => a.periodId === activePeriodId);
      if (current) return { ...current, isLiveNow: true };
    }
    return { ...staffDayAssignments[0], isLiveNow: false };
  }, [staffDayAssignments, activePeriodId]);

  const handleGoToClass = (periodId?: PeriodId) => {
    if (onNavigateToAttendance) {
      onNavigateToAttendance(periodId);
    } else {
      Alert.alert(
        'Go to Class',
        `Proceeding to classroom roll call for Period ${periodId || 'Lecture'}.`
      );
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
    >
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. TOP HEADER CARD                                                  */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <View style={styles.headerCard}>
        {/* Title & Coordinator Header */}
        <View style={styles.headerTop}>
          <View style={styles.headerIconCircle}>
            <Ionicons name="calendar" size={22} color={Colors.surface} />
          </View>
          <View style={styles.headerTitleBox}>
            <View style={styles.titleWithBadge}>
              <Text style={styles.headerMainTitle}>{classLabel} Schedule</Text>
              <Badge label="SEM 6" variant="primary" size="sm" />
            </View>
            <Text style={styles.headerSubtitle}>
              Class Master Timetable & Teaching Itinerary • {facultyName}
            </Text>
          </View>
        </View>

        {/* 3-Way Mode Segmented Switcher */}
        <View style={styles.modeSwitcher}>
          <TouchableOpacity
            style={[styles.modeTab, viewMode === 'COMBINED' && styles.modeTabActive]}
            onPress={() => setViewMode('COMBINED')}
            activeOpacity={0.7}
          >
            <Ionicons
              name="layers-outline"
              size={13}
              color={viewMode === 'COMBINED' ? Colors.primary : Colors.textMuted}
            />
            <Text style={[styles.modeTabText, viewMode === 'COMBINED' && styles.modeTabTextActive]}>
              Combined
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modeTab, viewMode === 'CLASS_MASTER' && styles.modeTabActive]}
            onPress={() => setViewMode('CLASS_MASTER')}
            activeOpacity={0.7}
          >
            <Ionicons
              name="grid-outline"
              size={13}
              color={viewMode === 'CLASS_MASTER' ? Colors.primary : Colors.textMuted}
            />
            <Text style={[styles.modeTabText, viewMode === 'CLASS_MASTER' && styles.modeTabTextActive]}>
              Class Timetable
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modeTab, viewMode === 'STAFF_DUTY' && styles.modeTabActive]}
            onPress={() => setViewMode('STAFF_DUTY')}
            activeOpacity={0.7}
          >
            <Ionicons
              name="walk-outline"
              size={13}
              color={viewMode === 'STAFF_DUTY' ? Colors.primary : Colors.textMuted}
            />
            <Text style={[styles.modeTabText, viewMode === 'STAFF_DUTY' && styles.modeTabTextActive]}>
              My Duties ({staffDayAssignments.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Day Selector Horizontal Pills */}
        <View style={styles.daySelectorRow}>
          {DAYS.map((day) => {
            const isSelected = selectedDay === day;
            const isToday = currentDayOfWeek === day;
            return (
              <TouchableOpacity
                key={day}
                style={[
                  styles.dayPill,
                  isSelected && styles.dayPillActive,
                  isToday && !isSelected && styles.dayPillToday,
                ]}
                onPress={() => setSelectedDay(day)}
                activeOpacity={0.7}
              >
                <Text style={[styles.dayPillText, isSelected && styles.dayPillTextActive]}>
                  {day.slice(0, 3)}
                </Text>
                {isToday && (
                  <View style={[styles.todayDot, isSelected && { backgroundColor: Colors.surface }]} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 2. NEXT CLASS DUTY HERO CARD (Where Staff Must Go Right Now)        */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {nextStaffClass && (viewMode === 'STAFF_DUTY' || viewMode === 'COMBINED') && (
        <View style={styles.nextDutyCard}>
          <View style={styles.dutyHeaderRow}>
            <View style={styles.dutyTag}>
              <View style={styles.greenPulseDot} />
              <Text style={styles.dutyTagText}>
                {nextStaffClass.isLiveNow ? 'ACTIVE LECTURE NOW' : 'NEXT CLASS TO GO'}
              </Text>
            </View>
            <Badge label={nextStaffClass.periodId} variant="success" size="sm" />
          </View>

          <Text style={styles.dutyClassName}>{nextStaffClass.className}</Text>
          <Text style={styles.dutySubjectName}>
            {nextStaffClass.subjectName} ({nextStaffClass.subjectCode})
          </Text>

          {/* Chips Row */}
          <View style={styles.dutyChipsRow}>
            <View style={styles.dutyChip}>
              <Ionicons name="time-outline" size={13} color={Colors.textSecondary} />
              <Text style={styles.dutyChipText}>
                {PERIOD_TIMINGS[nextStaffClass.periodId] || '08:30 - 09:20'}
              </Text>
            </View>

            <View style={[styles.dutyChip, styles.dutyChipHighlight]}>
              <Ionicons name="location" size={13} color="#0369A1" />
              <Text style={[styles.dutyChipText, { color: '#0369A1', fontWeight: '800' }]}>
                {nextStaffClass.room || 'Hall 301'}
              </Text>
            </View>

            <View style={styles.dutyChip}>
              <Ionicons name="business-outline" size={13} color={Colors.textSecondary} />
              <Text style={styles.dutyChipText}>
                {nextStaffClass.teachingDepartmentName}
              </Text>
            </View>
          </View>

          {/* Go to Classroom Action Button */}
          <TouchableOpacity
            style={styles.goClassActionBtn}
            onPress={() => handleGoToClass(nextStaffClass.periodId as PeriodId)}
            activeOpacity={0.85}
          >
            <Ionicons name="walk" size={16} color={Colors.textInverse} />
            <Text style={styles.goClassActionText}>
              Go to Classroom & Mark Roll Call ➔
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 3. SECTION A: STAFF TEACHING SCHEDULE (Where Staff Must Go)         */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {(viewMode === 'STAFF_DUTY' || viewMode === 'COMBINED') && (
        <View style={styles.sectionWrapper}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="person-circle" size={18} color={Colors.primary} />
              <Text style={styles.sectionHeading}>
                {facultyName}'s Teaching Duties ({selectedDay})
              </Text>
            </View>
            <Badge label={`${staffDayAssignments.length} Hours`} variant="primary" size="sm" />
          </View>

          {staffDayAssignments.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="cafe-outline" size={32} color={Colors.textMuted} />
              <Text style={styles.emptyCardTitle}>No Assigned Lectures for You on {selectedDay}</Text>
              <Text style={styles.emptyCardSub}>
                Reserved for Class Coordinator student mentoring and administrative oversight.
              </Text>
            </View>
          ) : (
            <View style={styles.dutyCardsContainer}>
              {staffDayAssignments.map((asg, idx) => {
                const isCurrent = activePeriodId === asg.periodId;
                const isLab = asg.subjectName.toLowerCase().includes('lab');
                const isCrossDept = asg.teachingDepartmentId !== 'dept-cse';

                return (
                  <View
                    key={asg.id || idx}
                    style={[
                      styles.staffDutyItemCard,
                      isCurrent && styles.staffDutyItemCardCurrent,
                    ]}
                  >
                    {/* Top Row: Period, Time, Class */}
                    <View style={styles.dutyItemTopRow}>
                      <View style={styles.periodPillBadge}>
                        <Text style={styles.periodPillBadgeText}>{asg.periodId}</Text>
                      </View>
                      <Text style={styles.dutyItemTime}>
                        {PERIOD_TIMINGS[asg.periodId] || 'Hourly Lecture'}
                      </Text>
                      <View style={{ flex: 1 }} />
                      <Badge label={asg.className} variant="neutral" size="sm" />
                    </View>

                    {/* Subject Name */}
                    <Text style={styles.dutyItemSubject}>{asg.subjectName}</Text>

                    {/* Chips Row: Code, Room, Lab/Theory */}
                    <View style={styles.metaChipsRow}>
                      <View style={styles.metaPill}>
                        <Ionicons name="barcode-outline" size={11} color={Colors.textMuted} />
                        <Text style={styles.metaPillText}>{asg.subjectCode}</Text>
                      </View>
                      <View style={[styles.metaPill, { backgroundColor: '#E0F2FE' }]}>
                        <Ionicons name="location-outline" size={11} color="#0284C7" />
                        <Text style={[styles.metaPillText, { color: '#0369A1', fontWeight: '700' }]}>
                          {asg.room}
                        </Text>
                      </View>
                      {isLab && <Badge label="LAB SESSION" variant="purple" size="sm" />}
                      {isCrossDept && <Badge label="CROSS-DEPT" variant="warning" size="sm" />}
                    </View>

                    {/* Quick Button */}
                    <TouchableOpacity
                      style={styles.dutyItemRollBtn}
                      onPress={() => handleGoToClass(asg.periodId as PeriodId)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="checkbox-outline" size={14} color={Colors.primary} />
                      <Text style={styles.dutyItemRollText}>Mark Roll Call for {asg.periodId}</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 4. SECTION B: CLASS MASTER TIMETABLE (III CSE A Full Timetable)     */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {(viewMode === 'CLASS_MASTER' || viewMode === 'COMBINED') && (
        <View style={styles.sectionWrapper}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="grid" size={16} color={Colors.textSecondary} />
              <Text style={styles.sectionHeading}>
                {classLabel} Class Master Timetable ({selectedDay})
              </Text>
            </View>
            <Badge label={`${timetableSlots.length} Periods`} variant="neutral" size="sm" />
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.loadingText}>Loading master timetable…</Text>
            </View>
          ) : timetableSlots.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="calendar-outline" size={32} color={Colors.textMuted} />
              <Text style={styles.emptyCardTitle}>No scheduled sessions for {selectedDay}</Text>
              <Text style={styles.emptyCardSub}>No classroom periods allocated on this day.</Text>
            </View>
          ) : (
            <View style={styles.timetableSlotsContainer}>
              {timetableSlots.map((slot, index) => {
                const isCurrent = activePeriodId === slot.periodId;
                const isCCSubject = slot.facultyStaffId === staffId || slot.facultyName.includes('Punitha');

                return (
                  <View
                    key={slot.id || index}
                    style={[
                      styles.timetableCard,
                      isCurrent && styles.timetableCardCurrent,
                      isCCSubject && styles.timetableCardCC,
                    ]}
                  >
                    {/* Left Column: Period & Time */}
                    <View style={[styles.cardTimeColumn, isCurrent && styles.cardTimeColumnCurrent]}>
                      <Text style={[styles.columnPeriodId, isCurrent && styles.columnPeriodIdCurrent]}>
                        {slot.periodId}
                      </Text>
                      <Text style={styles.columnPeriodTime}>
                        {slot.periodTime.replace(' - ', '\n')}
                      </Text>
                      {isCurrent && (
                        <View style={styles.liveIndicatorTag}>
                          <Text style={styles.liveIndicatorText}>LIVE</Text>
                        </View>
                      )}
                    </View>

                    {/* Right Column: Details */}
                    <View style={styles.cardDetailsColumn}>
                      <Text style={styles.slotSubjectTitle} numberOfLines={2}>
                        {slot.subjectName}
                      </Text>

                      {/* Meta Chips */}
                      <View style={styles.metaChipsRow}>
                        <View style={styles.metaPill}>
                          <Ionicons name="barcode-outline" size={11} color={Colors.textMuted} />
                          <Text style={styles.metaPillText}>{slot.subjectCode}</Text>
                        </View>

                        <View style={styles.metaPill}>
                          <Ionicons name="location-outline" size={11} color={Colors.textSecondary} />
                          <Text style={styles.metaPillText}>{slot.room}</Text>
                        </View>

                        {slot.isLab && <Badge label="LAB" variant="purple" size="sm" />}
                        {isCCSubject && <Badge label="YOU TEACH" variant="success" size="sm" />}
                      </View>

                      {/* Faculty Row */}
                      <View style={styles.facultyRow}>
                        <Ionicons name="person-outline" size={12} color={Colors.textMuted} />
                        <Text style={styles.facultyNameText} numberOfLines={1}>
                          Faculty: {slot.facultyName}
                        </Text>
                      </View>

                      {/* If CC teaches this period, show roll call action button */}
                      {isCCSubject && (
                        <TouchableOpacity
                          style={styles.ccSlotActionBtn}
                          onPress={() => handleGoToClass(slot.periodId as PeriodId)}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="checkbox" size={13} color={Colors.primary} />
                          <Text style={styles.ccSlotActionText}>
                            Take Attendance for {slot.periodId} ➔
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* Break Info Note */}
      <View style={styles.footerNoteCard}>
        <Ionicons name="information-circle" size={16} color={Colors.primary} />
        <Text style={styles.footerNoteText}>
          Standard Hours: 08:30 AM to 03:30 PM • Tea Break: 10:10 - 10:25 AM • Lunch Interval: 12:05 - 12:50 PM.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 40,
    maxWidth: 720,
    alignSelf: 'center',
    width: '100%',
  },
  center: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  loadingText: {
    fontSize: 12,
    color: Colors.textSecondary,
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
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  headerIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleBox: {
    flex: 1,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerMainTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 1,
  },

  // 3-Way Mode Switcher
  modeSwitcher: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  modeTabActive: {
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  modeTabText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  modeTabTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },

  // Day Selector Pills
  daySelectorRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dayPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    position: 'relative',
  },
  dayPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dayPillToday: {
    borderColor: Colors.primary,
  },
  dayPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  dayPillTextActive: {
    color: Colors.textInverse,
    fontWeight: '800',
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
    position: 'absolute',
    bottom: 2,
  },

  // Next Duty Hero Card
  nextDutyCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    padding: 14,
    marginBottom: 14,
  },
  dutyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  dutyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  greenPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  dutyTagText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#15803D',
    letterSpacing: 0.4,
  },
  dutyClassName: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.text,
  },
  dutySubjectName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 1,
    marginBottom: 8,
  },
  dutyChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  dutyChip: {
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
  dutyChipHighlight: {
    backgroundColor: '#E0F2FE',
    borderColor: '#BAE6FD',
  },
  dutyChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  goClassActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#16A34A',
    borderRadius: 8,
    paddingVertical: 9,
    gap: 6,
  },
  goClassActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textInverse,
  },

  // Section Wrappers
  sectionWrapper: {
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    paddingRight: 8,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },

  // Staff Duty Cards
  dutyCardsContainer: {
    gap: 8,
  },
  staffDutyItemCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
  },
  staffDutyItemCardCurrent: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  dutyItemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  periodPillBadge: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  periodPillBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: Colors.primary,
  },
  dutyItemTime: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  dutyItemSubject: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 6,
  },
  dutyItemRollBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    borderRadius: 8,
    paddingVertical: 7,
    marginTop: 8,
    gap: 4,
  },
  dutyItemRollText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },

  // Class Master Timetable Cards
  timetableSlotsContainer: {
    gap: 8,
  },
  timetableCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  timetableCardCurrent: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  timetableCardCC: {
    borderLeftWidth: 4,
    borderLeftColor: '#16A34A',
  },
  cardTimeColumn: {
    width: 68,
    backgroundColor: Colors.background,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTimeColumnCurrent: {
    backgroundColor: Colors.primarySoft,
    borderRightColor: Colors.primaryBorder,
  },
  columnPeriodId: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.text,
  },
  columnPeriodIdCurrent: {
    color: Colors.primary,
  },
  columnPeriodTime: {
    fontSize: 9,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
    fontWeight: '600',
    lineHeight: 12,
  },
  liveIndicatorTag: {
    backgroundColor: Colors.primary,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    marginTop: 4,
  },
  liveIndicatorText: {
    fontSize: 8,
    fontWeight: '900',
    color: Colors.textInverse,
  },
  cardDetailsColumn: {
    flex: 1,
    padding: 10,
    justifyContent: 'center',
  },
  slotSubjectTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 4,
  },
  metaChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 4,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 3,
  },
  metaPillText: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  facultyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  facultyNameText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  ccSlotActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 6,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    gap: 4,
  },
  ccSlotActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },

  // Empty & Notes
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 6,
  },
  emptyCardSub: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
  footerNoteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 10,
    padding: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 4,
  },
  footerNoteText: {
    flex: 1,
    fontSize: 10,
    color: Colors.textSecondary,
    lineHeight: 14,
  },
});
