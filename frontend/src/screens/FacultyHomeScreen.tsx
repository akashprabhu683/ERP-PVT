import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { mockTeachingService } from '../services/mock/mockTeachingService';
import {
  TeachingAssignment,
  AttendanceSession,
} from '../types/attendance';
import { getMobileBottomInset } from '../utils/safeArea';

interface FacultyHomeScreenProps {
  onNavigateToAttendance: (assignment?: TeachingAssignment, sessionToCorrect?: AttendanceSession) => void;
  onNavigateToHistory: () => void;
  onNavigateToAvailability: () => void;
  onNavigateToNotifications: () => void;
}

export const FacultyHomeScreen: React.FC<FacultyHomeScreenProps> = ({
  onNavigateToAttendance,
  onNavigateToHistory,
}) => {
  const { currentUser } = useAuth();
  const staffId = currentUser?.staffId || 'FAC001';
  const insets = useSafeAreaInsets();
  const bottomInset = getMobileBottomInset(insets.bottom);

  // State
  const [assignments, setAssignments] = useState<TeachingAssignment[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);

  useEffect(() => {
    loadData();
    const unsub = mockTeachingService.subscribe(() => {
      loadData();
    });
    return unsub;
  }, [staffId]);

  const loadData = async () => {
    const [asgs, sess] = await Promise.all([
      mockTeachingService.getAssignmentsForFaculty(staffId),
      mockTeachingService.getSessionsForFaculty(staffId),
    ]);
    setAssignments(asgs);
    setSessions(sess);
  };

  // Find assignments for P1, P2, P3
  const p1Asg = assignments.find((a) => a.periodId === 'P1');
  const p2Asg = assignments.find((a) => a.periodId === 'P2');
  const p3Asg = assignments.find((a) => a.periodId === 'P3');

  // Match sessions
  const p1Sess = sessions.find((s) => s.periodId === 'P1');
  const p2Sess = sessions.find((s) => s.periodId === 'P2');
  const p3Sess = sessions.find((s) => s.periodId === 'P3');

  // Next Up assignment (default to P3 CSE Year 2 Section A per design)
  const nextUpAssignment = p3Asg || {
    id: 'asg-rajesh-p3',
    facultyId: staffId,
    facultyName: currentUser?.fullName || 'Dr. Rajesh Sharma',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 2,
    section: 'A',
    className: 'CSE · Year 2 · Section A',
    subjectCode: 'CS8391',
    subjectName: 'Data Structures',
    periodId: 'P3' as const,
    dayOfWeek: 'Monday',
    room: 'Hall 201',
  };

  const formattedDate = 'Tuesday, 13 Oct 2026';
  const deptCode = currentUser?.departmentId ? currentUser.departmentId.replace('dept-', '').toUpperCase() : 'CSE';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.contentContainer, { paddingBottom: 20 + bottomInset }]}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Header with Date and Greeting */}
      <View style={styles.header}>
        <Text style={styles.dateText}>
          {formattedDate} · {deptCode}
        </Text>
        <Text style={styles.greetingTitle}>Good morning,</Text>
        <Text style={styles.facultyName}>
          {currentUser?.fullName || 'Dr. Rajesh Sharma'}
        </Text>
      </View>

      {/* 2. Hero Card: NEXT UP */}
      <View style={styles.heroCard}>
        <Text style={styles.heroSubheader}>NEXT UP · P3 · 10:10–11:00</Text>
        <Text style={styles.heroTitle}>CSE · Year 2 · Section A</Text>

        <TouchableOpacity
          style={styles.heroButton}
          onPress={() => onNavigateToAttendance(nextUpAssignment)}
          activeOpacity={0.88}
        >
          <Text style={styles.heroButtonText}>Take attendance</Text>
        </TouchableOpacity>
      </View>

      {/* 3. Section: Today's timetable */}
      <View style={styles.timetableSection}>
        <Text style={styles.sectionTitle}>Today’s timetable</Text>

        {/* Period 1 Row */}
        <TouchableOpacity
          style={styles.periodCard}
          activeOpacity={0.7}
          onPress={() => {
            if (p1Asg) onNavigateToAttendance(p1Asg, p1Sess);
          }}
        >
          <View style={styles.periodLeft}>
            <Text style={styles.periodId}>P1</Text>
          </View>
          <View style={styles.periodMiddle}>
            <Text style={styles.periodClassTitle}>
              {p1Asg?.className || 'CSE · Year 3 · B'}
            </Text>
            <Text style={styles.periodSubtitle}>08:30–09:20</Text>
          </View>
          <View style={styles.periodRight}>
            <View style={styles.acceptedBadge}>
              <Text style={styles.acceptedBadgeText}>Accepted</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Period 2 Row (Rejected · Fix) */}
        <TouchableOpacity
          style={styles.periodCard}
          activeOpacity={0.7}
          onPress={() => {
            if (p2Asg) onNavigateToAttendance(p2Asg, p2Sess);
          }}
        >
          <View style={styles.periodLeft}>
            <Text style={styles.periodId}>P2</Text>
          </View>
          <View style={styles.periodMiddle}>
            <Text style={styles.periodClassTitle}>
              {p2Asg?.className || 'CSE · Year 1 · A'}
            </Text>
            <Text style={styles.periodSubtitle}>
              09:20–10:10 · Reason: roll mismatch
            </Text>
          </View>
          <View style={styles.periodRight}>
            <View style={styles.rejectedBadge}>
              <Text style={styles.rejectedBadgeText}>Rejected · Fix</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Tea Break Banner (Dashed border) */}
        <View style={styles.breakCard}>
          <Text style={styles.breakText}>Tea break · 11:00–11:15</Text>
        </View>

        {/* Period 3 Row (Not taken) */}
        <TouchableOpacity
          style={styles.periodCard}
          activeOpacity={0.7}
          onPress={() => {
            onNavigateToAttendance(nextUpAssignment, p3Sess);
          }}
        >
          <View style={styles.periodLeft}>
            <Text style={styles.periodId}>P3</Text>
          </View>
          <View style={styles.periodMiddle}>
            <Text style={styles.periodClassTitle}>
              {p3Asg?.className || 'CSE · Year 2 · A'}
            </Text>
            <Text style={styles.periodSubtitle}>10:10–11:00</Text>
          </View>
          <View style={styles.periodRight}>
            <View style={styles.notTakenBadge}>
              <Text style={styles.notTakenBadgeText}>Not taken</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contentContainer: {
    paddingHorizontal: 14,
    paddingTop: Platform.OS === 'web' ? 10 : 8,
  },
  header: {
    marginBottom: 10,
  },
  dateText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 2,
    letterSpacing: 0.1,
  },
  greetingTitle: {
    fontSize: 18.5,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 22,
    letterSpacing: -0.3,
  },
  facultyName: {
    fontSize: 18.5,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 22,
    letterSpacing: -0.3,
  },

  /* Hero Card */
  heroCard: {
    backgroundColor: '#1D4ED8', // Vibrant royal blue
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 10,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 3,
  },
  heroSubheader: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#BFDBFE',
    letterSpacing: 0.4,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    marginBottom: 9,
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
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  heroButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
    letterSpacing: -0.1,
  },

  /* Timetable Section */
  timetableSection: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 1,
    letterSpacing: -0.2,
  },
  periodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 7.5,
    paddingHorizontal: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 2,
    elevation: 1,
  },
  periodLeft: {
    width: 26,
  },
  periodId: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  periodMiddle: {
    flex: 1,
    paddingHorizontal: 5,
  },
  periodClassTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 1,
  },
  periodSubtitle: {
    fontSize: 10.5,
    fontWeight: '500',
    color: '#64748B',
  },
  periodRight: {
    alignItems: 'flex-end',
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
  acceptedBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#15803D',
  },
  rejectedBadge: {
    backgroundColor: '#FEE2E2', // soft crimson
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 14,
  },
  rejectedBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#B91C1C',
  },
  notTakenBadge: {
    backgroundColor: '#F1F5F9', // soft slate
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 14,
  },
  notTakenBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#475569',
  },

  /* Break Card */
  breakCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  breakText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
});
