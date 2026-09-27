import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { NavItemConfig, ScreenId, isActiveClassCoordinator } from '../../utils/permissions';
import { NotificationBadge } from './NotificationBadge';
import { Badge } from '../common/Badge';

interface SidebarNavProps {
  navItems: NavItemConfig[];
  activeScreen: ScreenId;
  onSelectScreen: (screenId: ScreenId) => void;
  onOpenProfileMenu: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  navItems,
  activeScreen,
  onSelectScreen,
  onOpenProfileMenu,
}) => {
  const { currentUser, logout } = useAuth();
  const isCC = isActiveClassCoordinator(currentUser);
  const isPrincipal = currentUser?.role === 'PRINCIPAL';

  const getRoleLabel = () => {
    if (!currentUser) return '';
    if (isPrincipal) return 'Principal (Read-Only)';
    if (currentUser.role === 'HOD') return 'Head of Department';
    if (isCC) return `Class Coordinator (${currentUser.ccClassId})`;
    return 'Faculty Member';
  };

  return (
    <View style={styles.sidebar}>
      {/* Brand Header */}
      <View style={styles.brand}>
        <View style={styles.logoBox}>
          <Ionicons name="school" size={22} color={Colors.surface} />
        </View>
        <View>
          <Text style={styles.brandTitle}>CAMPUS ERP</Text>
          <Text style={styles.brandSubtitle}>Academic Portal</Text>
        </View>
      </View>

      {/* User Context Card */}
      <TouchableOpacity
        style={styles.userCard}
        onPress={onOpenProfileMenu}
        activeOpacity={0.8}
      >
        <View style={styles.userAvatar}>
          <Text style={styles.userInitials}>
            {currentUser?.fullName
              ? currentUser.fullName
                  .replace('Dr. ', '')
                  .replace('Prof. ', '')
                  .slice(0, 2)
                  .toUpperCase()
              : 'U'}
          </Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName} numberOfLines={1}>
            {currentUser?.fullName}
          </Text>
          <Text style={styles.userRoleText} numberOfLines={1}>
            {getRoleLabel()}
          </Text>
        </View>
        <Ionicons name="ellipsis-vertical" size={16} color={Colors.textMuted} />
      </TouchableOpacity>

      {/* CC Active Assignment Badge if applicable */}
      {isCC && (
        <View style={styles.ccBanner}>
          <Ionicons name="ribbon" size={14} color={Colors.presentDark} />
          <Text style={styles.ccBannerText}>
            Active CC: {currentUser?.ccClassId || 'CSE III-A'}
          </Text>
        </View>
      )}

      {/* Principal Read-Only Indicator */}
      {isPrincipal && (
        <View style={styles.principalBanner}>
          <Ionicons name="eye-outline" size={14} color={Colors.primary} />
          <Text style={styles.principalBannerText}>
            Institutional Oversight
          </Text>
        </View>
      )}

      {/* Navigation Items List */}
      <ScrollView style={styles.navScroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionHeader}>NAVIGATION</Text>
        {navItems.map((item) => {
          const isActive = activeScreen === item.id;
          const icon = isActive ? item.activeIconName : item.iconName;

          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.navItem, isActive && styles.navItemActive]}
              onPress={() => onSelectScreen(item.id)}
              activeOpacity={0.7}
            >
              <View style={styles.navItemLeft}>
                <Ionicons
                  name={icon as any}
                  size={19}
                  color={isActive ? Colors.primary : Colors.textSecondary}
                  style={styles.navIcon}
                />
                <Text
                  style={[styles.navLabel, isActive && styles.navLabelActive]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </View>

              {item.badgeCount && item.badgeCount > 0 ? (
                <NotificationBadge count={item.badgeCount} size="sm" />
              ) : null}

              {item.isReadOnly && (
                <View style={styles.readOnlyPill}>
                  <Text style={styles.readOnlyPillText}>READ</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Sidebar Footer Actions */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.footerBtn}
          onPress={onOpenProfileMenu}
          activeOpacity={0.7}
        >
          <Ionicons name="swap-horizontal" size={16} color={Colors.primary} />
          <Text style={styles.footerBtnText}>Switch Role / Account</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={async () => await logout()}
          activeOpacity={0.7}
        >
          <Ionicons name="log-out-outline" size={16} color={Colors.absent} />
          <Text style={styles.logoutBtnText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    width: 250,
    backgroundColor: Colors.surface,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    flexDirection: 'column',
    height: '100%',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 12,
  },
  logoBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: 0.5,
  },
  brandSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    marginTop: 12,
    marginBottom: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  userInitials: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  userRoleText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  ccBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.presentSoft,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
    borderRadius: 8,
    marginHorizontal: 12,
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  ccBannerText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.presentDark,
  },
  principalBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    borderRadius: 8,
    marginHorizontal: 12,
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  principalBannerText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  navScroll: {
    flex: 1,
    paddingHorizontal: 12,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.8,
    marginTop: 12,
    marginBottom: 6,
    paddingHorizontal: 8,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 4,
  },
  navItemActive: {
    backgroundColor: Colors.primarySoft,
  },
  navItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  navIcon: {
    marginRight: 10,
  },
  navLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  navLabelActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  readOnlyPill: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  readOnlyPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  footer: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 6,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
    gap: 6,
  },
  footerBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.absentSoft,
    gap: 6,
  },
  logoutBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.absent,
  },
});
