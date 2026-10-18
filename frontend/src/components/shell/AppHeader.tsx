import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, RowHeight, Radius, Typography } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { NotificationBadge } from './NotificationBadge';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onOpenProfileMenu: () => void;
  onOpenNotifications: () => void;
  unreadNotificationsCount?: number;
  onOpenMenu?: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  onOpenProfileMenu,
  onOpenNotifications,
  unreadNotificationsCount = 2,
  onOpenMenu,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 760;
  const { currentUser } = useAuth();

  // Initials helper — unchanged logic
  const initials = currentUser?.fullName
    ? currentUser.fullName
        .replace('Dr. ', '')
        .replace('Prof. ', '')
        .slice(0, 2)
        .toUpperCase()
    : 'U';

  return (
    <View style={styles.header}>
      {/* Left: Menu button on mobile + Screen Title */}
      <View style={styles.left}>
        {!isDesktop && onOpenMenu && (
          <TouchableOpacity
            style={styles.mobileMenuBtn}
            onPress={onOpenMenu}
            activeOpacity={0.75}
            accessibilityLabel="Open navigation menu"
          >
            <Ionicons name="menu" size={22} color={Colors.text} />
          </TouchableOpacity>
        )}
        <View style={styles.titleWrapper}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Right: Bell + Avatar */}
      <View style={styles.right}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={onOpenNotifications}
          activeOpacity={0.75}
        >
          <Ionicons
            name="notifications-outline"
            size={18}
            color={Colors.textSecondary}
          />
          {unreadNotificationsCount > 0 && (
            <View style={styles.badgeWrapper}>
              <NotificationBadge count={unreadNotificationsCount} size="sm" />
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.profileTrigger}
          onPress={onOpenProfileMenu}
          activeOpacity={0.75}
        >
          <View style={styles.avatarMini}>
            <Text style={styles.avatarInitials}>{initials}</Text>
          </View>
          {isDesktop && (
            <Ionicons
              name="chevron-down"
              size={13}
              color={Colors.textMuted}
              style={{ marginLeft: 3 }}
            />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    height: RowHeight.header,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    zIndex: 10,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: Spacing.md,
  },
  mobileMenuBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  titleWrapper: {
    flex: 1,
  },
  title: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  subtitle: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    marginTop: 1,
    fontWeight: Typography.medium,
    letterSpacing: 0.1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeWrapper: {
    position: 'absolute',
    top: -2,
    right: -2,
  },
  profileTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 2,
    borderRadius: Radius.full,
  },
  avatarMini: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});
