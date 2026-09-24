import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Student, AttendanceStatus } from '../../types/attendance';

interface RollCallSheetProps {
  students: Student[];
  className: string;
  onFinish: (statuses: Record<string, AttendanceStatus>, remarks: Record<string, string>) => void;
  onClose: () => void;
}

export const RollCallSheet: React.FC<RollCallSheetProps> = ({
  students,
  className,
  onFinish,
  onClose,
}) => {
  // Default all students to Present
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>(() => {
    const initial: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      initial[s.id] = 'P';
    });
    return initial;
  });
  const [searchQuery, setSearchQuery] = useState('');

  const presentCount = useMemo(
    () => Object.values(statuses).filter((s) => s === 'P').length,
    [statuses]
  );
  const absentCount = useMemo(
    () => Object.values(statuses).filter((s) => s === 'A').length,
    [statuses]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => s.fullName.toLowerCase().includes(q));
  }, [students, searchQuery]);

  const toggle = (studentId: string, status: AttendanceStatus) => {
    setStatuses((prev) => ({ ...prev, [studentId]: status }));
  };

  const markAll = (status: AttendanceStatus) => {
    const next: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      next[s.id] = status;
    });
    setStatuses(next);
  };

  const handleSubmit = () => {
    Alert.alert(
      'Confirm Attendance',
      `${presentCount} Present  •  ${absentCount} Absent\n\nSubmit attendance for ${className}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Submit', style: 'default', onPress: () => onFinish(statuses, {}) },
      ]
    );
  };

  const renderItem = ({ item }: { item: Student }) => {
    const isPresent = statuses[item.id] === 'P';
    const isAbsent = statuses[item.id] === 'A';

    return (
      <View style={[styles.row, isAbsent && styles.rowAbsent]}>
        {/* Only Student Name */}
        <Text style={styles.studentName} numberOfLines={1}>
          {item.fullName}
        </Text>

        {/* Radio-style Present & Absent Buttons */}
        <View style={styles.radioGroup}>
          <TouchableOpacity
            style={[
              styles.radioOption,
              styles.presentOption,
              isPresent && styles.presentOptionActive,
            ]}
            onPress={() => toggle(item.id, 'P')}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isPresent ? 'radio-button-on' : 'radio-button-off'}
              size={18}
              color={isPresent ? Colors.presentDark : Colors.textMuted}
            />
            <Text
              style={[
                styles.radioText,
                isPresent ? styles.presentTextActive : styles.radioTextInactive,
              ]}
            >
              Present
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.radioOption,
              styles.absentOption,
              isAbsent && styles.absentOptionActive,
            ]}
            onPress={() => toggle(item.id, 'A')}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isAbsent ? 'radio-button-on' : 'radio-button-off'}
              size={18}
              color={isAbsent ? Colors.absentDark : Colors.textMuted}
            />
            <Text
              style={[
                styles.radioText,
                isAbsent ? styles.absentTextActive : styles.radioTextInactive,
              ]}
            >
              Absent
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* ── Header ────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={20} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {className}
          </Text>
          <Text style={styles.headerSub}>{students.length} students</Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      {/* ── Summary & Quick Actions ───────────────────────── */}
      <View style={styles.tallyBar}>
        <View style={styles.tallyItem}>
          <View style={[styles.tallyDot, { backgroundColor: Colors.present }]} />
          <Text style={styles.tallyLabel}>Present</Text>
          <Text style={[styles.tallyCount, { color: Colors.presentDark }]}>{presentCount}</Text>
        </View>
        <View style={styles.tallyDivider} />
        <View style={styles.tallyItem}>
          <View style={[styles.tallyDot, { backgroundColor: Colors.absent }]} />
          <Text style={styles.tallyLabel}>Absent</Text>
          <Text style={[styles.tallyCount, { color: Colors.absentDark }]}>{absentCount}</Text>
        </View>
        <View style={styles.tallyDivider} />
        <View style={styles.tallyItem}>
          <View style={[styles.tallyDot, { backgroundColor: Colors.primaryLight }]} />
          <Text style={styles.tallyLabel}>Total</Text>
          <Text style={[styles.tallyCount, { color: Colors.primary }]}>{students.length}</Text>
        </View>
      </View>

      {/* ── Quick Batch Actions ───────────────────────────── */}
      <View style={styles.batchBar}>
        <TouchableOpacity
          style={[styles.batchBtn, styles.batchPresentBtn]}
          onPress={() => markAll('P')}
          activeOpacity={0.7}
        >
          <Ionicons name="checkmark-circle-outline" size={14} color={Colors.presentDark} />
          <Text style={styles.batchPresentText}>Mark All Present</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.batchBtn, styles.batchAbsentBtn]}
          onPress={() => markAll('A')}
          activeOpacity={0.7}
        >
          <Ionicons name="close-circle-outline" size={14} color={Colors.absentDark} />
          <Text style={styles.batchAbsentText}>Mark All Absent</Text>
        </TouchableOpacity>
      </View>

      {/* ── Search Bar ────────────────────────────────────── */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search student by name…"
          placeholderTextColor={Colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* ── Column Headers ────────────────────────────────── */}
      <View style={styles.columnHeader}>
        <Text style={styles.colLabel}>Student Name</Text>
        <Text style={styles.colLabel}>Attendance</Text>
      </View>

      {/* ── Students List ─────────────────────────────────── */}
      <FlatList
        data={filteredStudents}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No students match your search</Text>
          </View>
        }
      />

      {/* ── Bottom Submit Footer ──────────────────────────── */}
      <View style={styles.footer}>
        <View style={styles.footerSummary}>
          <Text style={styles.footerPresent}>{presentCount} Present</Text>
          <Text style={styles.footerAbsent}>{absentCount} Absent</Text>
        </View>
        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSubmit}
          activeOpacity={0.85}
        >
          <Ionicons name="checkmark-done" size={18} color={Colors.surface} />
          <Text style={styles.submitBtnText}>Submit Attendance</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  headerSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },

  /* Tally Bar */
  tallyBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tallyItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tallyDot: { width: 8, height: 8, borderRadius: 4 },
  tallyLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  tallyCount: { fontSize: 16, fontWeight: '800' },
  tallyDivider: { width: 1, backgroundColor: Colors.border, marginVertical: 4 },

  /* Batch Actions */
  batchBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  batchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  batchPresentBtn: {
    borderColor: Colors.presentBorder,
    backgroundColor: Colors.presentSoft,
  },
  batchPresentText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.presentDark,
  },
  batchAbsentBtn: {
    borderColor: Colors.absentBorder,
    backgroundColor: Colors.absentSoft,
  },
  batchAbsentText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.absentDark,
  },

  /* Search */
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    padding: 0,
  },

  /* Column Headers */
  columnHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  colLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  /* List */
  list: { flex: 1 },
  listContent: { paddingBottom: 8 },
  separator: {
    height: 1,
    backgroundColor: Colors.border,
  },

  /* Student Row */
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  rowAbsent: {
    backgroundColor: '#FFF8F8',
  },
  studentName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    marginRight: 12,
  },

  /* Radio Group */
  radioGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
    gap: 5,
  },
  radioText: {
    fontSize: 13,
    fontWeight: '700',
  },
  radioTextInactive: {
    color: Colors.textMuted,
  },

  /* Present Radio */
  presentOption: {
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  presentOptionActive: {
    borderColor: Colors.present,
    backgroundColor: Colors.presentSoft,
  },
  presentTextActive: {
    color: Colors.presentDark,
  },

  /* Absent Radio */
  absentOption: {
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  absentOptionActive: {
    borderColor: Colors.absent,
    backgroundColor: Colors.absentSoft,
  },
  absentTextActive: {
    color: Colors.absentDark,
  },

  /* Empty state */
  emptyState: {
    alignItems: 'center',
    paddingTop: 48,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    fontWeight: '600',
  },

  /* Footer */
  footer: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  footerSummary: { flex: 1 },
  footerPresent: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.presentDark,
  },
  footerAbsent: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.absentDark,
    marginTop: 1,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.surface,
  },
});
