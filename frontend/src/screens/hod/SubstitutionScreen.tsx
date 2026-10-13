import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/shell/EmptyState';
import { SubstitutionItem } from '../../types/hod';
import { User } from '../../types/auth';
import { mockHODService } from '../../services/mock/mockHODService';

export const SubstitutionScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const departmentId = currentUser?.departmentId || 'dept-cse';
  const hodStaffId = currentUser?.staffId || 'HOD001';
  const hodName = currentUser?.fullName || 'Dr. K. Meenakshi';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [substitutions, setSubstitutions] = useState<SubstitutionItem[]>([]);
  const [eligibleFaculty, setEligibleFaculty] = useState<User[]>([]);

  // Assign Substitute Modal
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [selectedSubItem, setSelectedSubItem] = useState<SubstitutionItem | null>(null);
  const [selectedSubstituteId, setSelectedSubstituteId] = useState('');
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);
  const [actionInProgress, setActionInProgress] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [subs, faculty] = await Promise.all([
        mockHODService.getSubstitutions(departmentId),
        mockHODService.getEligibleFaculty(departmentId),
      ]);
      setSubstitutions(subs);
      setEligibleFaculty(faculty);
    } catch (e) {
      console.error('Failed to load substitution data', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [departmentId]);

  useEffect(() => {
    loadData();
    const unsub = mockHODService.subscribe(() => {
      loadData();
    });
    return unsub;
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const unassignedCount = substitutions.filter((s) => s.coverageStatus === 'UNASSIGNED').length;
  const coveredCount = substitutions.filter((s) => s.coverageStatus === 'ASSIGNED').length;

  // Open Assign Modal
  const openAssignModal = async (item: SubstitutionItem) => {
    setSelectedSubItem(item);
    setSelectedSubstituteId(item.substituteFacultyId || '');
    setConflictWarning(null);
    setAssignModalVisible(true);
  };

  // Check Conflict when selecting a faculty member in modal
  const handleSelectFaculty = async (faculty: User) => {
    if (!selectedSubItem) return;
    setSelectedSubstituteId(faculty.staffId);

    const check = await mockHODService.checkSubstitutionConflict(
      faculty.staffId,
      selectedSubItem.periodId,
      selectedSubItem.sessionDate
    );

    if (check.hasConflict) {
      setConflictWarning(check.reason || 'Faculty member has a schedule conflict.');
    } else {
      setConflictWarning(null);
    }
  };

  const handleConfirmAssignment = async () => {
    if (!selectedSubstituteId) {
      Alert.alert('Validation Error', 'Please select a faculty member to assign relief.');
      return;
    }
    if (!selectedSubItem) return;

    if (conflictWarning) {
      Alert.alert(
        'Schedule Conflict Detected',
        `${conflictWarning}\n\nDo you want to proceed with assigning relief anyway? This coverage issue will be noted in the audit history.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Proceed & Assign',
            style: 'destructive',
            onPress: async () => {
              executeAssignment();
            },
          },
        ]
      );
      return;
    }

    executeAssignment();
  };

  const executeAssignment = async () => {
    if (!selectedSubItem) return;

    try {
      setActionInProgress(true);
      await mockHODService.assignSubstitute(
        selectedSubItem.id,
        selectedSubstituteId,
        hodStaffId,
        hodName
      );
      setAssignModalVisible(false);
      Alert.alert(
        'Relief Assigned',
        `Relief faculty assigned. The session will now appear in the substitute's attendance view.`
      );
      loadData();
    } catch (err: any) {
      Alert.alert('Assignment Failed', err.message || 'Could not assign substitute.');
    } finally {
      setActionInProgress(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Faculty Substitution & Relief</Text>
        <Text style={styles.subtitle}>
          Manual assignment of temporary coverage for faculty leave & duty without altering permanent timetables
        </Text>

        {/* Coverage Status Bar */}
        <View style={styles.coverageSummaryBar}>
          <View style={styles.coverageChip}>
            <Text style={[styles.coverageChipVal, { color: unassignedCount > 0 ? Colors.absentDark : Colors.presentDark }]}>
              {unassignedCount}
            </Text>
            <Text style={styles.coverageChipLabel}>Uncovered Slots</Text>
          </View>
          <View style={styles.coverageDivider} />
          <View style={styles.coverageChip}>
            <Text style={[styles.coverageChipVal, { color: Colors.presentDark }]}>{coveredCount}</Text>
            <Text style={styles.coverageChipLabel}>Relief Assigned</Text>
          </View>
          <View style={styles.coverageDivider} />
          <View style={styles.coverageChip}>
            <Text style={[styles.coverageChipVal, { color: Colors.text }]}>{substitutions.length}</Text>
            <Text style={styles.coverageChipLabel}>Affected Slots Today</Text>
          </View>
        </View>
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Analyzing faculty leave & duty coverage...</Text>
        </View>
      ) : substitutions.length === 0 ? (
        <EmptyState
          icon="shield-checkmark-outline"
          iconColor={Colors.presentDark}
          title="100% Department Coverage"
          description="All department faculty members are on active duty today. There are no leave or duty absences requiring emergency substitution."
          badgeLabel="FULL ROSTER PRESENT"
        />
      ) : (
        <View style={styles.list}>
          {substitutions.map((item) => {
            const isUnassigned = item.coverageStatus === 'UNASSIGNED';

            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardClassName}>{item.className}</Text>
                    <Text style={styles.cardSubject}>{item.subjectName} ({item.subjectCode})</Text>
                  </View>
                  <Badge
                    label={isUnassigned ? 'OPEN RELIEF GAP' : 'SUBSTITUTE ASSIGNED'}
                    variant={isUnassigned ? 'error' : 'success'}
                    size="sm"
                  />
                </View>

                {/* Period & Room Meta */}
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>⏱ {item.periodId} ({item.timeSlot})</Text>
                  <Text style={styles.metaDivider}>•</Text>
                  <Text style={styles.metaText}>📍 {item.room}</Text>
                  <Text style={styles.metaDivider}>•</Text>
                  <Text style={styles.metaText}>📅 {item.sessionDate}</Text>
                </View>

                {/* Regular Faculty & Reason */}
                <View style={styles.regularFacultyBox}>
                  <Ionicons name="person-circle-outline" size={18} color={Colors.textMuted} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.regularLabel}>Regular Faculty On Leave / Duty:</Text>
                    <Text style={styles.regularName}>{item.regularFacultyName}</Text>
                    {item.notes && <Text style={styles.regularNotes}>{item.notes}</Text>}
                  </View>
                </View>

                {/* Assigned Substitute Info (if covered) */}
                {!isUnassigned && (
                  <View style={styles.substituteBox}>
                    <Ionicons name="swap-horizontal" size={18} color={Colors.purple} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.substituteLabel}>Assigned Relief Faculty:</Text>
                      <Text style={styles.substituteName}>{item.substituteFacultyName}</Text>
                      <Text style={styles.substituteMeta}>
                        Assigned by {item.assignedBy || 'HOD'} • Temporary coverage only
                      </Text>
                      {item.hasConflictWarning && (
                        <Text style={styles.conflictAlertText}>
                          ⚠️ Note: {item.conflictReason || 'Relief faculty has adjacent schedule commitments.'}
                        </Text>
                      )}
                    </View>
                  </View>
                )}

                {/* Action Row */}
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.assignBtn, isUnassigned ? styles.assignBtnFilled : styles.assignBtnOutline]}
                    onPress={() => openAssignModal(item)}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="person-add"
                      size={15}
                      color={isUnassigned ? Colors.textInverse : Colors.purple}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.assignBtnText, isUnassigned ? styles.assignBtnTextFilled : styles.assignBtnTextOutline]}>
                      {isUnassigned ? 'Choose Relief Substitute' : 'Reassign Relief'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MANUAL ASSIGN SUBSTITUTE MODAL WITH CONFLICT DETECTION */}
      {/* ------------------------------------------------------------- */}
      <Modal visible={assignModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Assign Relief Faculty</Text>
                <Text style={styles.modalSub}>
                  {selectedSubItem?.className} • {selectedSubItem?.periodId} ({selectedSubItem?.timeSlot})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setAssignModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalRuleNotice}>
              <Ionicons name="shield-outline" size={16} color={Colors.primaryDark} />
              <Text style={styles.modalRuleNoticeText}>
                HOD manually selects the substitute. The system verifies real-time period availability and alerts you of any conflicts.
              </Text>
            </View>

            {/* Conflict Warning Alert Box */}
            {conflictWarning && (
              <View style={styles.conflictWarningBox}>
                <Ionicons name="warning" size={18} color={Colors.absentDark} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.conflictWarningTitle}>Schedule Conflict Warning</Text>
                  <Text style={styles.conflictWarningText}>{conflictWarning}</Text>
                </View>
              </View>
            )}

            <Text style={styles.inputLabel}>Select Substitute Faculty Member</Text>
            <ScrollView style={{ maxHeight: 260, marginVertical: 6 }}>
              {eligibleFaculty
                .filter((f) => f.staffId !== selectedSubItem?.regularFacultyId)
                .map((f, idx) => {
                  const isSelected = selectedSubstituteId === f.staffId;

                  return (
                    <TouchableOpacity
                      key={`${f.id || f.staffId || 'faculty'}-${idx}`}
                      style={[styles.facultySelectTile, isSelected && styles.facultySelectTileActive]}
                      onPress={() => handleSelectFaculty(f)}
                    >
                      <View style={[styles.avatarCircle, isSelected && { backgroundColor: Colors.purple }]}>
                        <Text style={[styles.avatarText, isSelected && { color: Colors.textInverse }]}>
                          {f.fullName.charAt(0)}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.facultyTileName}>{f.fullName}</Text>
                        <Text style={styles.facultyTileMeta}>
                          {f.staffId} • {f.designation}
                        </Text>
                      </View>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={20} color={Colors.purple} />
                      )}
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAssignModalVisible(false)}
                disabled={actionInProgress}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalConfirmBtn, !selectedSubstituteId && { opacity: 0.5 }]}
                onPress={handleConfirmAssignment}
                disabled={!selectedSubstituteId || actionInProgress}
              >
                <Text style={styles.modalConfirmBtnText}>
                  {actionInProgress ? 'Assigning...' : 'Confirm Assignment'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 40,
    maxWidth: 900,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    marginBottom: 16,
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
    marginTop: 2,
    marginBottom: 14,
  },
  coverageSummaryBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  coverageChip: {
    alignItems: 'center',
  },
  coverageChipVal: {
    fontSize: 18,
    fontWeight: '800',
  },
  coverageChipLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 1,
  },
  coverageDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.border,
  },
  loadingBox: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 8,
  },
  cardClassName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  cardSubject: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 6,
  },
  metaText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  metaDivider: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  regularFacultyBox: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 8,
    gap: 8,
    marginVertical: 6,
  },
  regularLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  regularName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 1,
  },
  regularNotes: {
    fontSize: 11,
    color: Colors.absentDark,
    marginTop: 2,
  },
  substituteBox: {
    flexDirection: 'row',
    backgroundColor: Colors.purpleSoft,
    padding: 10,
    borderRadius: 8,
    gap: 8,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  substituteLabel: {
    fontSize: 10,
    color: Colors.purple,
    fontWeight: '700',
  },
  substituteName: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.purple,
    marginTop: 1,
  },
  substituteMeta: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  conflictAlertText: {
    fontSize: 11,
    color: Colors.absentDark,
    fontWeight: '600',
    marginTop: 4,
  },
  actionRow: {
    marginTop: 8,
  },
  assignBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  assignBtnFilled: {
    backgroundColor: Colors.purple,
  },
  assignBtnOutline: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.purple,
  },
  assignBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  assignBtnTextFilled: {
    color: Colors.textInverse,
  },
  assignBtnTextOutline: {
    color: Colors.purple,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  modalRuleNotice: {
    flexDirection: 'row',
    backgroundColor: Colors.primarySoft,
    padding: 10,
    borderRadius: 8,
    gap: 8,
    marginBottom: 10,
  },
  modalRuleNoticeText: {
    fontSize: 11,
    color: Colors.primaryDark,
    flex: 1,
    lineHeight: 15,
  },
  conflictWarningBox: {
    flexDirection: 'row',
    backgroundColor: Colors.absentSoft,
    padding: 10,
    borderRadius: 8,
    gap: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
  },
  conflictWarningTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.absentDark,
  },
  conflictWarningText: {
    fontSize: 11,
    color: Colors.text,
    marginTop: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  facultySelectTile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
    gap: 10,
  },
  facultySelectTileActive: {
    borderColor: Colors.purple,
    backgroundColor: Colors.purpleSoft,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  facultyTileName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  facultyTileMeta: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.purple,
    alignItems: 'center',
  },
  modalConfirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
  },
});
