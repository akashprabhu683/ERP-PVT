import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { mockTeachingService } from '../services/mock/mockTeachingService';
import {
  TeachingAssignment,
  AttendanceSession,
} from '../types/attendance';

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
      contentContainerStyle={styles.contentContainer}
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
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'web' ? 24 : 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 8,
    letterSpacing: 0.1,
  },
  greetingTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 32,
    letterSpacing: -0.5,
  },
  facultyName: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 32,
    letterSpacing: -0.5,
  },

  /* Hero Card */
  heroCard: {
    backgroundColor: '#1D4ED8', // Vibrant royal blue
    borderRadius: 20,
    padding: 22,
    marginBottom: 28,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 8,
  },
  heroSubheader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#BFDBFE',
    letterSpacing: 0.6,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    marginBottom: 20,
  },
  heroButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  heroButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1D4ED8',
    letterSpacing: -0.2,
  },

  /* Timetable Section */
  timetableSection: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  periodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 15,
    paddingHorizontal: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  periodLeft: {
    width: 36,
  },
  periodId: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  periodMiddle: {
    flex: 1,
    paddingHorizontal: 8,
  },
  periodClassTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 3,
  },
  periodSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },
  periodRight: {
    alignItems: 'flex-end',
  },

  /* Badges */
  acceptedBadge: {
    backgroundColor: '#DCFCE7', // soft emerald
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  acceptedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  rejectedBadge: {
    backgroundColor: '#FEE2E2', // soft crimson
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  rejectedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B91C1C',
  },
  notTakenBadge: {
    backgroundColor: '#F1F5F9', // soft slate
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  notTakenBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },

  /* Break Card */
  breakCard: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  breakText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
});
