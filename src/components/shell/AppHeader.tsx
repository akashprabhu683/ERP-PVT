import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../common/Badge';
import { ConnectionSyncIndicator } from './ConnectionSyncIndicator';
import { NotificationBadge } from './NotificationBadge';
import { isActiveClassCoordinator } from '../../utils/permissions';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onOpenProfileMenu: () => void;
  onOpenNotifications: () => void;
  unreadNotificationsCount?: number;
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  onOpenProfileMenu,
  onOpenNotifications,
  unreadNotificationsCount = 2,
  onToggleSidebar,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const { currentUser } = useAuth();

  const isCC = isActiveClassCoordinator(currentUser);
  const isPrincipal = currentUser?.role === 'PRINCIPAL';

  const getRoleBadge = () => {
    if (!currentUser) return null;
    if (isPrincipal) {
      return <Badge label="PRINCIPAL" variant="primary" size="sm" />;
    }
    if (currentUser.role === 'HOD') {
      return <Badge label={`HOD • ${currentUser.departmentId === 'dept-cse' ? 'CSE' : 'DEPT'}`} variant="purple" size="sm" />;
    }
    if (isCC) {
      return <Badge label={`CC • ${currentUser.ccClassId || 'CSE III-A'}`} variant="success" size="sm" />;
    }
    return <Badge label="FACULTY" variant="info" size="sm" />;
  };

  return (
    <View style={styles.header}>
      {/* Left: Mobile hamburger or brand icon + Screen Title */}
      <View style={styles.left}>
        {!isDesktop && onToggleSidebar ? (
          <TouchableOpacity onPress={onToggleSidebar} style={styles.menuBtn} activeOpacity={0.7}>
            <Ionicons name="menu" size={22} color={Colors.text} />
          </TouchableOpacity>
        ) : null}

        <View style={styles.titleWrapper}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {getRoleBadge()}
          </View>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Right: Sync Indicator, Notifications Bell, Profile Avatar */}
      <View style={styles.right}>
        <ConnectionSyncIndicator compact={!isDesktop} />

        {/* Notifications Bell */}
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={onOpenNotifications}
          activeOpacity={0.7}
        >
          <Ionicons name="notifications-outline" size={20} color={Colors.text} />
          {unreadNotificationsCount > 0 && (
            <View style={styles.badgeWrapper}>
              <NotificationBadge count={unreadNotificationsCount} size="sm" />
            </View>
          )}
        </TouchableOpacity>

        {/* Profile Avatar Trigger */}
        <TouchableOpacity
          style={styles.profileTrigger}
          onPress={onOpenProfileMenu}
          activeOpacity={0.7}
        >
          <View style={styles.avatarMini}>
            <Text style={styles.avatarInitials}>
              {currentUser?.fullName
                ? currentUser.fullName
                    .replace('Dr. ', '')
                    .replace('Prof. ', '')
                    .slice(0, 2)
                    .toUpperCase()
                : 'U'}
            </Text>
          </View>
          {isDesktop && (
            <Ionicons name="chevron-down" size={14} color={Colors.textSecondary} style={{ marginLeft: 2 }} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    height: 60,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 10,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  menuBtn: {
    padding: 6,
    marginRight: 8,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
  },
  titleWrapper: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  subtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSubtle,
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
    borderRadius: 20,
  },
  avatarMini: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
});
