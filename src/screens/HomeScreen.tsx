import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useAttendance } from '../context/AttendanceContext';
import { useAuth } from '../context/AuthContext';
import { SessionDetailModal } from './SessionDetailModal';
import { AttendanceSession } from '../types/attendance';
import { Badge } from '../components/common/Badge';
import { isActiveClassCoordinator } from '../utils/permissions';

interface HomeScreenProps {
  onNavigateToAttendance: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigateToAttendance }) => {
  const { faculty, todaySessions } = useAttendance();
  const { currentUser } = useAuth();
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);

  const isCC = isActiveClassCoordinator(currentUser);
  const facultyName = currentUser?.fullName || faculty.fullName;
  const departmentName = currentUser?.departmentName || faculty.department;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Top Identity Header */}
      <View style={styles.header}>
        <View style={styles.headerBadgeRow}>
          <View style={styles.campusBadge}>
            <Ionicons name="business" size={14} color={Colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.campusBadgeText}>CAMPUS ERP</Text>
          </View>
          {isCC && <Badge label={`CC • ${currentUser?.ccClassId || 'CSE III-A'}`} variant="success" size="sm" />}
        </View>

        <Text style={styles.greeting}>{getGreeting()},</Text>
        <Text style={styles.facultyName}>{facultyName}</Text>
        <Text style={styles.departmentName}>{departmentName}</Text>
        <Text style={styles.dateText}>📅 {formattedDate}</Text>
      </View>

      {/* Class Coordinator Active Duty Banner (Requirement 3) */}
      {isCC && (
        <View style={styles.ccDutyCard}>
          <View style={styles.ccDutyHeader}>
            <View style={styles.ccDutyIcon}>
              <Ionicons name="ribbon" size={20} color={Colors.presentDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.ccDutyTitle}>Class Coordinator Assignment</Text>
              <Text style={styles.ccDutySub}>Coordinating Batch: {currentUser?.ccClassId || 'CSE III-A'}</Text>
            </View>
            <Badge label="ACTIVE DUTY" variant="success" size="sm" />
          </View>
          <Text style={styles.ccDutyDesc}>
            You are assigned as Class Coordinator for {currentUser?.ccClassId || 'CSE III-A'}. Monitor daily first-hour roll calls, track student leave, and submit condonation reports.
          </Text>
          <TouchableOpacity
            style={styles.ccDutyBtn}
            onPress={onNavigateToAttendance}
            activeOpacity={0.8}
          >
            <Ionicons name="checkbox-outline" size={16} color={Colors.presentDark} style={{ marginRight: 6 }} />
            <Text style={styles.ccDutyBtnText}>Take Attendance for {currentUser?.ccClassId || 'CSE III-A'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Hero Action Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroGlow} />
        <View style={styles.heroContent}>
          <View style={styles.heroIconBox}>
            <Ionicons name="flash" size={28} color={Colors.surface} />
          </View>
          <Text style={styles.heroTitle}>Ready for Roll Call?</Text>
          <Text style={styles.heroSubtitle}>
            Select any year and class to start quick Tinder-style swipe attendance.
          </Text>

          <TouchableOpacity
            style={styles.heroBtn}
            onPress={onNavigateToAttendance}
            activeOpacity={0.85}
          >
            <Ionicons name="rocket-outline" size={18} color={Colors.primaryDark} style={{ marginRight: 8 }} />
            <Text style={styles.heroBtnText}>Take Attendance Now</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Today's Activity Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleWithDot}>
            <View style={styles.activeDot} />
            <Text style={styles.sectionTitle}>Today's Activity</Text>
          </View>
          <Text style={styles.sessionCountText}>
            {todaySessions.length} {todaySessions.length === 1 ? 'class' : 'classes'} recorded
          </Text>
        </View>

        {todaySessions.length === 0 ? (
          <View style={styles.emptyActivityCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="calendar-outline" size={32} color={Colors.textMuted} />
            </View>
            <Text style={styles.emptyActivityTitle}>No attendance recorded today</Text>
            <Text style={styles.emptyActivitySubtitle}>
              Tap the button above to begin roll call for any class.
            </Text>
          </View>
        ) : (
          todaySessions.map((session) => {
            const percentage = Math.round((session.presentCount / (session.totalStudents || 1)) * 100);

            return (
              <TouchableOpacity
                key={session.id}
                style={styles.activityCard}
                activeOpacity={0.8}
                onPress={() => setSelectedSession(session)}
              >
                <View style={styles.activityCardTop}>
                  <View style={styles.activityTitleGroup}>
                    <Text style={styles.activityClassText}>
                      Year {session.year} • {session.section ? `Section ${session.section}` : session.className}
                    </Text>
                    <Text style={styles.activityDeptText}>{session.departmentName}</Text>
                  </View>
                  <View style={styles.ratePill}>
                    <Ionicons name="checkmark-circle" size={14} color={Colors.presentDark} />
                    <Text style={styles.ratePillText}>{percentage}%</Text>
                  </View>
                </View>

                <View style={styles.activityFooter}>
                  <Text style={styles.tallySnippet}>
                    <Text style={{ fontWeight: '700', color: Colors.presentDark }}>{session.presentCount} Present</Text> •{' '}
                    <Text style={{ fontWeight: '600', color: Colors.absentDark }}>{session.absentCount} Absent</Text>
                  </Text>
                  <View style={styles.viewRosterBtn}>
                    <Text style={styles.viewRosterText}>View Roster</Text>
                    <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {/* Session Detail Modal */}
      <SessionDetailModal
        session={selectedSession}
        visible={!!selectedSession}
        onClose={() => setSelectedSession(null)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  campusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 10,
  },
  campusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.8,
  },
  greeting: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  facultyName: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
    marginTop: 2,
  },
  departmentName: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primaryLight,
    marginTop: 6,
  },
  heroCard: {
    backgroundColor: Colors.primaryDark,
    borderRadius: 22,
    padding: 22,
    marginBottom: 28,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
  heroGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(59, 130, 246, 0.25)',
  },
  heroContent: {
    position: 'relative',
    zIndex: 1,
  },
  heroIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.surface,
    letterSpacing: -0.2,
  },
  heroSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.75)',
    marginTop: 4,
    lineHeight: 18,
    marginBottom: 18,
  },
  heroBtn: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  heroBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitleWithDot: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.present,
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  sessionCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  emptyActivityCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyActivityTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  emptyActivitySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  activityCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  activityCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  activityTitleGroup: {
    flex: 1,
  },
  activityClassText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  activityDeptText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  ratePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.presentSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  ratePillText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.presentDark,
  },
  activityFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    marginTop: 10,
  },
  tallySnippet: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  viewRosterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewRosterText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    marginRight: 2,
  },
  headerBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  ccDutyCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.presentBorder,
    padding: 16,
    marginBottom: 16,
  },
  ccDutyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  ccDutyIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.presentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ccDutyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  ccDutySub: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.presentDark,
  },
  ccDutyDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  ccDutyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  ccDutyBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.presentDark,
  },
});

export const FacultyHomeScreen = HomeScreen;

