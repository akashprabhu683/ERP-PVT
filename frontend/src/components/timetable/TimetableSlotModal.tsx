import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { DayOfWeek, TimetableSlot } from '../../types/hod';
import { AcademicYear, PeriodId } from '../../types/attendance';
import { COLLEGE_PERIODS } from '../../utils/periodSchedule';

interface TimetableSlotModalProps {
  visible: boolean;
  onClose: () => void;
  slotToEdit?: TimetableSlot | null;
  defaultDay?: DayOfWeek;
  onSave: (slotData: Omit<TimetableSlot, 'id'>, slotId?: string) => Promise<void>;
  departmentClasses?: string[];
}

const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TEACHING_PERIODS = COLLEGE_PERIODS.filter((p) => p.type === 'PERIOD');

export const TimetableSlotModal: React.FC<TimetableSlotModalProps> = ({
  visible,
  onClose,
  slotToEdit,
  defaultDay = 'Monday',
  onSave,
  departmentClasses = ['CSE III-A', 'CSE III-B', 'CSE II-A', 'CSE II-B', 'CSE IV-A'],
}) => {
  const isEditing = !!slotToEdit;

  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(defaultDay);
  const [periodId, setPeriodId] = useState<PeriodId>('P1');
  const [className, setClassName] = useState<string>('CSE III-A');
  const [subjectCode, setSubjectCode] = useState<string>('');
  const [subjectName, setSubjectName] = useState<string>('');
  const [facultyName, setFacultyName] = useState<string>('');
  const [facultyId, setFacultyId] = useState<string>('FAC001');
  const [room, setRoom] = useState<string>('Hall 301');
  const [isLab, setIsLab] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (slotToEdit) {
      setDayOfWeek(slotToEdit.dayOfWeek);
      setPeriodId(slotToEdit.periodId);
      setClassName(slotToEdit.className);
      setSubjectCode(slotToEdit.subjectCode);
      setSubjectName(slotToEdit.subjectName);
      setFacultyName(slotToEdit.facultyName);
      setFacultyId(slotToEdit.facultyId);
      setRoom(slotToEdit.room);
      setIsLab(!!slotToEdit.isLab);
    } else {
      setDayOfWeek(defaultDay);
      setPeriodId('P1');
      setClassName(departmentClasses[0] || 'CSE III-A');
      setSubjectCode('');
      setSubjectName('');
      setFacultyName('');
      setFacultyId('FAC001');
      setRoom('Hall 301');
      setIsLab(false);
    }
  }, [slotToEdit, defaultDay, visible]);

  const handleConfirmSave = async () => {
    if (!subjectName.trim()) {
      Alert.alert('Validation Error', 'Subject Name is required.');
      return;
    }
    if (!facultyName.trim()) {
      Alert.alert('Validation Error', 'Faculty Name is required.');
      return;
    }

    let inferredYear: AcademicYear = 3;
    if (className.includes('I-') || className.includes('1st')) inferredYear = 1;
    else if (className.includes('II-') || className.includes('2nd')) inferredYear = 2;
    else if (className.includes('III-') || className.includes('3rd')) inferredYear = 3;
    else if (className.includes('IV-') || className.includes('4th')) inferredYear = 4;

    const section = className.split('-')[1]?.trim() || 'A';

    try {
      setSaving(true);
      await onSave(
        {
          dayOfWeek,
          periodId,
          className,
          subjectCode: subjectCode.trim() || 'SUB01',
          subjectName: subjectName.trim(),
          facultyId: facultyId.trim() || 'FAC001',
          facultyName: facultyName.trim(),
          room: room.trim() || 'Hall 301',
          year: inferredYear,
          section,
          isLab,
        },
        slotToEdit?.id
      );
      setSaving(false);
      onClose();
    } catch (err: any) {
      setSaving(false);
      Alert.alert('Error', err.message || 'Failed to save timetable slot.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>
                {isEditing ? 'Edit Timetable Slot' : 'Add Weekly Timetable Slot'}
              </Text>
              <Text style={styles.subtitle}>
                {isEditing ? `Modifying slot for ${slotToEdit?.subjectCode}` : 'Insert teaching period into master schedule'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.formScroll} contentContainerStyle={styles.formContent}>
            {/* Day of Week */}
            <Text style={styles.label}>Day of Week *</Text>
            <View style={styles.chipRow}>
              {DAYS.map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[styles.chip, dayOfWeek === d && styles.chipActive]}
                  onPress={() => setDayOfWeek(d)}
                >
                  <Text style={[styles.chipText, dayOfWeek === d && styles.chipTextActive]}>
                    {d.slice(0, 3)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Teaching Period */}
            <Text style={[styles.label, { marginTop: 14 }]}>Teaching Period *</Text>
            <View style={styles.chipRow}>
              {TEACHING_PERIODS.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  style={[styles.periodChip, periodId === p.id && styles.periodChipActive]}
                  onPress={() => setPeriodId(p.id as PeriodId)}
                >
                  <Text style={[styles.periodChipText, periodId === p.id && styles.periodChipTextActive]}>
                    {p.id}
                  </Text>
                  <Text style={[styles.periodChipTime, periodId === p.id && styles.periodChipTimeActive]}>
                    {p.startTime}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Class & Section */}
            <Text style={[styles.label, { marginTop: 14 }]}>Class / Section *</Text>
            <View style={styles.chipRow}>
              {departmentClasses.map((cls) => (
                <TouchableOpacity
                  key={cls}
                  style={[styles.chip, className === cls && styles.chipActive]}
                  onPress={() => setClassName(cls)}
                >
                  <Text style={[styles.chipText, className === cls && styles.chipTextActive]}>
                    {cls}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Subject Code & Name */}
            <View style={styles.row}>
              <View style={{ width: 120 }}>
                <Text style={styles.label}>Subject Code *</Text>
                <TextInput
                  style={styles.input}
                  value={subjectCode}
                  onChangeText={setSubjectCode}
                  placeholder="e.g. CS8492"
                  autoCapitalize="characters"
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Subject Title *</Text>
                <TextInput
                  style={styles.input}
                  value={subjectName}
                  onChangeText={setSubjectName}
                  placeholder="e.g. Database Management Systems"
                />
              </View>
            </View>

            {/* Faculty Name & Room */}
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Assigned Faculty *</Text>
                <TextInput
                  style={styles.input}
                  value={facultyName}
                  onChangeText={setFacultyName}
                  placeholder="e.g. Prof. S. Arun Kumar"
                />
              </View>

              <View style={{ width: 130 }}>
                <Text style={styles.label}>Classroom / Lab *</Text>
                <TextInput
                  style={styles.input}
                  value={room}
                  onChangeText={setRoom}
                  placeholder="e.g. Hall 301 / Lab 1"
                />
              </View>
            </View>

            {/* Lab or Lecture Toggle */}
            <TouchableOpacity
              style={styles.labToggleRow}
              onPress={() => setIsLab(!isLab)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isLab ? 'checkbox' : 'square-outline'}
                size={22}
                color={isLab ? Colors.primary : Colors.textMuted}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.labToggleTitle}>Practical Laboratory Session</Text>
                <Text style={styles.labToggleDesc}>
                  Marks this period as a hands-on lab requiring computer center or specialized equipment.
                </Text>
              </View>
            </TouchableOpacity>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={saving}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleConfirmSave}
              disabled={saving}
            >
              <Ionicons name="checkmark-circle" size={18} color={Colors.textInverse} style={{ marginRight: 6 }} />
              <Text style={styles.saveBtnText}>
                {saving ? 'Saving...' : isEditing ? 'Update Slot' : 'Add to Timetable'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    width: '100%',
    maxWidth: 580,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  formScroll: {
    flex: 1,
  },
  formContent: {
    padding: 20,
    paddingBottom: 24,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  chipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  periodChip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
  },
  periodChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  periodChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  periodChipTextActive: {
    color: Colors.primaryDark,
  },
  periodChipTime: {
    fontSize: 9,
    color: Colors.textMuted,
    marginTop: 1,
  },
  periodChipTimeActive: {
    color: Colors.primaryDark,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: Colors.text,
    backgroundColor: Colors.surfaceSubtle,
  },
  labToggleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 18,
    padding: 12,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  labToggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  labToggleDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
  },
});
