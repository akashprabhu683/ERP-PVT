import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Badge } from './Badge';
import { INITIAL_MOCK_USERS } from '../../mock/users';

export const RoleIdentityBar: React.FC = () => {
  const { currentUser, switchUser, logout } = useAuth();
  const [modalVisible, setModalVisible] = useState(false);

  if (!currentUser) return null;

  const getRoleBadge = () => {
    if (currentUser.role === 'PRINCIPAL') {
      return <Badge label="PRINCIPAL" variant="primary" size="sm" />;
    }
    if (currentUser.role === 'HOD') {
      return <Badge label="HOD • CSE" variant="purple" size="sm" />;
    }
    if (currentUser.isCC) {
      return <Badge label={`CC • ${currentUser.ccClassId || 'CSE III-A'}`} variant="success" size="sm" />;
    }
    return <Badge label="FACULTY" variant="info" size="sm" />;
  };

  return (
    <>
      <View style={styles.bar}>
        <View style={styles.left}>
          <View style={styles.avatarMini}>
            <Text style={styles.avatarInitials}>
              {currentUser.fullName
                .replace('Dr. ', '')
                .replace('Prof. ', '')
                .slice(0, 2)
                .toUpperCase()}
            </Text>
          </View>
          <View style={styles.info}>
            <View style={styles.titleRow}>
              <Text style={styles.name} numberOfLines={1}>
                {currentUser.fullName}
              </Text>
              {getRoleBadge()}
            </View>
            <Text style={styles.staffId}>
              {currentUser.staffId} • {currentUser.departmentName}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.switchBtn}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="swap-horizontal" size={14} color={Colors.primary} />
          <Text style={styles.switchBtnText}>Switch</Text>
        </TouchableOpacity>
      </View>

      {/* QUICK ROLE SWITCH MODAL */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Role & Account Switcher</Text>
                <Text style={styles.modalSubtitle}>Quickly test different operational identities</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.userList}>
              {INITIAL_MOCK_USERS.map((user, idx) => {
                const isActive = currentUser.staffId === user.staffId;
                return (
                  <TouchableOpacity
                    key={`${user.staffId || user.id}-${idx}`}
                    style={[styles.userItem, isActive && styles.userItemActive]}
                    onPress={async () => {
                      await switchUser(user.staffId);
                      setModalVisible(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.userIconCircle}>
                      <Ionicons
                        name={
                          user.role === 'PRINCIPAL'
                            ? 'shield-checkmark'
                            : user.role === 'HOD'
                            ? 'business'
                            : user.isCC
                            ? 'clipboard'
                            : 'person'
                        }
                        size={18}
                        color={isActive ? Colors.primary : Colors.textSecondary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.userItemTitleRow}>
                        <Text style={[styles.userName, isActive && styles.userNameActive]}>
                          {user.fullName}
                        </Text>
                        <Badge
                          label={
                            user.membershipStatus === 'PENDING'
                              ? 'PENDING'
                              : user.role === 'PRINCIPAL'
                              ? 'PRINCIPAL'
                              : user.isCC
                              ? 'CC'
                              : user.role
                          }
                          variant={
                            user.membershipStatus === 'PENDING'
                              ? 'warning'
                              : user.role === 'PRINCIPAL'
                              ? 'primary'
                              : user.isCC
                              ? 'success'
                              : 'info'
                          }
                          size="sm"
                        />
                      </View>
                      <Text style={styles.userSub}>
                        Staff ID: {user.staffId} • {user.designation}
                      </Text>
                    </View>
                    {isActive && (
                      <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.logoutBtn}
                onPress={async () => {
                  setModalVisible(false);
                  await logout();
                }}
              >
                <Ionicons name="log-out-outline" size={16} color={Colors.absentDark} />
                <Text style={styles.logoutText}>Log Out from System</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },
  avatarMini: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  avatarInitials: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  info: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  staffId: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 1,
  },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  switchBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    width: '100%',
    maxWidth: 440,
    maxHeight: '80%',
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  userList: {
    maxHeight: 340,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
    gap: 12,
  },
  userItemActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  userIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userItemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  userName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  userNameActive: {
    color: Colors.primary,
  },
  userSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  modalFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: 8,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.absentDark,
  },
});
