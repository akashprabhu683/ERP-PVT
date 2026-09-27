import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../theme/colors';

interface NotificationBadgeProps {
  count?: number;
  dotOnly?: boolean;
  size?: 'sm' | 'md';
}

export const NotificationBadge: React.FC<NotificationBadgeProps> = ({
  count = 0,
  dotOnly = false,
  size = 'md',
}) => {
  if (count <= 0 && !dotOnly) return null;

  if (dotOnly) {
    return (
      <View
        style={[
          styles.dot,
          size === 'sm' && styles.dotSm,
        ]}
      />
    );
  }

  const displayCount = count > 99 ? '99+' : count.toString();

  return (
    <View style={[styles.badge, size === 'sm' && styles.badgeSm]}>
      <Text style={[styles.text, size === 'sm' && styles.textSm]}>
        {displayCount}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    backgroundColor: Colors.absent,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  badgeSm: {
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    paddingHorizontal: 2,
    borderWidth: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.absent,
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  dotSm: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    color: Colors.textInverse,
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 12,
  },
  textSm: {
    fontSize: 8,
    lineHeight: 10,
  },
});
