import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { SuperAdminTheme } from '../theme';
import { MenuIcon } from './AdminIcons';

interface SuperAdminHeaderProps {
  title: string;
  subtitle: string;
  onOpenMobileMenu?: () => void;
  onPressProfile?: () => void;
}

export const SuperAdminHeader: React.FC<SuperAdminHeaderProps> = ({
  title,
  subtitle,
  onOpenMobileMenu,
  onPressProfile,
}) => {
  const { width } = useWindowDimensions();
  const isMobile = width < 760;

  return (
    <View style={styles.headerContainer}>
      <View style={styles.leftRow}>
        {isMobile && onOpenMobileMenu && (
          <TouchableOpacity
            style={styles.menuButton}
            onPress={onOpenMobileMenu}
            activeOpacity={0.7}
            accessibilityLabel="Open navigation menu"
          >
            <MenuIcon size={24} color={SuperAdminTheme.ink} />
          </TouchableOpacity>
        )}
        <View style={styles.titleColumn}>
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

      <TouchableOpacity
        style={styles.avatarCircle}
        onPress={onPressProfile}
        activeOpacity={0.8}
        accessibilityLabel="Admin Profile Avatar"
      >
        <Text style={styles.avatarText}>SA</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    paddingHorizontal: 32,
    paddingTop: 28,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: SuperAdminTheme.paper,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 16,
  },
  menuButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderRadius: 8,
    backgroundColor: SuperAdminTheme.sand,
  },
  titleColumn: {
    flex: 1,
  },
  title: {
    fontSize: 32,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 4,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: SuperAdminTheme.sidebarGreen,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#2D4E45',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    fontFamily: SuperAdminTheme.fontBody,
  },
});
