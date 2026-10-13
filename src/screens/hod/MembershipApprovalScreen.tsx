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
  TextInput,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/shell/EmptyState';
import { User } from '../../types/auth';
import { mockHODService } from '../../services/mock/mockHODService';
import { mockAuthService } from '../../services/mock/mockAuthService';

export const MembershipApprovalScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const departmentId = currentUser?.departmentId || 'dept-cse';
  const hodStaffId = currentUser?.staffId || 'HOD001';
  const hodName = currentUser?.fullName || 'Dr. K. Meenakshi';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingUsers, setPendingUsers] = useState<User[]>([]);

  // Reject Modal
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionInProgress, setActionInProgress] = useState(false);

  const loadPending = useCallback(async () => {
    try {
      const users = await mockHODService.getPendingMemberships(departmentId);
      setPendingUsers(users);
    } catch (e) {
      console.error('Failed to load pending users', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [departmentId]);

  useEffect(() => {
    loadPending();
    const unsubHOD = mockHODService.subscribe(() => {
      loadPending();
    });
    const unsubAuth = mockAuthService.subscribe(() => {
      loadPending();
    });
    return () => {
      unsubHOD();
      unsubAuth();
    };
  }, [loadPending]);

  const onRefresh = () => {
    setRefreshing(true);
    loadPending();
  };

  const handleApprove = (user: User) => {
    Alert.alert(
      'Approve Department Access',
      `Grant full departmental teaching access to ${user.fullName} (${user.staffId}) for ${user.departmentName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve Membership',
          style: 'default',
          onPress: async () => {
            try {
              setActionInProgress(true);
              await mockHODService.approveMembership(user.id, hodStaffId, hodName);
              Alert.alert('Approved', `${user.fullName} has been granted verified faculty credentials.`);
              loadPending();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Approval failed.');
            } finally {
              setActionInProgress(false);
            }
          },
        },
      ]
    );
  };

  const openReject = (user: User) => {
    setSelectedUser(user);
    setRejectReason('');
    setRejectModalVisible(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectReason.trim()) {
      Alert.alert('Validation Error', 'A rejection reason is required.');
      return;
    }
    if (!selectedUser) return;

    try {
      setActionInProgress(true);
      await mockHODService.rejectMembership(selectedUser.id, rejectReason.trim(), hodStaffId, hodName);
      setRejectModalVisible(false);
      Alert.alert('Rejected', `Registration request from ${selectedUser.fullName} was rejected.`);
      loadPending();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Rejection failed.');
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
      <View style={styles.header}>
        <Text style={styles.title}>Faculty Membership Requests</Text>
        <Text style={styles.subtitle}>
          Verify staff credentials and approve departmental operational access
        </Text>
      </View>

      <View style={styles.directOnboardNotice}>
        <Ionicons name="information-circle-outline" size={18} color={Colors.primary} />
        <Text style={styles.directOnboardText}>
          As Department HOD, you also have permission to directly register & activate faculty under <Text style={{ fontWeight: '700', color: Colors.primaryDark }}>Department Staff</Text> without waiting for requests.
        </Text>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching pending registrations...</Text>
        </View>
      ) : pendingUsers.length === 0 ? (
        <EmptyState
          icon="shield-checkmark-outline"
          iconColor={Colors.presentDark}
          title="No Pending Registrations"
          description="All faculty members claiming affiliation with this department have been verified and processed."
          badgeLabel="ROSTER VERIFIED"
        />
      ) : (
        <View style={styles.list}>
          {pendingUsers.map((user, idx) => (
            <View key={`${user.id || user.staffId || 'pending'}-${idx}`} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.nameRow}>
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>{user.fullName.charAt(0)}</Text>
                  </View>
                  <View>
                    <Text style={styles.userName}>{user.fullName}</Text>
                    <Text style={styles.userRoleText}>{user.designation} • {user.qualification}</Text>
                  </View>
                </View>
                <Badge label="PENDING VERIFICATION" variant="warning" size="sm" />
              </View>

              <View style={styles.infoGrid}>
                <View style={styles.infoCol}>
                  <Text style={styles.infoLabel}>Staff Employee ID:</Text>
                  <Text style={styles.infoVal}>{user.staffId}</Text>
                </View>
                <View style={styles.infoCol}>
                  <Text style={styles.infoLabel}>Claimed Department:</Text>
                  <Text style={styles.infoVal}>{user.departmentName}</Text>
                </View>
                <View style={styles.infoCol}>
                  <Text style={styles.infoLabel}>Email:</Text>
                  <Text style={styles.infoVal}>{user.email}</Text>
                </View>
                <View style={styles.infoCol}>
                  <Text style={styles.infoLabel}>Phone:</Text>
                  <Text style={styles.infoVal}>{user.phone}</Text>
                </View>
              </View>

              <View style={styles.noticeBox}>
                <Ionicons name="information-circle-outline" size={15} color={Colors.primaryDark} />
                <Text style={styles.noticeText}>
                  Operational access to roll call recording & departmental records remains blocked until approved.
                </Text>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.approveBtn}
                  onPress={() => handleApprove(user)}
                  activeOpacity={0.8}
                  disabled={actionInProgress}
                >
                  <Ionicons name="checkmark-circle" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
                  <Text style={styles.approveBtnText}>Approve Membership</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.rejectBtn}
                  onPress={() => openReject(user)}
                  activeOpacity={0.8}
                  disabled={actionInProgress}
                >
                  <Ionicons name="close-circle" size={16} color={Colors.absentDark} style={{ marginRight: 4 }} />
                  <Text style={styles.rejectBtnText}>Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Reject Modal */}
      <Modal visible={rejectModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: Colors.absentDark }]}>Reject Registration</Text>
                <Text style={styles.modalSub}>{selectedUser?.fullName} ({selectedUser?.staffId})</Text>
              </View>
              <TouchableOpacity onPress={() => setRejectModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>
              Rejection Reason <Text style={{ color: Colors.absentDark }}>*</Text>
            </Text>
            <TextInput
              style={styles.textArea}
              placeholder="e.g. Invalid employee ID, not listed in registrar's appointment list, etc."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
              value={rejectReason}
              onChangeText={setRejectReason}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setRejectModalVisible(false)}
                disabled={actionInProgress}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalConfirmRejectBtn, !rejectReason.trim() && { opacity: 0.5 }]}
                onPress={handleConfirmReject}
                disabled={!rejectReason.trim() || actionInProgress}
              >
                <Text style={styles.modalConfirmRejectBtnText}>
                  {actionInProgress ? 'Processing...' : 'Confirm Rejection'}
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
    marginBottom: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  userRoleText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    backgroundColor: Colors.surfaceSubtle,
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
  },
  infoCol: {
    minWidth: 160,
    flex: 1,
  },
  infoLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  infoVal: {
    fontSize: 12,
    color: Colors.text,
    fontWeight: '700',
    marginTop: 2,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primarySoft,
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  noticeText: {
    fontSize: 11,
    color: Colors.primaryDark,
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  approveBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.presentDark,
    paddingVertical: 10,
    borderRadius: 8,
  },
  approveBtnText: {
    color: Colors.textInverse,
    fontSize: 13,
    fontWeight: '700',
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    paddingVertical: 10,
    borderRadius: 8,
  },
  rejectBtnText: {
    color: Colors.absentDark,
    fontSize: 13,
    fontWeight: '700',
  },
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
    marginBottom: 14,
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
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  textArea: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: Colors.text,
    backgroundColor: Colors.surfaceSubtle,
    textAlignVertical: 'top',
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
  modalConfirmRejectBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.absentDark,
    alignItems: 'center',
  },
  modalConfirmRejectBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  directOnboardNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  directOnboardText: {
    flex: 1,
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
});
