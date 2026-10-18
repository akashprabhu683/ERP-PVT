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

  const isSuperAdmin = currentUser?.role === 'SUPERADMIN';

  const getRoleLabel = () => {
    if (!currentUser) return '';
    if (isSuperAdmin) return 'Super Administrator';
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
    : isSuperAdmin ? 'SA' : 'U';

  return (
    <View style={[styles.sidebar, isSuperAdmin && styles.sidebarAdmin]}>
      {/* Brand Header */}
      <View style={[styles.brand, isSuperAdmin && styles.brandAdmin]}>
        <View style={[styles.logoBox, isSuperAdmin && styles.logoBoxAdmin]}>
          <Ionicons
            name={isSuperAdmin ? 'shield-checkmark' : 'school'}
            size={18}
            color={isSuperAdmin ? '#132B23' : Colors.primary}
          />
        </View>
        <View>
          <Text style={[styles.brandTitle, isSuperAdmin && styles.brandTitleAdmin]}>CAMPUS ERP</Text>
          <Text style={[styles.brandSubtitle, isSuperAdmin && styles.brandSubtitleAdmin]}>
            {isSuperAdmin ? 'Admin Portal' : 'Academic Portal'}
          </Text>
        </View>
      </View>

      {/* User Identity Card */}
      <TouchableOpacity
        style={[styles.userCard, isSuperAdmin && styles.userCardAdmin]}
        onPress={onOpenProfileMenu}
        activeOpacity={0.8}
      >
        <View style={[styles.userAvatar, isSuperAdmin && styles.userAvatarAdmin]}>
          <Text style={[styles.userInitials, isSuperAdmin && styles.userInitialsAdmin]}>{initials}</Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={[styles.userName, isSuperAdmin && styles.userNameAdmin]} numberOfLines={1}>
            {currentUser?.fullName || (isSuperAdmin ? 'Super Administrator' : 'Staff Member')}
          </Text>
          <Text style={[styles.userRoleText, isSuperAdmin && styles.userRoleTextAdmin]} numberOfLines={1}>
            {getRoleLabel()}
          </Text>
        </View>
        <Ionicons name="ellipsis-vertical" size={14} color={isSuperAdmin ? '#8EA89F' : Colors.textMuted} />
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
        {navItems.map((item, index) => {
          const isActive = activeScreen === item.id;
          const icon = isActive ? item.activeIconName : item.iconName;

          // Categorized logical section headers for Super Admin
          let groupHeader: string | null = null;
          if (isSuperAdmin) {
            if (item.id === 'SuperAdminDashboard') groupHeader = 'OVERVIEW';
            else if (item.id === 'SuperAdminStudents') groupHeader = 'ACADEMICS';
            else if (item.id === 'SuperAdminStaff') groupHeader = 'PEOPLE';
            else if (item.id === 'SuperAdminTransfers') groupHeader = 'OPERATIONS';
            else if (item.id === 'SuperAdminStorage') groupHeader = 'AUDIT & SETTINGS';
          } else if (index === 0) {
            groupHeader = 'NAVIGATION';
          }

          return (
            <React.Fragment key={item.id}>
              {groupHeader ? (
                <Text style={[styles.sectionHeader, isSuperAdmin && styles.sectionHeaderAdmin]}>
                  {groupHeader}
                </Text>
              ) : null}
              <TouchableOpacity
                style={[
                  styles.navItem,
                  isActive && (isSuperAdmin ? styles.navItemAdminActive : styles.navItemActive),
                ]}
                onPress={() => onSelectScreen(item.id)}
                activeOpacity={0.75}
              >
              {/* Active accent bar */}
              {isActive && (
                <View
                  style={[
                    styles.activeBar,
                    isSuperAdmin && { backgroundColor: Colors.amber },
                  ]}
                />
              )}

              <View style={styles.navItemLeft}>
                <Ionicons
                  name={icon as any}
                  size={17}
                  color={
                    isActive
                      ? isSuperAdmin
                        ? Colors.amber
                        : Colors.primary
                      : isSuperAdmin
                      ? '#9EB5AC'
                      : Colors.textMuted
                  }
                  style={styles.navIcon}
                />
                <Text
                  style={[
                    styles.navLabel,
                    isSuperAdmin && styles.navLabelAdmin,
                    isActive && (isSuperAdmin ? styles.navLabelAdminActive : styles.navLabelActive),
                  ]}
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
          </React.Fragment>
        );
      })}
      </ScrollView>

      {/* Footer Actions */}
      <View style={[styles.footer, isSuperAdmin && styles.footerAdmin]}>
        <TouchableOpacity
          style={[styles.footerBtn, isSuperAdmin && styles.footerBtnAdmin]}
          onPress={onOpenProfileMenu}
          activeOpacity={0.75}
        >
          <Ionicons
            name="swap-horizontal"
            size={15}
            color={isSuperAdmin ? '#EAA338' : Colors.primary}
          />
          <Text style={[styles.footerBtnText, isSuperAdmin && styles.footerBtnTextAdmin]}>
            Switch Role / Account
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.logoutBtn, isSuperAdmin && styles.logoutBtnAdmin]}
          onPress={async () => await logout()}
          activeOpacity={0.75}
        >
          <Ionicons name="log-out-outline" size={15} color={isSuperAdmin ? '#FCA5A5' : Colors.absent} />
          <Text style={[styles.logoutBtnText, isSuperAdmin && styles.logoutBtnTextAdmin]}>Sign Out</Text>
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
  // ── SuperAdmin Dark Pine Green Theme (UI design/Admin) ──
  sidebarAdmin: {
    backgroundColor: '#132B23',
    borderRightColor: '#1A382E',
  },
  brandAdmin: {
    borderBottomColor: '#1A382E',
  },
  logoBoxAdmin: {
    backgroundColor: '#EAA338',
    borderColor: '#F3B556',
    borderRadius: Radius.sm,
  },
  brandTitleAdmin: {
    color: '#FFFFFF',
    fontFamily: Typography.fontFamilySerif,
    letterSpacing: 0.5,
  },
  brandSubtitleAdmin: {
    color: '#8EA89F',
  },
  userCardAdmin: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  userAvatarAdmin: {
    backgroundColor: '#EAA338',
    borderColor: '#F3B556',
  },
  userInitialsAdmin: {
    color: '#132B23',
    fontWeight: Typography.bold,
  },
  userNameAdmin: {
    color: '#FFFFFF',
  },
  userRoleTextAdmin: {
    color: '#8EA89F',
  },
  sectionHeaderAdmin: {
    color: '#658679',
    letterSpacing: 1.5,
  },
  navItemAdminActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(234, 163, 56, 0.25)',
  },
  navLabelAdmin: {
    color: '#9EB5AC',
  },
  navLabelAdminActive: {
    color: '#EAA338',
    fontWeight: Typography.bold,
  },
  footerAdmin: {
    borderTopColor: '#1A382E',
  },
  footerBtnAdmin: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  footerBtnTextAdmin: {
    color: '#EAA338',
  },
  logoutBtnAdmin: {
    backgroundColor: 'rgba(158, 42, 43, 0.25)',
    borderColor: 'rgba(158, 42, 43, 0.45)',
  },
  logoutBtnTextAdmin: {
    color: '#FCA5A5',
  },
});
