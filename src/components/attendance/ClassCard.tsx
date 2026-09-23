import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { ClassItem, AttendanceSession } from '../../types/attendance';

interface ClassCardProps {
  classItem: ClassItem;
  todaySession?: AttendanceSession;
  onPress: () => void;
}

export const ClassCard: React.FC<ClassCardProps> = ({
  classItem,
  todaySession,
  onPress,
}) => {
  const isMarked = !!todaySession;

  return (
    <TouchableOpacity
      style={[styles.card, isMarked && styles.cardMarked]}
      activeOpacity={0.85}
      onPress={onPress}
    >
      <View style={styles.topRow}>
        <View style={styles.iconAndTitle}>
          <View style={[styles.iconBox, isMarked ? styles.iconBoxMarked : styles.iconBoxPending]}>
            <Ionicons
              name={isMarked ? 'checkmark-circle' : 'people'}
              size={24}
              color={isMarked ? Colors.presentDark : Colors.primaryLight}
            />
          </View>
          <View>
            <Text style={styles.className}>{classItem.name}</Text>
            <Text style={styles.studentMeta}>
              {classItem.studentCount} Students Enrolled • Year {classItem.year}
            </Text>
          </View>
        </View>

        {isMarked ? (
          <View style={styles.markedBadge}>
            <Ionicons name="checkmark-sharp" size={14} color={Colors.presentDark} />
            <Text style={styles.markedBadgeText}>Recorded Today</Text>
          </View>
        ) : (
          <View style={styles.pendingBadge}>
            <Text style={styles.pendingBadgeText}>Pending</Text>
          </View>
        )}
      </View>

      {isMarked && todaySession ? (
        <View style={styles.statsBanner}>
          <Text style={styles.statsText}>
            Attendance: <Text style={styles.statsHighlight}>{todaySession.presentCount}/{todaySession.totalStudents} Present</Text> ({Math.round((todaySession.presentCount / todaySession.totalStudents) * 100)}%)
          </Text>
          <Text style={styles.timeText}>{todaySession.timeSlot}</Text>
        </View>
      ) : null}

      <View style={styles.actionRow}>
        <View style={[styles.actionBtn, isMarked ? styles.actionBtnSecondary : styles.actionBtnPrimary]}>
          <Ionicons
            name={isMarked ? 'create-outline' : 'flash-outline'}
            size={18}
            color={isMarked ? Colors.primaryDark : Colors.textInverse}
            style={{ marginRight: 6 }}
          />
          <Text style={[styles.actionBtnText, isMarked ? styles.actionBtnTextSecondary : styles.actionBtnTextPrimary]}>
            {isMarked ? 'Review / Edit Attendance' : 'Start Attendance Roll Call'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  cardMarked: {
    borderColor: Colors.presentBorder,
    backgroundColor: '#FBFDFB',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  iconAndTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  iconBoxPending: {
    backgroundColor: Colors.primarySoft,
  },
  iconBoxMarked: {
    backgroundColor: Colors.presentSoft,
  },
  className: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.2,
  },
  studentMeta: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  markedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.presentSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
  },
  markedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.presentDark,
    marginLeft: 4,
  },
  pendingBadge: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  pendingBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  statsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 14,
  },
  statsText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  statsHighlight: {
    fontWeight: '700',
    color: Colors.presentDark,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  actionRow: {
    marginTop: 14,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionBtnPrimary: {
    backgroundColor: Colors.primary,
  },
  actionBtnSecondary: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  actionBtnTextPrimary: {
    color: Colors.textInverse,
  },
  actionBtnTextSecondary: {
    color: Colors.text,
  },
});
