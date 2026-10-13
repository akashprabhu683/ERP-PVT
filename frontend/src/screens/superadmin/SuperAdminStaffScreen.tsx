import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { PageContainer } from '../../components/common/PageContainer';
import { User, UserRole } from '../../types/auth';
import { Department } from '../../types/attendance';
import { superAdminService } from '../../services/superadmin/superAdminService';
import { mockAuthService } from '../../services/mock/mockAuthService';
import { AttendanceStorage } from '../../services/attendanceStorage';
import { useAuth } from '../../context/AuthContext';

type StaffTab = 'ALL' | 'PRINCIPAL' | 'HOD' | 'CC' | 'FACULTY' | 'PENDING' | 'REJECTED';

export const SuperAdminStaffScreen: React.FC = () => {
  const { switchUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [staffList, setStaffList] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [activeTab, setActiveTab] = useState<StaffTab>('ALL');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadStaff = async () => {
    try {
      setLoading(true);
      const [users, depts] = await Promise.all([
        superAdminService.getAllStaff({
          role: activeTab,
          departmentId: selectedDept,
          searchQuery,
        }),
        AttendanceStorage.getDepartments(),
      ]);
      setStaffList(users);
      setDepartments(depts);
    } catch (e) {
      console.error('Failed to load staff in super admin', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, [activeTab, selectedDept, searchQuery]);

  const onRefresh = () => {
    setRefreshing(true);
    loadStaff();
  };

  const handleApprove = async (userId: string) => {
    try {
      setActionLoading(true);
      await mockAuthService.approveUser(userId);
      Alert.alert('Success', 'Staff member account has been approved and activated.');
      if (selectedUser?.id === userId) {
        setSelectedUser(null);
      }
      loadStaff();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to approve staff');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (userId: string) => {
    try {
      setActionLoading(true);
      await mockAuthService.rejectUser(userId, 'Rejected by Super Administrator.');
      Alert.alert('Rejected', 'Staff application rejected.');
      if (selectedUser?.id === userId) {
        setSelectedUser(null);
      }
      loadStaff();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to reject staff');
    } finally {
      setActionLoading(false);
    }
  };

  const handleImpersonate = async (staffId: string) => {
    try {
      await switchUser(staffId);
      Alert.alert('Switched Session', `Logged in as ${staffId}`);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const getRoleBadgeVariant = (user: User) => {
    if (user.membershipStatus === 'PENDING') return 'warning';
    if (user.membershipStatus === 'REJECTED') return 'error';
    if (user.role === 'PRINCIPAL') return 'primary';
    if (user.role === 'HOD') return 'purple';
    if (user.isCC) return 'success';
    return 'info';
  };

  const getRoleLabel = (user: User) => {
    if (user.membershipStatus === 'PENDING') return 'PENDING APPROVAL';
    if (user.membershipStatus === 'REJECTED') return 'REJECTED';
    if (user.role === 'PRINCIPAL') return 'PRINCIPAL & HEAD';
    if (user.role === 'HOD') return 'HOD';
    if (user.isCC) return `CC • ${user.ccClassId || 'SEC'}`;
    return 'FACULTY';
  };

  return (
    <PageContainer maxWidth={1200}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header Title */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Institutional Staff & Faculty Roster</Text>
            <Text style={styles.subtitle}>
              Master directory of all Principal, HODs, Class Coordinators, Teaching Faculty, and Applicant accounts
            </Text>
          </View>
          <Badge label={`${staffList.length} STAFF RECORDS`} variant="purple" size="md" />
        </View>

        {/* ── Search & Filter Controls ── */}
        <Card style={styles.filterCard}>
          {/* Search Bar */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Staff ID, Name, Email, or Designation..."
              placeholderTextColor={Colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Role Filter Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll}>
            {(['ALL', 'PRINCIPAL', 'HOD', 'CC', 'FACULTY', 'PENDING', 'REJECTED'] as StaffTab[]).map(
              (tab) => {
                const isActive = activeTab === tab;
                return (
                  <TouchableOpacity
                    key={tab}
                    style={[styles.tabChip, isActive && styles.tabChipActive]}
                    onPress={() => setActiveTab(tab)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.tabChipText, isActive && styles.tabChipTextActive]}>
                      {tab === 'CC' ? 'CLASS COORDINATORS' : tab}
                    </Text>
                  </TouchableOpacity>
                );
              }
            )}
          </ScrollView>

          {/* Department Filter Chips */}
          <View style={styles.deptFilterRow}>
            <Text style={styles.filterSubHeading}>Department:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <TouchableOpacity
                style={[styles.deptChip, selectedDept === 'ALL' && styles.deptChipActive]}
                onPress={() => setSelectedDept('ALL')}
              >
                <Text
                  style={[styles.deptChipText, selectedDept === 'ALL' && styles.deptChipTextActive]}
                >
                  All (21)
                </Text>
              </TouchableOpacity>
              {departments.map((d) => (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.deptChip, selectedDept === d.id && styles.deptChipActive]}
                  onPress={() => setSelectedDept(d.id)}
                >
                  <Text
                    style={[styles.deptChipText, selectedDept === d.id && styles.deptChipTextActive]}
                  >
                    {d.code}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Card>

        {/* ── Staff Cards Grid ── */}
        {loading && !refreshing ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Filtering staff directory...</Text>
          </View>
        ) : staffList.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="people-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Staff Records Found</Text>
            <Text style={styles.emptySubtitle}>Try adjusting your role or department search filter.</Text>
          </Card>
        ) : (
          <View style={styles.staffGrid}>
            {staffList.map((user, idx) => {
              const badgeVariant = getRoleBadgeVariant(user);
              const roleLabel = getRoleLabel(user);

              return (
                <Card key={`${user.id || user.staffId || 'staff'}-${idx}`} style={styles.staffCard}>
                  <View style={styles.staffCardHeader}>
                    <View style={styles.staffAvatar}>
                      <Text style={styles.staffInitials}>
                        {user.fullName
                          .replace('Dr. ', '')
                          .replace('Prof. ', '')
                          .slice(0, 2)
                          .toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.staffName} numberOfLines={1}>
                        {user.fullName}
                      </Text>
                      <Text style={styles.staffDesignation} numberOfLines={1}>
                        {user.designation || 'Faculty Member'}
                      </Text>
                      <View style={{ marginTop: 4 }}>
                        <Badge label={roleLabel} variant={badgeVariant} size="sm" />
                      </View>
                    </View>
                  </View>

                  <View style={styles.staffCardBody}>
                    <View style={styles.infoRow}>
                      <Ionicons name="card-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.infoText}>
                        Staff ID: <Text style={styles.infoHighlight}>{user.staffId}</Text>
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="business-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.infoText} numberOfLines={1}>
                        {user.departmentName}
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="mail-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.infoText} numberOfLines={1}>
                        {user.email}
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="call-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.infoText}>{user.phone || '+91 98400 00000'}</Text>
                    </View>
                  </View>

                  <View style={styles.staffCardActions}>
                    <TouchableOpacity
                      style={styles.detailBtn}
                      onPress={() => setSelectedUser(user)}
                    >
                      <Ionicons name="eye-outline" size={16} color={Colors.primary} />
                      <Text style={styles.detailBtnText}>Full Profile</Text>
                    </TouchableOpacity>

                    {user.membershipStatus === 'PENDING' ? (
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <TouchableOpacity
                          style={[styles.actionBtn, styles.approveBtn]}
                          onPress={() => handleApprove(user.id)}
                        >
                          <Ionicons name="checkmark" size={14} color="#FFF" />
                          <Text style={styles.actionBtnText}>Approve</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.actionBtn, styles.rejectBtn]}
                          onPress={() => handleReject(user.id)}
                        >
                          <Ionicons name="close" size={14} color="#FFF" />
                          <Text style={styles.actionBtnText}>Reject</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.switchBtn}
                        onPress={() => handleImpersonate(user.staffId)}
                      >
                        <Ionicons name="swap-horizontal" size={14} color={Colors.textSecondary} />
                        <Text style={styles.switchBtnText}>Test Login</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </Card>
              );
            })}
          </View>
        )}

        {/* ── Full Staff Detail Modal ── */}
        <Modal
          visible={!!selectedUser}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedUser(null)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setSelectedUser(null)}
          >
            <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
              {selectedUser && (
                <>
                  <View style={styles.modalHeader}>
                    <View style={styles.modalAvatar}>
                      <Text style={styles.modalInitials}>
                        {selectedUser.fullName
                          .replace('Dr. ', '')
                          .replace('Prof. ', '')
                          .slice(0, 2)
                          .toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle}>{selectedUser.fullName}</Text>
                      <Text style={styles.modalSubtitle}>{selectedUser.designation}</Text>
                      <View style={{ marginTop: 4 }}>
                        <Badge
                          label={getRoleLabel(selectedUser)}
                          variant={getRoleBadgeVariant(selectedUser)}
                          size="sm"
                        />
                      </View>
                    </View>
                    <TouchableOpacity onPress={() => setSelectedUser(null)}>
                      <Ionicons name="close" size={24} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>

                  <ScrollView style={styles.modalBody}>
                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionHeading}>INSTITUTIONAL CREDENTIALS</Text>
                      <View style={styles.modalRow}>
                        <Text style={styles.modalLabel}>Staff ID / Code:</Text>
                        <Text style={styles.modalVal}>{selectedUser.staffId}</Text>
                      </View>
                      <View style={styles.modalRow}>
                        <Text style={styles.modalLabel}>Department:</Text>
                        <Text style={styles.modalVal}>{selectedUser.departmentName}</Text>
                      </View>
                      <View style={styles.modalRow}>
                        <Text style={styles.modalLabel}>Qualifications:</Text>
                        <Text style={styles.modalVal}>{selectedUser.qualification || 'B.E., M.Tech.'}</Text>
                      </View>
                      <View style={styles.modalRow}>
                        <Text style={styles.modalLabel}>Specialization:</Text>
                        <Text style={styles.modalVal}>
                          {selectedUser.specialization || 'Engineering & Computational Sciences'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionHeading}>CONTACT & OFFICE INFORMATION</Text>
                      <View style={styles.modalRow}>
                        <Text style={styles.modalLabel}>Official Email:</Text>
                        <Text style={styles.modalVal}>{selectedUser.email}</Text>
                      </View>
                      <View style={styles.modalRow}>
                        <Text style={styles.modalLabel}>Phone Number:</Text>
                        <Text style={styles.modalVal}>{selectedUser.phone || 'N/A'}</Text>
                      </View>
                      <View style={styles.modalRow}>
                        <Text style={styles.modalLabel}>Office Room:</Text>
                        <Text style={styles.modalVal}>
                          {selectedUser.officeRoom || 'Main Faculty Wing'}
                        </Text>
                      </View>
                      <View style={styles.modalRow}>
                        <Text style={styles.modalLabel}>Consultation Hours:</Text>
                        <Text style={styles.modalVal}>
                          {selectedUser.consultationHours || 'Mon–Fri • 3:30 PM – 4:30 PM'}
                        </Text>
                      </View>
                    </View>

                    {selectedUser.isCC && (
                      <View style={[styles.modalSection, styles.ccHighlightBox]}>
                        <Text style={[styles.modalSectionHeading, { color: Colors.presentDark }]}>
                          CLASS COORDINATOR STATUS
                        </Text>
                        <Text style={styles.modalVal}>
                          Assigned Class Batch:{' '}
                          <Text style={{ fontWeight: '800' }}>{selectedUser.ccClassId}</Text>
                        </Text>
                      </View>
                    )}

                    {selectedUser.membershipStatus === 'REJECTED' && selectedUser.rejectionReason && (
                      <View style={[styles.modalSection, styles.rejectionBox]}>
                        <Text style={[styles.modalSectionHeading, { color: Colors.absentDark }]}>
                          REJECTION RECORD
                        </Text>
                        <Text style={styles.rejectionText}>{selectedUser.rejectionReason}</Text>
                      </View>
                    )}
                  </ScrollView>

                  <View style={styles.modalFooter}>
                    {selectedUser.membershipStatus === 'PENDING' ? (
                      <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
                        <Button
                          title="Reject Application"
                          variant="danger"
                          size="md"
                          onPress={() => handleReject(selectedUser.id)}
                          loading={actionLoading}
                          style={{ flex: 1 }}
                        />
                        <Button
                          title="Approve & Activate"
                          variant="primary"
                          size="md"
                          onPress={() => handleApprove(selectedUser.id)}
                          loading={actionLoading}
                          style={{ flex: 1 }}
                        />
                      </View>
                    ) : (
                      <Button
                        title="Switch Session into this Account"
                        variant="primary"
                        size="md"
                        icon="swap-horizontal"
                        onPress={() => {
                          setSelectedUser(null);
                          handleImpersonate(selectedUser.staffId);
                        }}
                      />
                    )}
                  </View>
                </>
              )}
            </View>
          </TouchableOpacity>
        </Modal>
      </ScrollView>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  filterCard: {
    padding: 16,
    borderRadius: 14,
    gap: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
  },
  tabScroll: {
    flexDirection: 'row',
  },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surfaceSubtle,
    marginRight: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabChipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  tabChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  tabChipTextActive: {
    color: Colors.primary,
  },
  deptFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterSubHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  deptChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
    marginRight: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  deptChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  deptChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  deptChipTextActive: {
    color: '#FFF',
  },
  centerBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  emptyCard: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  staffGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  staffCard: {
    flex: 1,
    minWidth: 320,
    maxWidth: 580,
    padding: 16,
    borderRadius: 14,
    justifyContent: 'space-between',
  },
  staffCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: 12,
  },
  staffAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  staffInitials: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  staffName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  staffDesignation: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  staffCardBody: {
    paddingVertical: 10,
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 12,
    color: Colors.textSecondary,
    flex: 1,
  },
  infoHighlight: {
    fontWeight: '700',
    color: Colors.text,
  },
  staffCardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    marginTop: 4,
  },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
  },
  detailBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
  },
  switchBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  approveBtn: {
    backgroundColor: '#059669',
  },
  rejectBtn: {
    backgroundColor: '#DC2626',
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: 16,
  },
  modalAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalInitials: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.primary,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  modalBody: {
    marginVertical: 16,
  },
  modalSection: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 8,
  },
  modalSectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.6,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  modalVal: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  ccHighlightBox: {
    backgroundColor: Colors.presentSoft,
    padding: 10,
    borderRadius: 8,
  },
  rejectionBox: {
    backgroundColor: Colors.absentSoft,
    padding: 10,
    borderRadius: 8,
  },
  rejectionText: {
    fontSize: 12,
    color: Colors.absentDark,
    fontWeight: '600',
  },
  modalFooter: {
    marginTop: 8,
  },
});
