import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { mockCCService } from '../../services/mock/mockCCService';
import { CCAssignment } from '../../types/cc';
import { Student } from '../../types/attendance';
import { GoogleSheetSyncModal } from '../../components/common/GoogleSheetSyncModal';

type RosterStudent = Student & { membershipActive: boolean; membershipId?: string };

type FilterType = 'all' | 'active' | 'inactive';

interface AddStudentForm {
  regNo: string;
  fullName: string;
  email: string;
  phone: string;
  parentPhone: string;
}

const EMPTY_FORM: AddStudentForm = {
  regNo: '',
  fullName: '',
  email: '',
  phone: '',
  parentPhone: '',
};

export const CCRosterScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const [assignments, setAssignments] = useState<CCAssignment[]>([]);
  const [selectedAsgIdx, setSelectedAsgIdx] = useState(0);
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterType>('active');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [form, setForm] = useState<AddStudentForm>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Partial<AddStudentForm>>({});
  const [submitting, setSubmitting] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);
  const [sheetModalVisible, setSheetModalVisible] = useState(false);

  const loadRoster = useCallback(async () => {
    if (!currentUser?.staffId) return;
    setLoading(true);
    try {
      const asgs = await mockCCService.getAssignmentsForCC(currentUser.staffId);
      setAssignments(asgs);
      if (asgs.length > 0) {
        const asg = asgs[selectedAsgIdx] || asgs[0];
        const students = await mockCCService.getRosterForSection(asg.sectionId);
        setRoster(students);
      }
    } finally {
      setLoading(false);
    }
  }, [currentUser?.staffId, selectedAsgIdx]);

  useEffect(() => {
    loadRoster();
    const unsub = mockCCService.subscribe(loadRoster);
    return unsub;
  }, [loadRoster]);

  const currentAsg = assignments[selectedAsgIdx];

  const filtered = roster.filter((s) => {
    const matchFilter =
      filter === 'all' ||
      (filter === 'active' && s.membershipActive) ||
      (filter === 'inactive' && !s.membershipActive);
    const q = query.trim().toLowerCase();
    const matchSearch =
      !q ||
      s.fullName.toLowerCase().includes(q) ||
      s.regNo.toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });

  const handleDeactivate = (student: RosterStudent) => {
    Alert.alert(
      'Deactivate Student',
      `This will remove ${student.fullName} from the active roster. Their attendance history is preserved. You can reactivate them later.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            setDeactivatingId(student.id);
            try {
              await mockCCService.deactivateStudent(
                currentUser!.staffId,
                currentAsg.sectionId,
                student.id,
                student.fullName
              );
              await loadRoster();
            } catch (e: any) {
              Alert.alert('Error', e.message);
            } finally {
              setDeactivatingId(null);
            }
          },
        },
      ]
    );
  };

  const handleReactivate = async (student: RosterStudent) => {
    try {
      await mockCCService.reactivateStudent(
        currentUser!.staffId,
        currentAsg.sectionId,
        student.id
      );
      await loadRoster();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const validateForm = (): boolean => {
    const errors: Partial<AddStudentForm> = {};
    if (!form.regNo.trim()) errors.regNo = 'Required';
    if (!form.fullName.trim()) errors.fullName = 'Required';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'Invalid email';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddStudent = async () => {
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      await mockCCService.addStudentToSection(currentUser!.staffId, currentAsg.sectionId, {
        regNo: form.regNo.trim(),
        fullName: form.fullName.trim(),
        email: form.email.trim() || `${form.regNo.trim().toLowerCase()}@student.college.edu`,
        phone: form.phone.trim() || '0000000000',
        parentPhone: form.parentPhone.trim() || '0000000000',
      });
      setAddModalVisible(false);
      setForm(EMPTY_FORM);
      setFormErrors({});
      await loadRoster();
      Alert.alert('Added', `${form.fullName} has been added to the roster.`);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!currentAsg) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={48} color={Colors.textMuted} />
        <Text style={styles.emptyTitle}>No CC Assignment Found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Class selector (if multiple assignments) */}
      {assignments.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.asgTabBar}>
          {assignments.map((a, i) => (
            <TouchableOpacity
              key={a.id}
              style={[styles.asgTab, i === selectedAsgIdx && styles.asgTabActive]}
              onPress={() => setSelectedAsgIdx(i)}
            >
              <Text style={[styles.asgTabText, i === selectedAsgIdx && styles.asgTabTextActive]}>
                {a.classLabel}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Header info */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.classLabel}>{currentAsg.classLabel}</Text>
          <Text style={styles.classSub}>{currentAsg.departmentName}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: '#10B981' }]}
            onPress={() => setSheetModalVisible(true)}
            activeOpacity={0.75}
          >
            <Ionicons name="sync-outline" size={15} color={Colors.surface} />
            <Text style={styles.addBtnText}>Sync Sheet</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={() => setAddModalVisible(true)} activeOpacity={0.75}>
            <Ionicons name="person-add-outline" size={15} color={Colors.surface} />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or reg no…"
            placeholderTextColor={Colors.textMuted}
            value={query}
            onChangeText={setQuery}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {(['active', 'inactive', 'all'] as FilterType[]).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterTabText, filter === f && styles.filterTabTextActive]}>
              {f === 'active' ? `Active (${roster.filter((s) => s.membershipActive).length})`
                : f === 'inactive' ? `Inactive (${roster.filter((s) => !s.membershipActive).length})`
                : `All (${roster.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Roster List */}
      <FlatList
        data={filtered}
        keyExtractor={(s) => s.id}
        contentContainerStyle={filtered.length === 0 ? styles.emptyList : { paddingBottom: 20 }}
        ListEmptyComponent={
          <View style={styles.center}>
            <Ionicons name="people-outline" size={40} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No students found</Text>
            {query.length > 0 && (
              <Text style={styles.emptySubtitle}>Try a different search term</Text>
            )}
          </View>
        }
        renderItem={({ item, index }) => (
          <View style={[styles.row, !item.membershipActive && styles.rowInactive]}>
            <View style={styles.indexBadge}>
              <Text style={styles.indexText}>{(item.fullName || 'S').trim().charAt(0).toUpperCase()}</Text>
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowRegNo}>{item.regNo}</Text>
              <Text style={[styles.rowName, !item.membershipActive && styles.rowNameInactive]}>
                {item.fullName}
              </Text>
              <View style={[styles.statusPill, item.membershipActive ? styles.activePill : styles.inactivePill]}>
                <Text style={[styles.statusPillText, item.membershipActive ? styles.activePillText : styles.inactivePillText]}>
                  {item.membershipActive ? 'ACTIVE' : 'INACTIVE'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.actionBtn, item.membershipActive ? styles.deactivateBtn : styles.reactivateBtn]}
              onPress={() => item.membershipActive ? handleDeactivate(item) : handleReactivate(item)}
              disabled={deactivatingId === item.id}
            >
              {deactivatingId === item.id ? (
                <ActivityIndicator size="small" color={Colors.surface} />
              ) : (
                <Ionicons
                  name={item.membershipActive ? 'person-remove-outline' : 'person-add-outline'}
                  size={16}
                  color={Colors.surface}
                />
              )}
            </TouchableOpacity>
          </View>
        )}
      />

      {/* Add Student Modal */}
      <Modal visible={addModalVisible} animationType="slide" transparent onRequestClose={() => setAddModalVisible(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Student to {currentAsg.classLabel}</Text>
              <TouchableOpacity onPress={() => { setAddModalVisible(false); setForm(EMPTY_FORM); setFormErrors({}); }}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              <FormField
                label="Register Number *"
                value={form.regNo}
                onChangeText={(v) => setForm((p) => ({ ...p, regNo: v }))}
                error={formErrors.regNo}
                placeholder="e.g. 710021104001"
                autoCapitalize="characters"
              />
              <FormField
                label="Full Name *"
                value={form.fullName}
                onChangeText={(v) => setForm((p) => ({ ...p, fullName: v }))}
                error={formErrors.fullName}
                placeholder="e.g. Kavitha S."
              />
              <FormField
                label="Email"
                value={form.email}
                onChangeText={(v) => setForm((p) => ({ ...p, email: v }))}
                error={formErrors.email}
                placeholder="student@college.edu"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <FormField
                label="Phone"
                value={form.phone}
                onChangeText={(v) => setForm((p) => ({ ...p, phone: v }))}
                placeholder="e.g. 98765 43210"
                keyboardType="phone-pad"
              />
              <FormField
                label="Parent Phone"
                value={form.parentPhone}
                onChangeText={(v) => setForm((p) => ({ ...p, parentPhone: v }))}
                placeholder="e.g. 98765 43211"
                keyboardType="phone-pad"
              />

              <View style={styles.infoRow}>
                <Ionicons name="information-circle-outline" size={14} color={Colors.primaryLight} />
                <Text style={styles.infoText}>
                  Department, year, and section are derived from the assigned class ({currentAsg.classLabel}).
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
                onPress={handleAddStudent}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={Colors.surface} />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle-outline" size={18} color={Colors.surface} />
                    <Text style={styles.submitBtnText}>Add Student</Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Google Sheets Live Sync Modal */}
      <GoogleSheetSyncModal
        visible={sheetModalVisible}
        onClose={() => {
          setSheetModalVisible(false);
          loadRoster();
        }}
      />
    </View>
  );
};

interface FormFieldProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  error?: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}

const FormField: React.FC<FormFieldProps> = ({ label, value, onChangeText, placeholder, error, keyboardType = 'default', autoCapitalize = 'words' }) => (
  <View style={styles.fieldWrap}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TextInput
      style={[styles.fieldInput, error ? styles.fieldInputError : null]}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={Colors.textMuted}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
    />
    {error && <Text style={styles.fieldError}>{error}</Text>}
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30, marginTop: 40 },
  emptyList: { flexGrow: 1 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginTop: 12 },
  emptySubtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 6 },

  asgTabBar: { backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingHorizontal: 16, paddingVertical: 10 },
  asgTab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, marginRight: 8, backgroundColor: Colors.surfaceSubtle },
  asgTabActive: { backgroundColor: Colors.primary },
  asgTabText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  asgTabTextActive: { color: Colors.surface },

  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  classLabel: { fontSize: 18, fontWeight: '800', color: Colors.text },
  classSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { fontSize: 13, fontWeight: '700', color: Colors.surface },

  searchRow: { padding: 12, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.surfaceSubtle, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  searchInput: { flex: 1, fontSize: 14, color: Colors.text },

  filterRow: { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  filterTab: { flex: 1, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.surfaceSubtle, alignItems: 'center' },
  filterTabActive: { backgroundColor: Colors.primarySoft, borderWidth: 1, borderColor: Colors.submittedBorder },
  filterTabText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  filterTabTextActive: { color: Colors.primary },

  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 12 },
  rowInactive: { backgroundColor: Colors.surfaceSubtle, opacity: 0.8 },
  indexBadge: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primarySoft, borderWidth: 1, borderColor: Colors.primaryBorder, alignItems: 'center', justifyContent: 'center' },
  indexText: { fontSize: 15, fontWeight: '800', color: Colors.primary },
  rowInfo: { flex: 1 },
  rowRegNo: { fontSize: 11, fontWeight: '700', color: Colors.primary },
  rowName: { fontSize: 14, fontWeight: '600', color: Colors.text, marginTop: 1 },
  rowNameInactive: { color: Colors.textMuted },
  statusPill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 4 },
  activePill: { backgroundColor: Colors.presentSoft, borderWidth: 1, borderColor: Colors.presentBorder },
  inactivePill: { backgroundColor: Colors.amberSoft, borderWidth: 1, borderColor: Colors.pendingBorder },
  statusPillText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  activePillText: { color: Colors.presentDark },
  inactivePillText: { color: Colors.amber },

  actionBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  deactivateBtn: { backgroundColor: Colors.amber },
  reactivateBtn: { backgroundColor: Colors.presentDark },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.65)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 17, fontWeight: '800', color: Colors.text },
  modalBody: { padding: 20, paddingBottom: 40 },

  fieldWrap: { marginBottom: 16 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  fieldInput: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text, backgroundColor: Colors.surfaceSubtle },
  fieldInputError: { borderColor: Colors.absentDark },
  fieldError: { fontSize: 11, color: Colors.absentDark, marginTop: 4 },

  infoRow: { flexDirection: 'row', gap: 8, backgroundColor: Colors.primarySoft, borderRadius: 10, padding: 12, marginBottom: 20, borderWidth: 1, borderColor: Colors.submittedBorder },
  infoText: { flex: 1, fontSize: 12, color: Colors.primary, lineHeight: 18 },

  submitBtn: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12 },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { fontSize: 15, fontWeight: '700', color: Colors.surface },
});
