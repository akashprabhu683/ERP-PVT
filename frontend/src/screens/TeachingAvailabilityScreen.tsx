import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { mockTeachingService } from '../services/mock/mockTeachingService';
import { PeriodId, TeachingAssignment, AvailabilityType } from '../types/attendance';
import { COLLEGE_PERIODS } from '../utils/periodSchedule';
import { Badge } from '../components/common/Badge';

interface TeachingAvailabilityScreenProps {
  onBack: () => void;
}

export const TeachingAvailabilityScreen: React.FC<TeachingAvailabilityScreenProps> = ({ onBack }) => {
  const { currentUser } = useAuth();
  const staffId = currentUser?.staffId || 'FAC001';

  const [availabilityType, setAvailabilityType] = useState<AvailabilityType>('AVAILABLE');
  const [selectedPeriods, setSelectedPeriods] = useState<PeriodId[]>([]);
  const [assignments, setAssignments] = useState<TeachingAssignment[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const TEACHING_PERIODS = COLLEGE_PERIODS.filter((p) => p.type === 'PERIOD');

  useEffect(() => {
    loadData();
  }, [staffId]);

  const loadData = async () => {
    const [avail, asgs] = await Promise.all([
      mockTeachingService.getAvailability(staffId),
      mockTeachingService.getAssignmentsForFaculty(staffId),
    ]);

    setAvailabilityType(avail.type);
    setSelectedPeriods(avail.unavailablePeriods);
    setAssignments(asgs);
  };

  const togglePeriod = (periodId: PeriodId) => {
    setSelectedPeriods((prev) =>
      prev.includes(periodId) ? prev.filter((p) => p !== periodId) : [...prev, periodId]
    );
  };

  // Determine affected assignments based on selection
  const affectedAssignments = assignments.filter((a) => {
    if (availabilityType === 'FULL_DAY_UNAVAILABLE') return true;
    if (availabilityType === 'PERIODS_UNAVAILABLE') {
      return selectedPeriods.includes(a.periodId);
    }
    return false;
  });

  const handleConfirmSave = () => {
    if (availabilityType === 'PERIODS_UNAVAILABLE' && selectedPeriods.length === 0) {
      Alert.alert('Selection Required', 'Please select at least one period you are unavailable for, or choose "Available".');
      return;
    }

    const summaryMessage =
      availabilityType === 'AVAILABLE'
        ? 'You are marked Available for all scheduled teaching slots today.'
        : availabilityType === 'FULL_DAY_UNAVAILABLE'
        ? `You are marking yourself Unavailable for the Entire Day.\n\n${affectedAssignments.length} teaching classes will be flagged for HOD substitute relief.`
        : `You are marking yourself Unavailable for ${selectedPeriods.length} period(s): ${selectedPeriods.join(', ')}.\n\n${affectedAssignments.length} affected class(es) will require substitute coverage.`;

    Alert.alert(
      'Confirm Availability Declaration',
      summaryMessage,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm & Notify HOD',
          style: availabilityType === 'AVAILABLE' ? 'default' : 'destructive',
          onPress: async () => {
            setIsSaving(true);
            try {
              await mockTeachingService.setAvailability(
                staffId,
                availabilityType,
                selectedPeriods,
                'Faculty teaching availability declaration'
              );
              Alert.alert(
                'Status Updated',
                'Your teaching availability has been logged. The department HOD has been notified.',
                [{ text: 'OK', onPress: onBack }]
              );
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Failed to update availability');
            } finally {
              setIsSaving(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={20} color={Colors.primary} />
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Teaching Availability</Text>
        <Text style={styles.subtitle}>
          Declare duty readiness or leave for today's college schedule. HOD will be notified for substitute arrangements.
        </Text>
      </View>

      {/* Mode Selector */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Today's Status</Text>

        <TouchableOpacity
          style={[styles.modeCard, availabilityType === 'AVAILABLE' && styles.modeCardActive]}
          onPress={() => setAvailabilityType('AVAILABLE')}
          activeOpacity={0.8}
        >
          <View style={[styles.radioCircle, availabilityType === 'AVAILABLE' && styles.radioActive]}>
            {availabilityType === 'AVAILABLE' && <View style={styles.radioDot} />}
          </View>
          <View style={styles.modeInfo}>
            <View style={styles.modeTitleRow}>
              <Text style={styles.modeTitle}>Available for Teaching</Text>
              <Badge label="REGULAR DUTY" variant="success" size="sm" />
            </View>
            <Text style={styles.modeDesc}>Ready to conduct all assigned classroom roll calls today.</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeCard, availabilityType === 'PERIODS_UNAVAILABLE' && styles.modeCardActiveAmber]}
          onPress={() => setAvailabilityType('PERIODS_UNAVAILABLE')}
          activeOpacity={0.8}
        >
          <View style={[styles.radioCircle, availabilityType === 'PERIODS_UNAVAILABLE' && styles.radioActiveAmber]}>
            {availabilityType === 'PERIODS_UNAVAILABLE' && <View style={[styles.radioDot, { backgroundColor: Colors.pending }]} />}
          </View>
          <View style={styles.modeInfo}>
            <View style={styles.modeTitleRow}>
              <Text style={styles.modeTitle}>Unavailable for Selected Periods</Text>
              <Badge label="PARTIAL LEAVE" variant="warning" size="sm" />
            </View>
            <Text style={styles.modeDesc}>Excused for specific hours (meetings, exam duty, or partial leave).</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeCard, availabilityType === 'FULL_DAY_UNAVAILABLE' && styles.modeCardActiveRed]}
          onPress={() => setAvailabilityType('FULL_DAY_UNAVAILABLE')}
          activeOpacity={0.8}
        >
          <View style={[styles.radioCircle, availabilityType === 'FULL_DAY_UNAVAILABLE' && styles.radioActiveRed]}>
            {availabilityType === 'FULL_DAY_UNAVAILABLE' && <View style={[styles.radioDot, { backgroundColor: Colors.absent }]} />}
          </View>
          <View style={styles.modeInfo}>
            <View style={styles.modeTitleRow}>
              <Text style={styles.modeTitle}>Unavailable for Entire Day</Text>
              <Badge label="FULL DAY LEAVE" variant="danger" size="sm" />
            </View>
            <Text style={styles.modeDesc}>Medical, casual, or on-duty college leave for all 8 periods.</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Period Selection (Visible only when 'PERIODS_UNAVAILABLE' is chosen) */}
      {availabilityType === 'PERIODS_UNAVAILABLE' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Unavailable Period(s)</Text>
          <Text style={styles.sectionSubtitle}>
            Tap periods during which you cannot conduct class:
          </Text>

          <View style={styles.periodsGrid}>
            {TEACHING_PERIODS.map((period) => {
              const isChecked = selectedPeriods.includes(period.id as PeriodId);
              const asg = assignments.find((a) => a.periodId === period.id);

              return (
                <TouchableOpacity
                  key={period.id}
                  style={[styles.periodCheckboxCard, isChecked && styles.periodCheckboxCardChecked]}
                  onPress={() => togglePeriod(period.id as PeriodId)}
                  activeOpacity={0.7}
                >
                  <View style={styles.checkboxRow}>
                    <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                      {isChecked && <Ionicons name="checkmark" size={14} color={Colors.surface} />}
                    </View>
                    <Text style={[styles.periodLabel, isChecked && styles.periodLabelChecked]}>
                      {period.label}
                    </Text>
                  </View>
                  <Text style={styles.periodTime}>{period.startTime} - {period.endTime}</Text>

                  {asg ? (
                    <View style={styles.asgTag}>
                      <Text style={styles.asgTagText} numberOfLines={1}>
                        📖 {asg.className} • {asg.subjectCode}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.freePeriodText}>Free Period</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Impact Assessment Card */}
      {availabilityType !== 'AVAILABLE' && (
        <View style={styles.impactCard}>
          <View style={styles.impactHeader}>
            <Ionicons name="alert-circle" size={20} color={Colors.pending} />
            <Text style={styles.impactTitle}>Department Coverage Impact</Text>
          </View>
          <Text style={styles.impactSubtitle}>
            {affectedAssignments.length === 0
              ? 'None of your teaching sessions fall within the selected unavailable period(s).'
              : `${affectedAssignments.length} teaching session(s) will be affected and require HOD substitution coverage:`}
          </Text>

          {affectedAssignments.map((a) => (
            <View key={a.id} style={styles.affectedRow}>
              <View style={styles.affectedPeriodBadge}>
                <Text style={styles.affectedPeriodText}>{a.periodId}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.affectedClass}>{a.className} • {a.subjectName}</Text>
                <Text style={styles.affectedDept}>{a.teachingDepartmentName} • {a.room}</Text>
              </View>
              <Badge label="NEEDS RELIEF" variant="warning" size="sm" />
            </View>
          ))}
        </View>
      )}

      {/* Bottom Save Action */}
      <View style={styles.saveBox}>
        <TouchableOpacity
          style={[styles.saveBtn, isSaving && { opacity: 0.6 }]}
          onPress={handleConfirmSave}
          disabled={isSaving}
          activeOpacity={0.8}
        >
          <Ionicons name="checkmark-done" size={20} color={Colors.textInverse} style={{ marginRight: 8 }} />
          <Text style={styles.saveBtnText}>
            {isSaving ? 'Updating...' : 'Save Availability & Notify Department'}
          </Text>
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
  content: {
    padding: 16,
    paddingBottom: 48,
    maxWidth: 800,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    marginBottom: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
    marginLeft: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginTop: 4,
  },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    marginTop: 10,
    gap: 12,
  },
  modeCardActive: {
    borderColor: Colors.present,
    backgroundColor: Colors.presentSoft,
  },
  modeCardActiveAmber: {
    borderColor: Colors.pending,
    backgroundColor: Colors.pendingSoft,
  },
  modeCardActiveRed: {
    borderColor: Colors.absent,
    backgroundColor: Colors.absentSoft,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: Colors.presentDark,
  },
  radioActiveAmber: {
    borderColor: Colors.pending,
  },
  radioActiveRed: {
    borderColor: Colors.absentDark,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.presentDark,
  },
  modeInfo: {
    flex: 1,
  },
  modeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  modeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  modeDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  periodsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  periodCheckboxCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  periodCheckboxCardChecked: {
    borderColor: Colors.pending,
    backgroundColor: Colors.pendingSoft,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: Colors.borderDark,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    borderColor: Colors.pending,
    backgroundColor: Colors.pending,
  },
  periodLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  periodLabelChecked: {
    color: Colors.pending,
  },
  periodTime: {
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: 6,
  },
  asgTag: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  asgTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
  },
  freePeriodText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  impactCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.pendingBorder,
    padding: 16,
    marginBottom: 16,
  },
  impactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  impactTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#92400E',
  },
  impactSubtitle: {
    fontSize: 12,
    color: '#92400E',
    marginBottom: 10,
    lineHeight: 16,
  },
  affectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: 10,
    borderRadius: 10,
    marginBottom: 6,
    gap: 10,
  },
  affectedPeriodBadge: {
    backgroundColor: Colors.pendingSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.pendingBorder,
  },
  affectedPeriodText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.pending,
  },
  affectedClass: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  affectedDept: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  saveBox: {
    marginTop: 8,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textInverse,
  },
});
