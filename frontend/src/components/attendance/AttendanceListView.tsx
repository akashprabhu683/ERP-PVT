import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors } from '../../theme/colors';
import { Student, AttendanceStatus } from '../../types/attendance';

interface AttendanceListViewProps {
  sectionTitle: string;
  students: Student[];
  onClose: () => void;
  onSubmit: (
    statuses: Record<string, AttendanceStatus>,
    remarks: Record<string, string>
  ) => Promise<void>;
}

const COMMON_REMARKS = ['Fever / Sick', 'On Duty (OD)', 'Late Arrival', 'Informed Leave', 'Unexcused'];

export const AttendanceListView: React.FC<AttendanceListViewProps> = ({
  sectionTitle,
  students,
  onClose,
  onSubmit,
}) => {
  // Default all students to Present ('P')
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>(() => {
    const init: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      init[s.id] = 'P';
    });
    return init;
  });

  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [activeRemarkStudentId, setActiveRemarkStudentId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Present / Absent tallies
  const presentCount = useMemo(() => {
    return Object.values(statuses).filter((s) => s === 'P').length;
  }, [statuses]);

  const absentCount = useMemo(() => {
    return Object.values(statuses).filter((s) => s === 'A').length;
  }, [statuses]);

  // Filtered by search query (Reg No or Name)
  const filteredStudents = useMemo(() => {
    if (!search.trim()) return students;
    const q = search.toLowerCase().trim();
    return students.filter(
      (s) => s.regNo.toLowerCase().includes(q) || s.fullName.toLowerCase().includes(q)
    );
  }, [students, search]);

  const handleToggle = (studentId: string, newStatus: AttendanceStatus) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStatuses((prev) => ({
      ...prev,
      [studentId]: newStatus,
    }));

    // If marked absent, open remarks tray for this student
    if (newStatus === 'A') {
      setActiveRemarkStudentId(studentId);
    } else if (activeRemarkStudentId === studentId) {
      setActiveRemarkStudentId(null);
    }
  };

  const handleMarkAllPresent = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const updated: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      updated[s.id] = 'P';
    });
    setStatuses(updated);
    setActiveRemarkStudentId(null);
  };

  const handleSelectRemark = (studentId: string, remark: string) => {
    Haptics.selectionAsync();
    setRemarks((prev) => ({
      ...prev,
      [studentId]: prev[studentId] === remark ? '' : remark,
    }));
  };

  const handleConfirmSubmit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'Submit Attendance?',
      `Are you sure you want to finalize roll call for:\n${sectionTitle}\n\n• Present: ${presentCount}\n• Absent: ${absentCount}\n• Total: ${students.length}`,
      [
        { text: 'Review List', style: 'cancel' },
        {
          text: 'Confirm & Submit',
          style: 'default',
          onPress: async () => {
            try {
              setSubmitting(true);
              await onSubmit(statuses, remarks);
            } finally {
              setSubmitting(false);
            }
          },
        },
      ]
    );
  };

  const renderStudentItem = ({ item, index }: { item: Student; index: number }) => {
    const status = statuses[item.id] || 'P';
    const isAbsent = status === 'A';
    const isRemarkOpen = activeRemarkStudentId === item.id;
    const currentRemark = remarks[item.id] || '';

    // Extract last 3 digits as quick roll number
    const rollNo = item.regNo.slice(-3);

    return (
      <View style={[styles.studentCard, isAbsent && styles.studentCardAbsent]}>
        <View style={styles.cardMainRow}>
          {/* Avatar / Index */}
          <View style={styles.avatarContainer}>
            <View style={[styles.avatarFallback, isAbsent && styles.avatarFallbackAbsent]}>
              <Text style={styles.fallbackText}>{(item.fullName || 'S').trim().charAt(0).toUpperCase()}</Text>
            </View>
            <View style={[styles.rollBadge, isAbsent && styles.rollBadgeAbsent]}>
              <Text style={[styles.rollBadgeText, isAbsent && styles.rollBadgeTextAbsent]}>
                #{rollNo}
              </Text>
            </View>
          </View>

          {/* Student Details */}
          <View style={styles.infoCol}>
            <Text style={[styles.studentName, isAbsent && styles.studentNameAbsent]} numberOfLines={1}>
              {item.fullName}
            </Text>
            <Text style={styles.regNoText}>{item.regNo}</Text>

            {isAbsent && currentRemark ? (
              <View style={styles.remarkBadge}>
                <Ionicons name="chatbubble-ellipses-outline" size={11} color={Colors.absentDark} />
                <Text style={styles.remarkBadgeText} numberOfLines={1}>
                  {currentRemark}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Present / Absent Segmented Toggle */}
          <View style={styles.toggleGroup}>
            <TouchableOpacity
              style={[styles.toggleBtn, !isAbsent && styles.toggleBtnPresentActive]}
              activeOpacity={0.7}
              onPress={() => handleToggle(item.id, 'P')}
            >
              <Text style={[styles.toggleBtnText, !isAbsent && styles.toggleTextPresentActive]}>
                P
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toggleBtn, isAbsent && styles.toggleBtnAbsentActive]}
              activeOpacity={0.7}
              onPress={() => handleToggle(item.id, 'A')}
            >
              <Text style={[styles.toggleBtnText, isAbsent && styles.toggleTextAbsentActive]}>
                A
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Expandable Absent Remarks Selector */}
        {isAbsent && (
          <View style={styles.remarksTray}>
            <Text style={styles.remarksLabel}>Remark for absentee:</Text>
            <View style={styles.chipsRow}>
              {COMMON_REMARKS.map((rem) => {
                const isSelected = currentRemark === rem;
                return (
                  <TouchableOpacity
                    key={rem}
                    style={[styles.chip, isSelected && styles.chipSelected]}
                    onPress={() => handleSelectRemark(item.id, rem)}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                      {rem}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top Header Bar */}
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={onClose} style={styles.backBtn}>
          <Ionicons name="close" size={24} color={Colors.text} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {sectionTitle}
          </Text>
          <Text style={styles.headerSubtitle}>
            {students.length} Students Enrolled
          </Text>
        </View>

        <TouchableOpacity onPress={handleMarkAllPresent} style={styles.allPresentBtn}>
          <Ionicons name="checkmark-done" size={16} color={Colors.presentDark} />
          <Text style={styles.allPresentText}>All P</Text>
        </TouchableOpacity>
      </View>

      {/* Live Tally Bar */}
      <View style={styles.tallyBar}>
        <View style={styles.tallyItem}>
          <View style={[styles.tallyDot, { backgroundColor: Colors.present }]} />
          <Text style={styles.tallyLabel}>Present:</Text>
          <Text style={styles.tallyValuePresent}>{presentCount}</Text>
        </View>

        <View style={styles.tallyDivider} />

        <View style={styles.tallyItem}>
          <View style={[styles.tallyDot, { backgroundColor: Colors.absent }]} />
          <Text style={styles.tallyLabel}>Absent:</Text>
          <Text style={styles.tallyValueAbsent}>{absentCount}</Text>
        </View>

        <View style={styles.tallyDivider} />

        <View style={styles.tallyItem}>
          <Ionicons name="pie-chart-outline" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
          <Text style={styles.tallyPercentage}>
            {Math.round((presentCount / (students.length || 1)) * 100)}%
          </Text>
        </View>
      </View>

      {/* Search Input Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color={Colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search Reg No (e.g. 010) or Name..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Students List */}
      <FlatList
        data={filteredStudents}
        keyExtractor={(item) => item.id}
        renderItem={renderStudentItem}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24 }}>
            <Ionicons name="document-text-outline" size={48} color={Colors.textMuted} style={{ marginBottom: 12 }} />
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text, textAlign: 'center', marginBottom: 6 }}>
              No Students in this Class
            </Text>
            <Text style={{ fontSize: 13, color: Colors.textMuted, textAlign: 'center', lineHeight: 18 }}>
              No students were found for this section in the linked Google Sheet. Only students registered in the sheet are shown.
            </Text>
          </View>
        }
        ListFooterComponent={
          <View style={styles.listFooter}>
            <View style={styles.footerSummaryCard}>
              <Text style={styles.footerSummaryTitle}>Attendance Summary</Text>
              <Text style={styles.footerSummarySub}>
                Ready to submit roll call for {sectionTitle}
              </Text>
              <View style={styles.footerStatsRow}>
                <View style={styles.footerStatBox}>
                  <Text style={styles.footerStatValue}>{students.length}</Text>
                  <Text style={styles.footerStatLabel}>Total</Text>
                </View>
                <View style={[styles.footerStatBox, { backgroundColor: Colors.presentSoft }]}>
                  <Text style={[styles.footerStatValue, { color: Colors.presentDark }]}>
                    {presentCount}
                  </Text>
                  <Text style={[styles.footerStatLabel, { color: Colors.presentDark }]}>
                    Present
                  </Text>
                </View>
                <View style={[styles.footerStatBox, { backgroundColor: Colors.absentSoft }]}>
                  <Text style={[styles.footerStatValue, { color: Colors.absentDark }]}>
                    {absentCount}
                  </Text>
                  <Text style={[styles.footerStatLabel, { color: Colors.absentDark }]}>
                    Absent
                  </Text>
                </View>
              </View>

              {/* End of list Submit Button */}
              <TouchableOpacity
                style={[styles.submitBtnLarge, submitting && styles.submitBtnDisabled]}
                onPress={handleConfirmSubmit}
                disabled={submitting}
                activeOpacity={0.85}
              >
                <Ionicons name="checkmark-circle" size={20} color={Colors.textInverse} style={{ marginRight: 8 }} />
                <Text style={styles.submitBtnLargeText}>
                  {submitting ? 'Submitting Roll Call...' : 'Submit Attendance'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        }
      />

      {/* Sticky Bottom Bar for Instant Submit from Anywhere */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomBarSummary}>
          <Text style={styles.bottomBarText}>
            <Text style={{ fontWeight: '800', color: Colors.presentDark }}>{presentCount} Present</Text> •{' '}
            <Text style={{ fontWeight: '800', color: Colors.absentDark }}>{absentCount} Absent</Text>
          </Text>
          <Text style={styles.bottomBarSub}>Tap to finalize</Text>
        </View>

        <TouchableOpacity
          style={[styles.bottomSubmitBtn, submitting && styles.submitBtnDisabled]}
          onPress={handleConfirmSubmit}
          disabled={submitting}
          activeOpacity={0.85}
        >
          <Text style={styles.bottomSubmitBtnText}>
            {submitting ? 'Saving...' : 'Submit'}
          </Text>
          <Ionicons name="arrow-forward" size={16} color={Colors.textInverse} style={{ marginLeft: 6 }} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    padding: 6,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  allPresentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.presentSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  allPresentText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.presentDark,
  },
  tallyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.surface,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tallyItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tallyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  tallyLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginRight: 4,
  },
  tallyValuePresent: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.presentDark,
  },
  tallyValueAbsent: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.absentDark,
  },
  tallyPercentage: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primary,
  },
  tallyDivider: {
    width: 1,
    height: 16,
    backgroundColor: Colors.border,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    paddingVertical: 2,
  },
  listContent: {
    padding: 16,
    paddingBottom: 110,
  },
  studentCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  studentCardAbsent: {
    borderColor: Colors.absentBorder,
    backgroundColor: Colors.absentSoft,
  },
  cardMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceSubtle,
  },
  avatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarFallbackAbsent: {
    backgroundColor: '#FEE2E2',
  },
  fallbackText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  rollBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: Colors.primary,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  rollBadgeAbsent: {
    backgroundColor: Colors.absentDark,
  },
  rollBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  rollBadgeTextAbsent: {
    color: Colors.textInverse,
  },
  infoCol: {
    flex: 1,
    marginRight: 10,
  },
  studentName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.2,
  },
  studentNameAbsent: {
    color: Colors.absentDark,
  },
  regNoText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '600',
  },
  remarkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  remarkBadgeText: {
    fontSize: 11,
    color: Colors.absentDark,
    fontStyle: 'italic',
  },
  toggleGroup: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toggleBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleBtnPresentActive: {
    backgroundColor: Colors.present,
    shadowColor: Colors.presentDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  toggleBtnAbsentActive: {
    backgroundColor: Colors.absent,
    shadowColor: Colors.absentDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  toggleBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  toggleTextPresentActive: {
    color: Colors.textInverse,
  },
  toggleTextAbsentActive: {
    color: Colors.textInverse,
  },
  remarksTray: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.absentBorder,
  },
  remarksLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.absentDark,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
  },
  chipSelected: {
    backgroundColor: Colors.absentDark,
    borderColor: Colors.absentDark,
  },
  chipText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  listFooter: {
    marginTop: 16,
  },
  footerSummaryCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  footerSummaryTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  footerSummarySub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  footerStatsRow: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 18,
    width: '100%',
  },
  footerStatBox: {
    flex: 1,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  footerStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  footerStatLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  submitBtnLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    width: '100%',
    paddingVertical: 15,
    borderRadius: 14,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnLargeText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
  },
  bottomBarSummary: {
    flex: 1,
  },
  bottomBarText: {
    fontSize: 14,
  },
  bottomBarSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  bottomSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  bottomSubmitBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textInverse,
  },
});
