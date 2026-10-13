import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/shell/EmptyState';
import { User } from '../../types/auth';
import { mockHODService } from '../../services/mock/mockHODService';
import { mockAuthService } from '../../services/mock/mockAuthService';
import { canRegisterFaculty } from '../../utils/permissions';
import { validateEmail, validatePassword } from '../../utils/security';

type StaffFilter = 'ALL' | 'APPROVED' | 'PENDING' | 'CC';

export const HODStaffScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const departmentId = currentUser?.departmentId || 'dept-cse';

  const canRegister = canRegisterFaculty(currentUser);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [staff, setStaff] = useState<User[]>([]);
  const [filter, setFilter] = useState<StaffFilter>('ALL');
  const [search, setSearch] = useState('');

  // Register Faculty Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formStaffId, setFormStaffId] = useState('');
  const [formFullName, setFormFullName] = useState('');
  const [formDesignation, setFormDesignation] = useState('Assistant Professor');
  const [formQualification, setFormQualification] = useState('M.E.');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formPassword, setFormPassword] = useState('Faculty@123');

  const resetForm = () => {
    setFormStaffId('');
    setFormFullName('');
    setFormDesignation('Assistant Professor');
    setFormQualification('M.E.');
    setFormEmail('');
    setFormPhone('');
    setFormPassword('Faculty@123');
  };

  const handleRegisterFaculty = async () => {
    if (!formStaffId.trim()) {
      Alert.alert('Required Field', 'Please enter a Staff ID (e.g. FAC008).');
      return;
    }
    if (!formFullName.trim()) {
      Alert.alert('Required Field', 'Please enter the faculty full name.');
      return;
    }

    const emailRes = validateEmail(formEmail);
    if (!emailRes.valid) {
      Alert.alert('Invalid Email', emailRes.error || 'Please enter a valid email address.');
      return;
    }

    const passRes = validatePassword(formPassword);
    if (!passRes.valid) {
      Alert.alert('Weak Password', passRes.error || 'Password does not meet institutional requirements.');
      return;
    }

    try {
      setSubmitting(true);
      const newUser = await mockHODService.registerDepartmentFaculty(
        {
          staffId: formStaffId.trim(),
          fullName: formFullName.trim(),
          designation: formDesignation.trim(),
          qualification: formQualification.trim(),
          email: formEmail,
          phone: formPhone.trim(),
          password: formPassword,
        },
        currentUser?.staffId || 'HOD001',
        currentUser?.fullName || 'HOD',
        departmentId,
        currentUser?.departmentName
      );

      Alert.alert(
        'Faculty Registered & Authorized',
        `${newUser.fullName} (${newUser.staffId}) has been registered and activated for ${currentUser?.departmentName || 'your department'}.\n\nDefault Login Password: ${formPassword.trim() || 'faculty123'}`
      );
      resetForm();
      setModalVisible(false);
      loadData();
    } catch (e: any) {
      Alert.alert('Registration Failed', e.message || 'Could not register faculty member.');
    } finally {
      setSubmitting(false);
    }
  };

  const loadData = useCallback(async () => {
    try {
      const members = await mockHODService.getDepartmentStaff(departmentId);
      setStaff(members);
    } catch (e) {
      console.error('Failed to load department staff', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [departmentId]);

  useEffect(() => {
    loadData();
    const unsub = mockAuthService.subscribe(() => loadData());
    return unsub;
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const filtered = staff.filter((u) => {
    if (filter === 'APPROVED' && u.membershipStatus !== 'APPROVED') return false;
    if (filter === 'PENDING' && u.membershipStatus !== 'PENDING') return false;
    if (filter === 'CC' && !u.isCC) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.staffId.toLowerCase().includes(q) ||
        (u.designation || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const approvedCount = staff.filter((u) => u.membershipStatus === 'APPROVED').length;
  const pendingCount = staff.filter((u) => u.membershipStatus === 'PENDING').length;
  const ccCount = staff.filter((u) => u.isCC).length;

  const getMembershipVariant = (
    status?: string
  ): 'primary' | 'warning' | 'error' | 'success' => {
    if (status === 'APPROVED') return 'success';
    if (status === 'PENDING') return 'warning';
    if (status === 'REJECTED') return 'error';
    return 'primary';
  };

  const getRoleLabel = (u: User) => {
    if (u.role === 'HOD') return 'HOD';
    if (u.isCC && u.ccClassId) return `CC – ${u.ccClassId}`;
    return 'Faculty';
  };

  const FILTERS: { key: StaffFilter; label: string }[] = [
    { key: 'ALL', label: `All (${staff.length})` },
    { key: 'APPROVED', label: `Active (${approvedCount})` },
    { key: 'PENDING', label: `Pending (${pendingCount})` },
    { key: 'CC', label: `CC (${ccCount})` },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
    >
      {/* HOD Registration Action Bar */}
      {canRegister && (
        <View style={styles.actionHeaderBar}>
          <View style={styles.actionHeaderInfo}>
            <View style={styles.permissionPill}>
              <Ionicons name="shield-checkmark" size={13} color={Colors.primary} />
              <Text style={styles.permissionPillText}>HOD Onboarding Authority</Text>
            </View>
            <Text style={styles.actionHeaderSub}>
              Directly register & activate faculty for {currentUser?.departmentName || 'your department'}.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.registerActionBtn}
            onPress={() => setModalVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="person-add" size={15} color="#fff" style={{ marginRight: 6 }} />
            <Text style={styles.registerActionBtnText}>Register Faculty</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Header Summary */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{staff.length}</Text>
          <Text style={styles.summaryLabel}>Total Staff</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: Colors.presentDark }]}>{approvedCount}</Text>
          <Text style={styles.summaryLabel}>Active</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: Colors.amber }]}>{pendingCount}</Text>
          <Text style={styles.summaryLabel}>Pending</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: Colors.primary }]}>{ccCount}</Text>
          <Text style={styles.summaryLabel}>CC Roles</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, ID, or designation..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[styles.filterChipText, filter === f.key && styles.filterChipTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Staff List */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading department staff...</Text>
        </View>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No Staff Found"
          description={
            search.trim()
              ? `No staff matching "${search}".`
              : filter === 'PENDING'
              ? 'No pending membership requests for this department.'
              : filter === 'CC'
              ? 'No faculty currently assigned as Class Coordinators.'
              : 'No staff found in this department.'
          }
        />
      ) : (
        <View style={styles.list}>
          {filtered.map((member, idx) => (
            <View key={`${member.id || member.staffId || 'member'}-${idx}`} style={styles.card}>
              {/* Avatar / Initials */}
              <View style={[styles.avatarBox, member.role === 'HOD' && styles.avatarBoxHOD]}>
                <Text style={[styles.avatarText, member.role === 'HOD' && styles.avatarTextHOD]}>
                  {member.fullName
                    .split(' ')
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase()}
                </Text>
              </View>

              {/* Staff Details */}
              <View style={styles.cardBody}>
                <View style={styles.cardTopRow}>
                  <Text style={styles.staffName} numberOfLines={1}>
                    {member.fullName}
                  </Text>
                  <Badge
                    label={
                      member.membershipStatus === 'APPROVED'
                        ? 'Active'
                        : member.membershipStatus === 'PENDING'
                        ? 'Pending'
                        : 'Rejected'
                    }
                    variant={getMembershipVariant(member.membershipStatus)}
                    size="sm"
                  />
                </View>

                <Text style={styles.staffId}>
                  {member.staffId}
                  {member.designation ? ` · ${member.designation}` : ''}
                </Text>

                <View style={styles.metaRow}>
                  {/* Role badge */}
                  <View style={[styles.rolePill, member.role === 'HOD' && styles.rolePillHOD]}>
                    <Ionicons
                      name={
                        member.role === 'HOD'
                          ? 'ribbon-outline'
                          : member.isCC
                          ? 'shield-outline'
                          : 'person-outline'
                      }
                      size={11}
                      color={
                        member.role === 'HOD'
                          ? Colors.purple
                          : member.isCC
                          ? Colors.primary
                          : Colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.rolePillText,
                        member.role === 'HOD' && { color: Colors.purple },
                        member.isCC && { color: Colors.primaryDark },
                      ]}
                    >
                      {getRoleLabel(member)}
                    </Text>
                  </View>

                  {/* Qualification */}
                  {member.qualification ? (
                    <View style={styles.qualPill}>
                      <Text style={styles.qualText}>{member.qualification}</Text>
                    </View>
                  ) : null}
                </View>

                {/* Email */}
                {member.email ? (
                  <View style={styles.emailRow}>
                    <Ionicons name="mail-outline" size={12} color={Colors.textMuted} />
                    <Text style={styles.emailText} numberOfLines={1}>
                      {member.email}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Register Faculty Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <View style={styles.modalIconBox}>
                  <Ionicons name="person-add" size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Register Department Faculty</Text>
                  <Text style={styles.modalSubtitle} numberOfLines={1}>
                    Direct onboarding for {currentUser?.departmentName || 'department'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Permission & Department Banner */}
              <View style={styles.deptNotice}>
                <Ionicons name="shield-checkmark" size={18} color={Colors.presentDark} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.deptNoticeTitle}>HOD Direct Authorization</Text>
                  <Text style={styles.deptNoticeText}>
                    Faculty registered here are automatically approved with verified access for{' '}
                    <Text style={{ fontWeight: '700' }}>{currentUser?.departmentName || 'Department'}</Text>.
                  </Text>
                </View>
              </View>

              {/* Staff ID & Name */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Staff ID *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g. FAC008"
                  placeholderTextColor={Colors.textMuted}
                  value={formStaffId}
                  onChangeText={setFormStaffId}
                  autoCapitalize="characters"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Faculty Full Name *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g. Dr. R. Rajesh"
                  placeholderTextColor={Colors.textMuted}
                  value={formFullName}
                  onChangeText={setFormFullName}
                />
              </View>

              {/* Designation Selector */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Designation</Text>
                <View style={styles.chipSelectRow}>
                  {['Assistant Professor', 'Associate Professor', 'Professor', 'Lecturer'].map((des) => (
                    <TouchableOpacity
                      key={des}
                      style={[styles.formChip, formDesignation === des && styles.formChipActive]}
                      onPress={() => setFormDesignation(des)}
                    >
                      <Text
                        style={[
                          styles.formChipText,
                          formDesignation === des && styles.formChipTextActive,
                        ]}
                      >
                        {des}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Qualification Selector */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Qualification</Text>
                <View style={styles.chipSelectRow}>
                  {['Ph.D', 'M.E.', 'M.Tech', 'M.Sc., M.Phil'].map((q) => (
                    <TouchableOpacity
                      key={q}
                      style={[styles.formChip, formQualification === q && styles.formChipActive]}
                      onPress={() => setFormQualification(q)}
                    >
                      <Text
                        style={[
                          styles.formChipText,
                          formQualification === q && styles.formChipTextActive,
                        ]}
                      >
                        {q}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Email & Phone */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Official Email *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g. rajesh@college.edu"
                  placeholderTextColor={Colors.textMuted}
                  value={formEmail}
                  onChangeText={setFormEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Mobile Number</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g. 9876543210"
                  placeholderTextColor={Colors.textMuted}
                  value={formPhone}
                  onChangeText={setFormPhone}
                  keyboardType="phone-pad"
                />
              </View>

              {/* Initial Password */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Initial Login Password</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Default: faculty123"
                  placeholderTextColor={Colors.textMuted}
                  value={formPassword}
                  onChangeText={setFormPassword}
                />
                <Text style={styles.formHelpText}>
                  Faculty can update their password anytime after logging in.
                </Text>
              </View>
            </ScrollView>

            {/* Modal Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
                disabled={submitting}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleRegisterFaculty}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={16} color="#fff" style={{ marginRight: 6 }} />
                    <Text style={styles.submitBtnText}>Register & Authorize</Text>
                  </>
                )}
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
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 14,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  summaryLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    fontWeight: '600',
  },
  summaryDivider: {
    width: 1,
    height: 36,
    backgroundColor: Colors.border,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    padding: 0,
  },
  filterRow: {
    marginBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  loadingBox: {
    padding: 40,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  list: {
    gap: 10,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 12,
    alignItems: 'flex-start',
  },
  avatarBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.primaryBorder,
    flexShrink: 0,
  },
  avatarBoxHOD: {
    backgroundColor: Colors.purpleSoft,
    borderColor: Colors.purple,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
  },
  avatarTextHOD: {
    color: Colors.purple,
  },
  cardBody: {
    flex: 1,
    gap: 3,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  staffName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    flex: 1,
  },
  staffId: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  rolePillHOD: {
    backgroundColor: Colors.purpleSoft,
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  qualPill: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  qualText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  emailText: {
    fontSize: 11,
    color: Colors.textMuted,
    flex: 1,
  },
  // Top Action Bar
  actionHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    padding: 14,
    marginBottom: 14,
    flexWrap: 'wrap',
    gap: 10,
  },
  actionHeaderInfo: {
    flex: 1,
    minWidth: 200,
  },
  permissionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    gap: 5,
    marginBottom: 4,
  },
  permissionPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  actionHeaderSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  registerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  registerActionBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 540,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  modalIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.2,
  },
  modalSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalBody: {
    padding: 20,
  },
  deptNotice: {
    flexDirection: 'row',
    backgroundColor: Colors.presentSoft,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
    borderRadius: 10,
    padding: 12,
    gap: 10,
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  deptNoticeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.presentDark,
  },
  deptNoticeText: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  formGroup: {
    marginBottom: 14,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  formInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: Colors.text,
  },
  formHelpText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 4,
  },
  chipSelectRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  formChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  formChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  formChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  formChipTextActive: {
    color: '#fff',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    gap: 12,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.primary,
  },
  submitBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
});
