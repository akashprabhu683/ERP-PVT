import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography } from '../theme/colors';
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.contentContainer, { paddingBottom: 24 + bottomInset }]}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Header with Date and Editorial Serif Greeting */}
      <View style={styles.header}>
        <Text style={styles.dateText}>{formattedDate}</Text>
        <Text style={styles.greetingTitle}>Good morning,</Text>
        <Text style={styles.facultyName}>
          {currentUser?.fullName || 'Dr. Rajesh Sharma'}
        </Text>
      </View>

      {/* 2. Next Up Hero Card: Wooden Frame Slate Chalkboard */}
      <View style={styles.chalkboardFrame}>
        <View style={styles.chalkboardSurface}>
          <Text style={styles.chalkboardSubheader}>Next up, P3 · 10:10</Text>
          <Text style={styles.chalkboardTitle}>CSE · Year 2 · A</Text>

          <TouchableOpacity
            style={styles.chalkboardButton}
            onPress={() => onNavigateToAttendance(nextUpAssignment)}
            activeOpacity={0.88}
          >
            <Text style={styles.chalkboardButtonText}>Take attendance</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 3. Your Modules Hub */}
      <View style={styles.sectionHeaderWrap}>
        <Text style={styles.sectionTitle}>Your modules</Text>
      </View>

      <View style={styles.modulesGrid}>
        {/* Module 1: Attendance */}
        <TouchableOpacity
          style={styles.moduleCard}
          activeOpacity={0.8}
          onPress={() => onNavigateToAttendance(nextUpAssignment)}
        >
          <View style={[styles.moduleIconCircle, { backgroundColor: Colors.moduleAttendanceBg }]}>
            <Ionicons name="checkmark-done" size={20} color={Colors.moduleAttendanceIcon} />
          </View>
          <Text style={styles.moduleTitle}>Attendance</Text>
          <Text style={styles.moduleSubtitle}>Roll call & sync</Text>
        </TouchableOpacity>

        {/* Module 2: CCR */}
        <TouchableOpacity
          style={styles.moduleCard}
          activeOpacity={0.8}
          onPress={onNavigateToHistory}
        >
          <View style={[styles.moduleIconCircle, { backgroundColor: Colors.moduleCCBg }]}>
            <Ionicons name="bar-chart" size={18} color={Colors.moduleCCIcon} />
          </View>
          <Text style={styles.moduleTitle}>CCR</Text>
          <Text style={styles.moduleSubtitle}>Review records</Text>
        </TouchableOpacity>

        {/* Module 3: QP Generator */}
        <View style={styles.moduleCard}>
          <View style={[styles.moduleIconCircle, { backgroundColor: Colors.moduleQPBg }]}>
            <Ionicons name="document-text" size={19} color={Colors.moduleQPIcon} />
          </View>
          <Text style={styles.moduleTitle}>QP Gen</Text>
          <Text style={styles.moduleSubtitle}>Question papers</Text>
        </View>
      </View>

      {/* 4. Section: Today's classes */}
      <View style={styles.sectionHeaderWrap}>
        <Text style={styles.sectionTitle}>Today’s classes</Text>
      </View>

      <View style={styles.classesList}>
        {/* Period 1 Row (Accepted) */}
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
              09:20–10:10 · roll mismatch
            </Text>
          </View>
          <View style={styles.periodRight}>
            <View style={styles.rejectedBadge}>
              <Text style={styles.rejectedBadgeText}>Fix now</Text>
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
    backgroundColor: Colors.background,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'web' ? 14 : 10,
  },
  header: {
    marginBottom: 14,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textMuted,
    marginBottom: 4,
    letterSpacing: 0.2,
  },
  greetingTitle: {
    fontSize: 24,
    fontFamily: Typography.fontFamilySerif,
    fontWeight: '700',
    color: Colors.text,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  facultyName: {
    fontSize: 24,
    fontFamily: Typography.fontFamilySerif,
    fontWeight: '700',
    color: Colors.text,
    lineHeight: 28,
    letterSpacing: -0.3,
  },

  /* Chalkboard Hero Card */
  chalkboardFrame: {
    backgroundColor: Colors.chalkboardWood,
    borderWidth: 3.5,
    borderColor: Colors.chalkboardWoodBorder,
    borderRadius: 16,
    padding: 3,
    marginBottom: 18,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  chalkboardSurface: {
    backgroundColor: Colors.chalkboardSurface,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  chalkboardSubheader: {
    fontFamily: Typography.fontFamilyCursive,
    fontSize: 19,
    color: Colors.chalkYellow,
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  chalkboardTitle: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    marginBottom: 14,
  },
  chalkboardButton: {
    backgroundColor: Colors.amber,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.amberDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  chalkboardButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.ctaText,
    letterSpacing: -0.1,
  },

  /* Section Header */
  sectionHeaderWrap: {
    marginBottom: 10,
    marginTop: 4,
  },
  sectionTitle: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.2,
  },

  /* Modules Hub Grid */
  modulesGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  moduleCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  moduleIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  moduleTitle: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
    textAlign: 'center',
  },
  moduleSubtitle: {
    fontSize: 10,
    fontWeight: '500',
    color: Colors.textMuted,
    textAlign: 'center',
  },

  /* Classes List */
  classesList: {
    gap: 8,
  },
  periodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 10,
    paddingHorizontal: 14,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  periodLeft: {
    width: 32,
  },
  periodId: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  periodMiddle: {
    flex: 1,
    paddingHorizontal: 6,
  },
  periodClassTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  periodSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  periodRight: {
    alignItems: 'flex-end',
  },

  /* Badges */
  acceptedBadge: {
    backgroundColor: Colors.acceptedSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  acceptedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.accepted,
  },
  rejectedBadge: {
    backgroundColor: Colors.rejectedSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  rejectedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.rejected,
  },
  notTakenBadge: {
    backgroundColor: Colors.notTakenSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  notTakenBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.notTakenText,
  },

  /* Break Card */
  breakCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.borderDark,
    borderRadius: 10,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
  },
  breakText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textMuted,
  },
});
