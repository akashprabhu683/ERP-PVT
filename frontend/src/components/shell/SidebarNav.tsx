import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius, RowHeight } from '../../theme/colors';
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

  const initials = currentUser?.fullName
    ? currentUser.fullName
        .replace('Dr. ', '')
        .replace('Prof. ', '')
        .slice(0, 2)
        .toUpperCase()
    : 'U';

  return (
    <View style={styles.sidebar}>
      {/* Brand Header */}
      <View style={styles.brand}>
        <View style={styles.logoBox}>
          <Ionicons name="school" size={18} color={Colors.primary} />
        </View>
        <View>
          <Text style={styles.brandTitle}>CAMPUS ERP</Text>
          <Text style={styles.brandSubtitle}>Academic Portal</Text>
        </View>
      </View>

      {/* User Identity Card */}
      <TouchableOpacity
        style={styles.userCard}
        onPress={onOpenProfileMenu}
        activeOpacity={0.8}
      >
        <View style={styles.userAvatar}>
          <Text style={styles.userInitials}>{initials}</Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName} numberOfLines={1}>
            {currentUser?.fullName}
          </Text>
          <Text style={styles.userRoleText} numberOfLines={1}>
            {getRoleLabel()}
          </Text>
        </View>
        <Ionicons name="ellipsis-vertical" size={14} color={Colors.textMuted} />
      </TouchableOpacity>

      {/* CC Active Assignment indicator */}
      {isCC && (
        <View style={styles.roleBanner}>
          <Ionicons name="ribbon" size={12} color={Colors.present} />
          <Text style={[styles.roleBannerText, { color: Colors.present }]}>
            Active CC: {currentUser?.ccClassId || 'CSE III-A'}
          </Text>
        </View>
      )}

      {/* Principal Read-Only indicator */}
      {isPrincipal && (
        <View style={styles.roleBanner}>
          <Ionicons name="eye-outline" size={12} color={Colors.primary} />
          <Text style={[styles.roleBannerText, { color: Colors.primary }]}>
            Institutional Oversight
          </Text>
        </View>
      )}

      {/* Navigation Items */}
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
              activeOpacity={0.75}
            >
              {/* Active accent bar */}
              {isActive && <View style={styles.activeBar} />}

              <View style={styles.navItemLeft}>
                <Ionicons
                  name={icon as any}
                  size={17}
                  color={isActive ? Colors.primary : Colors.textMuted}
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

      {/* Footer Actions */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.footerBtn}
          onPress={onOpenProfileMenu}
          activeOpacity={0.75}
        >
          <Ionicons name="swap-horizontal" size={15} color={Colors.primary} />
          <Text style={styles.footerBtnText}>Switch Role / Account</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={async () => await logout()}
          activeOpacity={0.75}
        >
          <Ionicons name="log-out-outline" size={15} color={Colors.absent} />
          <Text style={styles.logoutBtnText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    width: RowHeight.sidebar,
    backgroundColor: Colors.surface,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    flexDirection: 'column',
    height: '100%',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
    height: RowHeight.header,
  },
  logoBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: Typography.sm,
    fontWeight: Typography.extrabold,
    color: Colors.text,
    letterSpacing: 0.8,
  },
  brandSubtitle: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    fontWeight: Typography.medium,
    letterSpacing: 0.1,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
    padding: Spacing.sm + 2,
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  userInitials: {
    fontSize: Typography.sm,
    fontWeight: Typography.bold,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: Colors.text,
  },
  userRoleText: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    marginTop: 1,
    fontWeight: Typography.medium,
  },
  roleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 5,
  },
  roleBannerText: {
    fontSize: Typography.xs,
    fontWeight: Typography.semibold,
    letterSpacing: 0.1,
  },
  navScroll: {
    flex: 1,
    paddingHorizontal: Spacing.sm,
  },
  sectionHeader: {
    fontSize: Typography.xs - 1,
    fontWeight: Typography.extrabold,
    color: Colors.textMuted,
    letterSpacing: 1.2,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    marginBottom: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  navItemActive: {
    backgroundColor: Colors.primarySoft,
  },
  activeBar: {
    position: 'absolute',
    left: 0,
    top: 6,
    bottom: 6,
    width: 3,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
  },
  navItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  navIcon: {
    marginRight: Spacing.sm,
    marginLeft: 8,
  },
  navLabel: {
    fontSize: Typography.sm,
    fontWeight: Typography.medium,
    color: Colors.textMuted,
  },
  navLabelActive: {
    color: Colors.primary,
    fontWeight: Typography.semibold,
  },
  readOnlyPill: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  readOnlyPillText: {
    fontSize: 8,
    fontWeight: Typography.extrabold,
    color: Colors.textMuted,
    letterSpacing: 0.3,
  },
  footer: {
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.xs,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    gap: Spacing.xs,
  },
  footerBtnText: {
    fontSize: Typography.sm,
    fontWeight: Typography.medium,
    color: Colors.primary,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    backgroundColor: Colors.absentSoft,
    gap: Spacing.xs,
  },
  logoutBtnText: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: Colors.absent,
  },
});
