import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Badge } from '../common/Badge';
import { DayOfWeek, TimetableSlot } from '../../types/hod';
import { COLLEGE_PERIODS } from '../../utils/periodSchedule';

interface WeeklyTimetableGridProps {
  slots: TimetableSlot[];
  selectedClass?: string;
  onEditSlot: (slot: TimetableSlot) => void;
  onDeleteSlot: (slot: TimetableSlot) => void;
  onAddSlotForCell: (day: DayOfWeek, periodId: string) => void;
  isSaturdayWorking?: boolean;
}

const DEFAULT_DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export const WeeklyTimetableGrid: React.FC<WeeklyTimetableGridProps> = ({
  slots,
  selectedClass,
  onEditSlot,
  onDeleteSlot,
  onAddSlotForCell,
  isSaturdayWorking = false,
}) => {
  const displayDays: DayOfWeek[] = isSaturdayWorking ? [...DEFAULT_DAYS, 'Saturday'] : DEFAULT_DAYS;

  const filteredSlots = selectedClass && selectedClass !== 'ALL'
    ? slots.filter((s) => s.className === selectedClass)
    : slots;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.horizontalScroll}>
      <View style={styles.gridContainer}>
        {/* Header Row */}
        <View style={styles.headerRow}>
          <View style={[styles.cellHeader, styles.periodHeaderCol]}>
            <Text style={styles.headerTitle}>Period / Time</Text>
          </View>
          {displayDays.map((day) => (
            <View key={day} style={[styles.cellHeader, styles.dayCol]}>
              <Text style={styles.headerTitle}>{day}</Text>
              <Text style={styles.headerDaySub}>
                {filteredSlots.filter((s) => s.dayOfWeek === day).length} sessions
              </Text>
            </View>
          ))}
        </View>

        {/* Period Rows */}
        {COLLEGE_PERIODS.map((period) => {
          if (period.type === 'BREAK' || period.type === 'LUNCH') {
            return (
              <View key={period.id} style={styles.breakRow}>
                <View style={[styles.periodCol, styles.breakCol]}>
                  <Text style={styles.breakPeriodText}>{period.label}</Text>
                  <Text style={styles.breakPeriodTime}>{period.startTime} - {period.endTime}</Text>
                </View>
                <View style={styles.breakSpanCol}>
                  <Text style={styles.breakSpanText}>
                    {period.type === 'LUNCH' ? '🍽️ Institutional Lunch Break' : '☕ Morning Tea Break'} ({period.startTime} - {period.endTime})
                  </Text>
                </View>
              </View>
            );
          }

          return (
            <View key={period.id} style={styles.periodRow}>
              {/* Left Column: Period info */}
              <View style={[styles.periodCol, styles.periodHeaderCol]}>
                <Text style={styles.periodLabel}>{period.id}</Text>
                <Text style={styles.periodTime}>{period.startTime}</Text>
                <Text style={styles.periodTimeEnd}>{period.endTime}</Text>
              </View>

              {/* Day Columns */}
              {displayDays.map((day) => {
                const cellSlots = filteredSlots.filter(
                  (s) => s.dayOfWeek === day && s.periodId === period.id
                );

                return (
                  <View key={day} style={[styles.slotCell, styles.dayCol]}>
                    {cellSlots.length === 0 ? (
                      <TouchableOpacity
                        style={styles.emptySlotCell}
                        onPress={() => onAddSlotForCell(day, period.id)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="add" size={16} color={Colors.textMuted} />
                        <Text style={styles.emptySlotText}>Free</Text>
                      </TouchableOpacity>
                    ) : (
                      cellSlots.map((slot) => (
                        <View
                          key={slot.id}
                          style={[
                            styles.slotItem,
                            slot.isLab ? styles.slotItemLab : styles.slotItemTheory,
                          ]}
                        >
                          <View style={styles.slotItemHeader}>
                            <Text style={styles.slotItemCode}>{slot.subjectCode}</Text>
                            <View style={styles.slotActions}>
                              <TouchableOpacity
                                onPress={() => onEditSlot(slot)}
                                style={styles.iconBtn}
                                hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                              >
                                <Ionicons name="pencil" size={13} color={Colors.primary} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => onDeleteSlot(slot)}
                                style={styles.iconBtn}
                                hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                              >
                                <Ionicons name="trash-outline" size={13} color={Colors.absentDark} />
                              </TouchableOpacity>
                            </View>
                          </View>

                          <Text style={styles.slotItemSubject} numberOfLines={2}>
                            {slot.subjectName}
                          </Text>

                          <View style={styles.slotItemMeta}>
                            <Text style={styles.slotItemFaculty} numberOfLines={1}>
                              👤 {slot.facultyName.replace('Prof. ', '')}
                            </Text>
                          </View>

                          <View style={styles.slotItemFooter}>
                            <Text style={styles.slotItemClass}>{slot.className}</Text>
                            <Text style={styles.slotItemRoom}>📍 {slot.room}</Text>
                          </View>

                          {slot.isLab && (
                            <View style={styles.labStamp}>
                              <Text style={styles.labStampText}>LAB</Text>
                            </View>
                          )}
                        </View>
                      ))
                    )}
                  </View>
                );
              })}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  horizontalScroll: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
  },
  gridContainer: {
    minWidth: 880,
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  cellHeader: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  periodHeaderCol: {
    width: 90,
  },
  dayCol: {
    width: 155,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  headerDaySub: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
  },
  periodRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    minHeight: 105,
  },
  periodCol: {
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  periodLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  periodTime: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  periodTimeEnd: {
    fontSize: 9,
    color: Colors.textMuted,
  },
  breakRow: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    height: 38,
  },
  breakCol: {
    width: 90,
    height: '100%',
    padding: 2,
  },
  breakPeriodText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  breakPeriodTime: {
    fontSize: 8,
    color: Colors.textMuted,
  },
  breakSpanCol: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  breakSpanText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  slotCell: {
    padding: 4,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    justifyContent: 'center',
  },
  emptySlotCell: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    minHeight: 90,
  },
  emptySlotText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
    marginTop: 2,
  },
  slotItem: {
    borderRadius: 8,
    padding: 7,
    borderWidth: 1,
    marginBottom: 4,
  },
  slotItemTheory: {
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
  },
  slotItemLab: {
    backgroundColor: '#FDF4FF',
    borderColor: '#F0ABFC',
  },
  slotItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  slotItemCode: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.text,
  },
  slotActions: {
    flexDirection: 'row',
    gap: 4,
  },
  iconBtn: {
    padding: 2,
  },
  slotItemSubject: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text,
    lineHeight: 14,
    marginBottom: 4,
  },
  slotItemMeta: {
    marginBottom: 3,
  },
  slotItemFaculty: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  slotItemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
    paddingTop: 3,
    marginTop: 2,
  },
  slotItemClass: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  slotItemRoom: {
    fontSize: 9,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  labStamp: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: '#C026D3',
    paddingVertical: 1,
    paddingHorizontal: 3,
    borderRadius: 3,
    opacity: 0.15,
  },
  labStampText: {
    color: '#FFF',
    fontSize: 7,
    fontWeight: '800',
  },
});
