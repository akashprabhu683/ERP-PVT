import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { SectionItem, AttendanceSession } from '../../types/attendance';

interface SectionCardProps {
  sectionItem: SectionItem;
  todaySession?: AttendanceSession;
  onPress: () => void;
}

export const SectionCard: React.FC<SectionCardProps> = ({
  sectionItem,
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
            <Text style={styles.sectionName}>{sectionItem.name}</Text>
            <Text style={styles.studentMeta}>
              {sectionItem.studentCount} Students Enrolled • Year {sectionItem.year}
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
            Attendance: <Text style={styles.statsHighlight}>{todaySession.presentCount}/{todaySession.totalStudents} Present</Text> ({Math.round((todaySession.presentCount / (todaySession.totalStudents || 1)) * 100)}%)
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

// Compatibility export
export const ClassCard = SectionCard;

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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  iconAndTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconBoxPending: {
    backgroundColor: Colors.primarySoft,
  },
  iconBoxMarked: {
    backgroundColor: Colors.presentSoft,
  },
  sectionName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  studentMeta: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  markedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.presentSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  markedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.presentDark,
  },
  pendingBadge: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  pendingBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  statsBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 14,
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
    color: Colors.textMuted,
    fontWeight: '600',
  },
  actionRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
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
    color: Colors.primaryDark,
  },
});
