import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { SuperAdminTheme } from '../theme';

interface CalendarDay {
  day: number | null;
  isHoliday?: boolean;
  holidayName?: string;
  isSaturday?: boolean;
  isSunday?: boolean;
}

export const SuperAdminHolidaysScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const [selectedDate, setSelectedDate] = useState('');
  const [reason, setReason] = useState('');
  const [saturdayFollows, setSaturdayFollows] = useState('Monday timetable');

  // October 2026 Calendar days matrix (Oct 1, 2026 was a Thursday)
  // Mon, Tue, Wed, Thu, Fri, Sat, Sun
  const weeks: CalendarDay[][] = [
    // Week 1: Mon-Wed blank, Thu Oct 1, Fri Oct 2 (Holiday), Sat Oct 3 (Sat), Sun Oct 4 (Sun)
    [
      { day: null },
      { day: null },
      { day: null },
      { day: 1 },
      { day: 2, isHoliday: true, holidayName: 'Holiday' },
      { day: 3, isSaturday: true },
      { day: 4, isSunday: true },
    ],
    // Week 2: Oct 5-11
    [
      { day: 5 },
      { day: 6 },
      { day: 7 },
      { day: 8 },
      { day: 9 },
      { day: 10, isSaturday: true },
      { day: 11, isSunday: true },
    ],
    // Week 3: Oct 12-18
    [
      { day: 12 },
      { day: 13 },
      { day: 14 },
      { day: 15 },
      { day: 16 },
      { day: 17, isSaturday: true },
      { day: 18, isSunday: true },
    ],
    // Week 4: Oct 19-25
    [
      { day: 19 },
      { day: 20, isHoliday: true, holidayName: 'Holiday' },
      { day: 21 },
      { day: 22 },
      { day: 23 },
      { day: 24, isSaturday: true },
      { day: 25, isSunday: true },
    ],
    // Week 5: Oct 26-31
    [
      { day: 26 },
      { day: 27 },
      { day: 28 },
      { day: 29 },
      { day: 30 },
      { day: 31, isSaturday: true },
      { day: null },
    ],
  ];

  const handleSaveHoliday = () => {
    if (!selectedDate.trim() || !reason.trim()) {
      Alert.alert('Incomplete Fields', 'Please specify a date and reason for the holiday.');
      return;
    }
    Alert.alert('Holiday Registered', `Holiday on ${selectedDate} saved successfully.`);
    setSelectedDate('');
    setReason('');
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scrollContent}>
      <View style={styles.contentRow}>
        {/* Left Calendar Grid Card */}
        <View style={styles.calendarCard}>
          <Text style={styles.monthTitle}>October 2026</Text>

          {/* Weekday headers */}
          <View style={styles.weekHeaderRow}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <Text key={d} style={styles.weekHeaderCol}>
                {d}
              </Text>
            ))}
          </View>

          {/* Calendar Grid Matrix */}
          <View style={styles.gridMatrix}>
            {weeks.map((week, wIdx) => (
              <View key={wIdx} style={styles.weekRow}>
                {week.map((cell, cIdx) => {
                  if (cell.day === null) {
                    return <View key={cIdx} style={styles.emptyDayCell} />;
                  }

                  return (
                    <View
                      key={cIdx}
                      style={[
                        styles.dayCell,
                        cell.isSunday && styles.sundayCell,
                        cell.isHoliday && styles.holidayCell,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayNumber,
                          cell.isHoliday && styles.holidayText,
                        ]}
                      >
                        {cell.day}
                      </Text>
                      {cell.isHoliday && (
                        <Text style={styles.holidayBadgeText}>{cell.holidayName}</Text>
                      )}
                      {cell.isSaturday && (
                        <Text style={styles.saturdayBadgeText}>Sat</Text>
                      )}
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {/* Right Form Card: Add a holiday */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Add a holiday</Text>

          <Text style={styles.inputLabel}>Date</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Pick a date"
            placeholderTextColor={SuperAdminTheme.muted}
            value={selectedDate}
            onChangeText={setSelectedDate}
          />

          <Text style={styles.inputLabel}>Reason</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Festival"
            placeholderTextColor={SuperAdminTheme.muted}
            value={reason}
            onChangeText={setReason}
          />

          {/* Saturdays Follow Selector */}
          <TouchableOpacity
            style={styles.dropdownBtn}
            onPress={() => {
              const options = [
                'Monday timetable',
                'Tuesday timetable',
                'Wednesday timetable',
                'Thursday timetable',
                'Friday timetable',
              ];
              const curIdx = options.indexOf(saturdayFollows);
              setSaturdayFollows(options[(curIdx + 1) % options.length]);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.dropdownBtnText}>
              Saturdays follow: {saturdayFollows}
            </Text>
          </TouchableOpacity>

          {/* Warning / Disclaimer notice banner */}
          <View style={styles.noticeBanner}>
            <Text style={styles.noticeBannerText}>
              Closing a day after it has started isn't covered yet. The college is still deciding the rule.
            </Text>
          </View>

          {/* Save Holiday Button */}
          <TouchableOpacity
            style={styles.saveBtn}
            onPress={handleSaveHoliday}
            activeOpacity={0.8}
          >
            <Text style={styles.saveBtnText}>Save holiday</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: SuperAdminTheme.paper,
  },
  scrollContent: {
    paddingHorizontal: 32,
    paddingBottom: 48,
  },
  contentRow: {
    flexDirection: 'row',
    gap: 24,
    alignItems: 'flex-start',
  },
  calendarCard: {
    flex: 2,
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 24,
  },
  monthTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    marginBottom: 20,
  },
  weekHeaderRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  weekHeaderCol: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  gridMatrix: {
    gap: 8,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 8,
  },
  emptyDayCell: {
    flex: 1,
    height: 72,
  },
  dayCell: {
    flex: 1,
    height: 72,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 8,
    padding: 8,
    justifyContent: 'space-between',
  },
  sundayCell: {
    backgroundColor: SuperAdminTheme.sand,
    borderColor: SuperAdminTheme.border,
  },
  holidayCell: {
    backgroundColor: '#F9DFDC',
    borderColor: '#EAAFB0',
  },
  dayNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  holidayText: {
    color: SuperAdminTheme.brick,
  },
  holidayBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: SuperAdminTheme.brick,
    fontFamily: SuperAdminTheme.fontBody,
  },
  saturdayBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  formCard: {
    flex: 1.3,
    minWidth: 320,
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 24,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
    marginBottom: 6,
  },
  textInput: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    fontSize: 14,
    color: SuperAdminTheme.ink,
    marginBottom: 16,
  },
  dropdownBtn: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    paddingHorizontal: 14,
    marginBottom: 20,
  },
  dropdownBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  noticeBanner: {
    backgroundColor: '#FDE8C7',
    padding: 14,
    borderRadius: 8,
    marginBottom: 24,
  },
  noticeBannerText: {
    color: '#7D4E00',
    fontSize: 13,
    lineHeight: 18,
    fontFamily: SuperAdminTheme.fontBody,
  },
  saveBtn: {
    height: 48,
    borderRadius: 8,
    backgroundColor: SuperAdminTheme.marigold,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
});
