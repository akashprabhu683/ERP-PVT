import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { SuperAdminTheme } from '../theme';
import { User } from '../../types/auth';
import { Department, Student } from '../../types/attendance';
import { superAdminService } from '../services/superAdminService';
import { AttendanceStorage } from '../../services/attendanceStorage';
import { useAuth } from '../../context/AuthContext';
import { DisabledTooltipButton } from '../components/DisabledTooltipButton';

type MainTab = 'Students' | 'Faculty';
type RoleFilter = 'ALL' | 'PRINCIPAL' | 'HOD' | 'CC' | 'FACULTY' | 'PENDING' | 'REJECTED';

const getDeptCode = (u: User): string => {
  if (u.role === 'SUPERADMIN') return 'ADMIN';
  if ((u as any).departmentCode) return (u as any).departmentCode;
  if (u.departmentId) {
    const id = u.departmentId.replace(/^dept-/, '').toUpperCase();
    if (id.length <= 5) return id;
  }
  if (u.departmentName) {
    const name = u.departmentName;
    if (name.includes('Central ERP') || name.includes('Institutional')) return 'ADMIN';
    if (name.includes('Computer Science')) return 'CSE';
    if (name.includes('Information Tech')) return 'IT';
    if (name.includes('Electronics')) return 'ECE';
    if (name.includes('Mechanical')) return 'MECH';
    if (name.includes('Civil')) return 'CIVIL';
    if (name.length <= 6) return name.toUpperCase();
    return name.split(' ').map((w) => w[0]).join('').slice(0, 4).toUpperCase();
  }
  return 'CSE';
};

export const SuperAdminStaffScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const { switchUser } = useAuth();

  const [mainTab, setMainTab] = useState<MainTab>('Faculty');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeptCode, setSelectedDeptCode] = useState<string>('ALL');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);
  const [studentList, setStudentList] = useState<Student[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Add Faculty modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffId, setNewStaffId] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffDept, setNewStaffDept] = useState('CSE');

  const loadData = async () => {
    try {
      setLoading(true);
      setActionError(null);
      const depts = await AttendanceStorage.getDepartments();
      setDepartments(depts);

      if (mainTab === 'Faculty') {
        const users = await superAdminService.getAllStaff({
          role: roleFilter,
          departmentId: selectedDeptCode !== 'ALL' ? selectedDeptCode : undefined,
          searchQuery,
        });
        setStaffList(users);
        if (users.length > 0 && !selectedUser) {
          // Select a pending user or the first one for mockup showcase
          const pending = users.find((u) => u.membershipStatus === 'PENDING') || users[4] || users[0];
          setSelectedUser(pending);
        }
      } else {
        const students = await superAdminService.getAllStudentsMaster({
          departmentId: selectedDeptCode !== 'ALL' ? selectedDeptCode : undefined,
          searchQuery,
        });
        setStudentList(students);
      }
    } catch (e: any) {
      console.error('Failed to load roster in SuperAdminStaffScreen', e);
      setActionError(e.message || 'Failed to load staff roster');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [mainTab, roleFilter, selectedDeptCode, searchQuery]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleApprove = async (userId: string) => {
    try {
      setActionError(null);
      await superAdminService.approveFaculty(userId);
      setStaffList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, membershipStatus: 'APPROVED' } : u))
      );
      if (selectedUser?.id === userId) {
        setSelectedUser((prev) => (prev ? { ...prev, membershipStatus: 'APPROVED' } : null));
      }
    } catch (e: any) {
      setActionError(e.message || 'Approval failed. Role HOD required by backend.');
    }
  };

  const handleReject = async (userId: string) => {
    Alert.alert(
      'Confirm Rejection',
      'Are you sure you want to reject this faculty registration?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionError(null);
              await superAdminService.rejectFaculty(userId, 'Administrative rejection');
              setStaffList((prev) =>
                prev.map((u) => (u.id === userId ? { ...u, membershipStatus: 'REJECTED' } : u))
              );
              if (selectedUser?.id === userId) {
                setSelectedUser((prev) => (prev ? { ...prev, membershipStatus: 'REJECTED' } : null));
              }
            } catch (e: any) {
              setActionError(e.message || 'Rejection failed. Role HOD required by backend.');
            }
          },
        },
      ]
    );
  };

  const handleSwitchSession = async (user: User) => {
    try {
      await switchUser(user.staffId);
    } catch (e: any) {
      setActionError(e.message || 'Failed to switch session');
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {actionError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{actionError}</Text>
        </View>
      ) : null}

      {/* Top Filter & Action Bar */}
      <View style={styles.topBar}>
        {/* Main Tab Toggle: Students vs Faculty */}
        <View style={styles.tabToggleGroup}>
          <TouchableOpacity
            style={[styles.tabToggleBtn, mainTab === 'Students' && styles.tabToggleBtnActive]}
            onPress={() => setMainTab('Students')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabToggleText, mainTab === 'Students' && styles.tabToggleTextActive]}>
              Students
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabToggleBtn, mainTab === 'Faculty' && styles.tabToggleBtnActive]}
            onPress={() => setMainTab('Faculty')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabToggleText, mainTab === 'Faculty' && styles.tabToggleTextActive]}>
              Faculty
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder={mainTab === 'Faculty' ? 'Search name or staff ID' : 'Search student name or reg no.'}
            placeholderTextColor={SuperAdminTheme.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Department Filter Dropdown Button */}
        <TouchableOpacity
          style={styles.deptBtn}
          onPress={() => {
            const list = ['ALL', 'CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL'];
            const curIdx = list.indexOf(selectedDeptCode);
            setSelectedDeptCode(list[(curIdx + 1) % list.length]);
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.deptBtnText}>
            {selectedDeptCode === 'ALL' ? 'Department' : selectedDeptCode}
          </Text>
        </TouchableOpacity>

        {/* Add Faculty Button */}
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setShowAddModal(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.addBtnText}>Add faculty</Text>
        </TouchableOpacity>
      </View>

      {/* Role Filter Pills (When Faculty selected) */}
      {mainTab === 'Faculty' && (
        <View style={styles.rolePillsRow}>
          {(['ALL', 'PRINCIPAL', 'HOD', 'CC', 'FACULTY', 'PENDING', 'REJECTED'] as RoleFilter[]).map(
            (rf) => {
              const isActive = roleFilter === rf;
              return (
                <TouchableOpacity
                  key={rf}
                  style={[styles.rolePill, isActive && styles.rolePillActive]}
                  onPress={() => setRoleFilter(rf)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.rolePillText, isActive && styles.rolePillTextActive]}>
                    {rf}
                  </Text>
                </TouchableOpacity>
              );
            }
          )}
        </View>
      )}

      {/* Main Content Row: Table + Side Panel */}
      <View style={styles.contentRow}>
        {/* Table Card */}
        <View style={[styles.tableCard, selectedUser ? styles.tableCardWithPanel : styles.tableCardFull]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: 620 }}>
            <View style={{ flex: 1 }}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.tableHeadCol, { width: 110 }]}>Staff ID</Text>
                <Text style={[styles.tableHeadCol, { flex: 1.6, minWidth: 160 }]}>Name</Text>
                <Text style={[styles.tableHeadCol, { width: 90 }]}>Dept</Text>
                <Text style={[styles.tableHeadCol, { width: 110 }]}>Role</Text>
                <Text style={[styles.tableHeadCol, { width: 90 }]}>Status</Text>
                <Text style={[styles.tableHeadCol, { width: 60, textAlign: 'right' }]}>Action</Text>
              </View>

              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color={SuperAdminTheme.sidebarGreen} />
                </View>
              ) : staffList.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>Nothing here yet</Text>
                </View>
              ) : (
                staffList.map((user) => {
                  const isSelected = selectedUser?.id === user.id;

                  // Role tag styling
                  let roleBg = '#F3EFE6';
                  let roleColor = SuperAdminTheme.ink;
                  let roleText = user.role;

                  if (user.membershipStatus === 'PENDING') {
                    roleBg = '#EDE6F6';
                    roleColor = '#5B3B8C';
                    roleText = 'PENDING' as any;
                  } else if (user.membershipStatus === 'REJECTED') {
                    roleBg = '#F9DFDC';
                    roleColor = '#9E2A2B';
                    roleText = 'REJECTED' as any;
                  } else if (user.isCC) {
                    roleBg = '#D8ECE4';
                    roleColor = '#16533D';
                    roleText = 'CC' as any;
                  } else if (user.role === 'HOD') {
                    roleBg = '#FCE9C8';
                    roleColor = '#8D5B00';
                  }

                  const statusText =
                    user.membershipStatus === 'PENDING'
                      ? 'Waiting'
                      : user.membershipStatus === 'REJECTED'
                      ? 'Closed'
                      : 'Active';

                  const deptText = getDeptCode(user);

                  return (
                    <TouchableOpacity
                      key={user.id}
                      style={[styles.tableRow, isSelected && styles.tableRowSelected]}
                      onPress={() => setSelectedUser(user)}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.tableCol, { width: 110 }]}>{user.staffId || 'EMP1042'}</Text>
                      <Text style={[styles.tableColName, { flex: 1.6, minWidth: 160 }]} numberOfLines={1}>
                        {user.fullName}
                      </Text>
                      <Text style={[styles.tableCol, { width: 90 }]} numberOfLines={1}>
                        {deptText}
                      </Text>
                      <View style={{ width: 110 }}>
                        <View style={[styles.roleTag, { backgroundColor: roleBg }]}>
                          <Text style={[styles.roleTagText, { color: roleColor }]}>{roleText}</Text>
                        </View>
                      </View>
                      <Text style={[styles.tableCol, { width: 90 }]}>{statusText}</Text>
                      <View style={{ width: 60, alignItems: 'flex-end' }}>
                        <TouchableOpacity
                          style={styles.viewActionBtn}
                          onPress={() => setSelectedUser(user)}
                        >
                          <Text style={styles.viewLinkText}>View</Text>
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          </ScrollView>
        </View>

        {/* Selected Faculty Side Panel */}
        {selectedUser && (
          <View style={styles.sidePanel}>
            <Text style={styles.panelName}>{selectedUser.fullName}</Text>
            <Text style={styles.panelSubtitle}>
              {selectedUser.membershipStatus === 'PENDING'
                ? 'Account waiting for approval'
                : 'Faculty account details'}
            </Text>

            <View style={styles.panelBadgeRow}>
              <View
                style={[
                  styles.roleTag,
                  {
                    backgroundColor:
                      selectedUser.membershipStatus === 'PENDING'
                        ? '#EDE6F6'
                        : selectedUser.membershipStatus === 'REJECTED'
                        ? '#F9DFDC'
                        : '#D8ECE4',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.roleTagText,
                    {
                      color:
                        selectedUser.membershipStatus === 'PENDING'
                          ? '#5B3B8C'
                          : selectedUser.membershipStatus === 'REJECTED'
                          ? '#9E2A2B'
                          : '#16533D',
                    },
                  ]}
                >
                  {selectedUser.membershipStatus === 'PENDING'
                    ? 'PENDING'
                    : selectedUser.membershipStatus === 'REJECTED'
                    ? 'REJECTED'
                    : selectedUser.role}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Staff ID</Text>
              <Text style={styles.detailValue}>{selectedUser.staffId || 'EMP4410'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Department</Text>
              <Text style={styles.detailValue}>
                {selectedUser.departmentName || selectedUser.departmentId?.replace('dept-', '').toUpperCase() || 'ECE'}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Requested</Text>
              <Text style={styles.detailValue}>Today, 09:40</Text>
            </View>

            {/* Approve / Reject Actions (with HOD 403 gap tooltip support) */}
            <View style={styles.approvalActionsRow}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <DisabledTooltipButton
                  label="Approve"
                  variant="primary"
                  tooltipText="Not available for this account yet"
                  disabled={true}
                  onPress={() => handleApprove(selectedUser.id)}
                  style={{ width: '100%' }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <DisabledTooltipButton
                  label="Reject"
                  variant="danger"
                  tooltipText="Not available for this account yet"
                  disabled={true}
                  onPress={() => handleReject(selectedUser.id)}
                  style={{ width: '100%' }}
                />
              </View>
            </View>

            {/* Impersonation / Switch session button */}
            <TouchableOpacity
              style={styles.switchSessionBtn}
              onPress={() => handleSwitchSession(selectedUser)}
              activeOpacity={0.8}
            >
              <Text style={styles.switchSessionBtnText}>Switch session to this account</Text>
            </TouchableOpacity>
          </View>
        )}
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
  errorBanner: {
    backgroundColor: '#FDE8E4',
    borderColor: SuperAdminTheme.brick,
    borderWidth: 1,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorBannerText: {
    color: SuperAdminTheme.brick,
    fontSize: 13,
    fontFamily: SuperAdminTheme.fontBody,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  tabToggleGroup: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 8,
    overflow: 'hidden',
    height: 44,
  },
  tabToggleBtn: {
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
  },
  tabToggleBtnActive: {
    backgroundColor: SuperAdminTheme.sidebarGreen,
  },
  tabToggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tabToggleTextActive: {
    color: '#FFFFFF',
  },
  searchContainer: {
    flex: 1,
    minWidth: 260,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 8,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  searchInput: {
    fontSize: 14,
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  deptBtn: {
    height: 44,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deptBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  addBtn: {
    height: 44,
    paddingHorizontal: 20,
    backgroundColor: SuperAdminTheme.marigold,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  rolePillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  rolePill: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rolePillActive: {
    backgroundColor: SuperAdminTheme.sidebarGreen,
    borderColor: SuperAdminTheme.sidebarGreen,
  },
  rolePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  rolePillTextActive: {
    color: '#FFFFFF',
  },
  contentRow: {
    flexDirection: 'row',
    gap: 20,
    alignItems: 'flex-start',
  },
  tableCard: {
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 24,
  },
  tableCardFull: {
    flex: 1,
  },
  tableCardWithPanel: {
    flex: 2.2,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: SuperAdminTheme.border,
  },
  tableHeadCol: {
    fontSize: 13,
    fontWeight: '500',
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: SuperAdminTheme.sand,
  },
  tableRowSelected: {
    backgroundColor: '#F9F6F0',
    borderRadius: 8,
  },
  tableCol: {
    fontSize: 14,
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tableColName: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  viewActionBtn: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 4,
  },
  viewLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.successGreen,
    fontFamily: SuperAdminTheme.fontBody,
  },
  roleTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  roleTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sidePanel: {
    flex: 1,
    minWidth: 280,
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 24,
  },
  panelName: {
    fontSize: 22,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
  },
  panelSubtitle: {
    fontSize: 12,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 4,
    marginBottom: 12,
  },
  panelBadgeRow: {
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#EFEBE3',
  },
  detailLabel: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  approvalActionsRow: {
    flexDirection: 'row',
    marginTop: 20,
    marginBottom: 12,
  },
  switchSessionBtn: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchSessionBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  loadingContainer: {
    paddingVertical: 36,
    alignItems: 'center',
  },
  emptyContainer: {
    paddingVertical: 36,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
});
