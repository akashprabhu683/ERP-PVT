import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';

interface ReadOnlyBannerProps {
  label?: string;
  scope?: string;
}

export const ReadOnlyBanner: React.FC<ReadOnlyBannerProps> = ({
  label = 'INSTITUTIONAL OVERSIGHT',
  scope = 'College-Wide Read-Only Mode',
}) => {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  return (
    <View style={[styles.banner, isMobile && styles.bannerMobile]}>
      <View style={[styles.left, isMobile && styles.leftMobile]}>
        <View style={styles.badge}>
          <Ionicons name="lock-closed" size={12} color={Colors.primary} />
          <Text style={styles.badgeText}>{label}</Text>
        </View>
        {!isMobile && <Text style={styles.scopeText} numberOfLines={1}>{scope}</Text>}
      </View>
      <View style={styles.eyeBadge}>
        <Ionicons name="eye" size={14} color={Colors.primary} />
        <Text style={styles.eyeText}>Viewing Only</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#EEF2FF', // Indigo tint
    borderBottomWidth: 1,
    borderBottomColor: '#C7D2FE',
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bannerMobile: {
    paddingHorizontal: 12,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  leftMobile: {
    flex: 0,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  scopeText: {
    fontSize: 11,
    color: '#3730A3',
    fontWeight: '600',
    flex: 1,
  },
  eyeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  eyeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
});
