import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../common/Badge';
import { INITIAL_MOCK_USERS } from '../../mock/users';
import { isActiveClassCoordinator } from '../../utils/permissions';

interface ProfileMenuModalProps {
  visible: boolean;
  onClose: () => void;
  onNavigateToProfile?: () => void;
}

export const ProfileMenuModal: React.FC<ProfileMenuModalProps> = ({
  visible,
  onClose,
  onNavigateToProfile,
}) => {
  const { currentUser, switchUser, logout } = useAuth();
  const [showSwitcher, setShowSwitcher] = useState(false);

  if (!currentUser) return null;

  const isCC = isActiveClassCoordinator(currentUser);
  const isPrincipal = currentUser.role === 'PRINCIPAL';

  const getRoleBadge = () => {
    if (currentUser.role === 'SUPERADMIN') {
      return <Badge label="SUPER ADMINISTRATOR" variant="purple" size="sm" />;
    }
    if (currentUser.role === 'PRINCIPAL') {
      return <Badge label="PRINCIPAL • READ-ONLY" variant="primary" size="sm" />;
    }
    if (currentUser.role === 'HOD') {
      return <Badge label={`HOD • ${currentUser.departmentId === 'dept-cse' ? 'CSE' : currentUser.departmentName}`} variant="purple" size="sm" />;
    }
    if (isCC) {
      return <Badge label={`CC • ${currentUser.ccClassId || 'CSE III-A'}`} variant="success" size="sm" />;
    }
    return <Badge label="FACULTY" variant="info" size="sm" />;
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Campus ERP?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          onClose();
          await logout();
        },
      },
    ]);
  };

  const handleSelectUser = async (staffId: string) => {
    try {
      await switchUser(staffId);
      setShowSwitcher(false);
      onClose();
    } catch (e: any) {
      Alert.alert('Switch Failed', e.message);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.card} onStartShouldSetResponder={() => true}>
          {/* Header */}
          <View style={styles.cardHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarInitials}>
                {currentUser.fullName
                  .replace('Dr. ', '')
                  .replace('Prof. ', '')
                  .slice(0, 2)
                  .toUpperCase()}
              </Text>
            </View>
            <View style={styles.headerInfo}>
              <Text style={styles.name} numberOfLines={1}>{currentUser.fullName}</Text>
              <Text style={styles.designation} numberOfLines={1}>{currentUser.designation}</Text>
              <View style={styles.badgeWrapper}>{getRoleBadge()}</View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Institutional Context */}
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Ionicons name="card-outline" size={16} color={Colors.textMuted} />
              <Text style={styles.infoLabel}>Staff ID:</Text>
              <Text style={styles.infoValue}>{currentUser.staffId}</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="business-outline" size={16} color={Colors.textMuted} />
              <Text style={styles.infoLabel}>Department:</Text>
              <Text style={styles.infoValue} numberOfLines={1}>{currentUser.departmentName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="mail-outline" size={16} color={Colors.textMuted} />
              <Text style={styles.infoLabel}>Email:</Text>
              <Text style={styles.infoValue} numberOfLines={1}>{currentUser.email}</Text>
            </View>
            {isCC && (
              <View style={[styles.infoRow, styles.ccHighlight]}>
                <Ionicons name="school" size={16} color={Colors.presentDark} />
                <Text style={[styles.infoLabel, { color: Colors.presentDark }]}>CC Assigned:</Text>
                <Text style={[styles.infoValue, { color: Colors.presentDark, fontWeight: '700' }]}>
                  {currentUser.ccClassId || 'CSE III-A'}
                </Text>
              </View>
            )}
            {isPrincipal && (
              <View style={[styles.infoRow, styles.principalHighlight]}>
                <Ionicons name="eye-outline" size={16} color={Colors.primary} />
                <Text style={[styles.infoLabel, { color: Colors.primary }]}>Mode:</Text>
                <Text style={[styles.infoValue, { color: Colors.primary, fontWeight: '700' }]}>
                  Read-Only Oversight
                </Text>
              </View>
            )}
          </View>

          {/* Quick Switcher Expander */}
          {showSwitcher ? (
            <View style={styles.switcherBox}>
              <View style={styles.switcherHeader}>
                <Text style={styles.switcherTitle}>Test Another Role / Identity:</Text>
                <TouchableOpacity onPress={() => setShowSwitcher(false)}>
                  <Text style={styles.switcherCloseText}>Hide</Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.switcherList} nestedScrollEnabled>
                {INITIAL_MOCK_USERS.filter((u) => u.membershipStatus === 'APPROVED').map((u, idx) => {
                  const isActive = u.staffId === currentUser.staffId;
                  return (
                    <TouchableOpacity
                      key={`${u.staffId || u.id}-${idx}`}
                      style={[styles.switchItem, isActive && styles.switchItemActive]}
                      onPress={() => handleSelectUser(u.staffId)}
                    >
                      <View>
                        <Text style={[styles.switchName, isActive && styles.switchNameActive]}>
                          {u.fullName}
                        </Text>
                        <Text style={styles.switchRole}>
                          {u.role === 'SUPERADMIN' ? '⚡ Super Admin' : u.role === 'PRINCIPAL' ? '👑 Principal' : u.role === 'HOD' ? '👔 HOD' : u.isCC ? '🎓 CC' : '🧑‍🏫 Faculty'} • {u.staffId}
                        </Text>
                      </View>
                      {isActive && <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.switchToggleBtn}
              onPress={() => setShowSwitcher(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="swap-horizontal" size={16} color={Colors.primary} />
              <Text style={styles.switchToggleText}>Switch Role / Account Demo</Text>
            </TouchableOpacity>
          )}

          {/* Action Buttons */}
          <View style={styles.footerActions}>
            {onNavigateToProfile && (
              <TouchableOpacity
                style={styles.fullProfileBtn}
                onPress={() => {
                  onClose();
                  onNavigateToProfile();
                }}
                activeOpacity={0.7}
              >
                <Ionicons name="person-circle-outline" size={18} color={Colors.text} />
                <Text style={styles.fullProfileText}>Full Profile & Device Settings</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.7}>
              <Ionicons name="log-out-outline" size={18} color={Colors.absent} />
              <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primarySoft,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
  },
  headerInfo: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  designation: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  badgeWrapper: {
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: Colors.surfaceSubtle,
  },
  infoSection: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginLeft: 8,
    width: 85,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  ccHighlight: {
    backgroundColor: Colors.presentSoft,
    padding: 6,
    borderRadius: 8,
    marginTop: 4,
  },
  principalHighlight: {
    backgroundColor: Colors.primarySoft,
    padding: 6,
    borderRadius: 8,
    marginTop: 4,
  },
  switchToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    marginTop: 12,
    gap: 6,
  },
  switchToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  switcherBox: {
    marginTop: 12,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  switcherHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  switcherTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
  },
  switcherCloseText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  switcherList: {
    maxHeight: 140,
  },
  switchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
    backgroundColor: Colors.surface,
  },
  switchItemActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.border,
    borderWidth: 1,
  },
  switchName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  switchNameActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  switchRole: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  footerActions: {
    marginTop: 14,
    gap: 8,
  },
  fullProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    gap: 8,
  },
  fullProfileText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: Colors.absentSoft,
    borderRadius: 10,
    gap: 8,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.absent,
  },
});
