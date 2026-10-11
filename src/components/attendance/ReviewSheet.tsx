import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Student, AttendanceStatus } from '../../types/attendance';

interface ReviewSheetProps {
  students: Student[];
  studentStatuses: Record<string, AttendanceStatus>;
  studentRemarks: Record<string, string>;
  onToggleStatus: (studentId: string) => void;
  onUpdateRemark: (studentId: string, remark: string) => void;
  onBackToDeck: () => void;
  onSubmit: () => Promise<void>;
  className: string;
}

export const ReviewSheet: React.FC<ReviewSheetProps> = ({
  students,
  studentStatuses,
  studentRemarks,
  onToggleStatus,
  onUpdateRemark,
  onBackToDeck,
  onSubmit,
  className,
}) => {
  const [submitting, setSubmitting] = useState(false);

  const total = students.length;
  const presentStudents = students.filter((s) => studentStatuses[s.id] === 'P');
  const absentStudents = students.filter((s) => studentStatuses[s.id] === 'A');

  const presentCount = presentStudents.length;
  const absentCount = absentStudents.length;
  const presentPercentage = Math.round((presentCount / (total || 1)) * 100);

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      await onSubmit();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Summary Banner */}
      <View style={styles.summaryCard}>
        <View style={styles.classRow}>
          <Text style={styles.classTitle}>Review: {className}</Text>
          <TouchableOpacity onPress={onBackToDeck} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={16} color={Colors.primary} />
            <Text style={styles.backBtnText}>Edit Deck</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricVal}>{total}</Text>
            <Text style={styles.metricLabel}>Total</Text>
          </View>
          <View style={[styles.metricBox, styles.metricBoxPresent]}>
            <Text style={[styles.metricVal, { color: Colors.presentDark }]}>{presentCount}</Text>
            <Text style={styles.metricLabel}>Present</Text>
          </View>
          <View style={[styles.metricBox, styles.metricBoxAbsent]}>
            <Text style={[styles.metricVal, { color: Colors.absentDark }]}>{absentCount}</Text>
            <Text style={styles.metricLabel}>Absent</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={[styles.metricVal, { color: Colors.primary }]}>{presentPercentage}%</Text>
            <Text style={styles.metricLabel}>Rate</Text>
          </View>
        </View>
      </View>

      {/* Section Header */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <Ionicons name="alert-circle" size={18} color={Colors.absent} />
          <Text style={styles.sectionTitle}>Absent Students ({absentCount})</Text>
        </View>
        <Text style={styles.sectionSubtitle}>
          Tap 'Mark Present' to fix any accidental absent swipe
        </Text>
      </View>

      {/* Absentee List */}
      {absentStudents.length === 0 ? (
        <View style={styles.allPresentState}>
          <Ionicons name="checkmark-circle" size={56} color={Colors.present} />
          <Text style={styles.allPresentTitle}>100% Attendance!</Text>
          <Text style={styles.allPresentSubtitle}>All {total} students were marked present.</Text>
        </View>
      ) : (
        <FlatList
          data={absentStudents}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const remark = studentRemarks[item.id] || '';

            return (
              <View style={styles.absenteeCard}>
                <View style={styles.absenteeHeader}>
                  <View style={styles.avatarLetterBox}>
                    <Text style={styles.avatarLetterText}>
                      {(item.fullName || 'S').trim().charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.absenteeInfo}>
                    <Text style={styles.rollNo}>Reg No: {item.regNo}</Text>
                    <Text style={styles.name}>{item.fullName}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.flipBtn}
                    onPress={() => onToggleStatus(item.id)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="checkmark-circle" size={16} color={Colors.presentDark} />
                    <Text style={styles.flipBtnText}>Mark Present</Text>
                  </TouchableOpacity>
                </View>

                {/* Optional Remark Input */}
                <View style={styles.remarkBox}>
                  <Ionicons name="chatbox-ellipses-outline" size={14} color={Colors.textMuted} />
                  <TextInput
                    style={styles.remarkInput}
                    placeholder="Optional absent remark (e.g. Fever, Sports duty)..."
                    placeholderTextColor={Colors.textMuted}
                    value={remark}
                    onChangeText={(val) => onUpdateRemark(item.id, val)}
                  />
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Bottom Submit Action */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.85}
        >
          {submitting ? (
            <ActivityIndicator color={Colors.surface} />
          ) : (
            <>
              <Ionicons name="cloud-upload-outline" size={20} color={Colors.surface} style={{ marginRight: 8 }} />
              <Text style={styles.submitBtnText}>Confirm & Submit Attendance</Text>
            </>
          )}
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
  summaryCard: {
    backgroundColor: Colors.surface,
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  classRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  classTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: Colors.primarySoft,
    borderRadius: 8,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    marginLeft: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricBox: {
    flex: 1,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metricBoxPresent: {
    backgroundColor: Colors.presentSoft,
    borderColor: Colors.presentBorder,
  },
  metricBoxAbsent: {
    backgroundColor: Colors.absentSoft,
    borderColor: Colors.absentBorder,
  },
  metricVal: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  sectionHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  absenteeCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
  },
  absenteeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarLetterBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetterText: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.absentDark,
  },
  absenteeInfo: {
    flex: 1,
  },
  rollNo: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.absentDark,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 1,
  },
  flipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.presentSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
  },
  flipBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.presentDark,
    marginLeft: 4,
  },
  remarkBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 8,
    paddingHorizontal: 10,
    marginTop: 10,
    height: 36,
  },
  remarkInput: {
    flex: 1,
    fontSize: 12,
    color: Colors.text,
    marginLeft: 6,
  },
  allPresentState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  allPresentTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.presentDark,
    marginTop: 12,
  },
  allPresentSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.surface,
  },
});
