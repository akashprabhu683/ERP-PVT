import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { Colors } from '../../theme/colors';

type BadgeVariant =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'error'
  | 'warning'
  | 'info'
  | 'neutral'
  | 'purple';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  style,
  textStyle,
}) => {
  const getColors = () => {
    switch (variant) {
      case 'success':
        return { bg: Colors.presentSoft, text: Colors.presentDark, border: Colors.presentBorder };
      case 'danger':
      case 'error':
        return { bg: Colors.absentSoft, text: Colors.absentDark, border: Colors.absentBorder };
      case 'warning':
        return { bg: Colors.pendingSoft, text: Colors.pending, border: Colors.pendingBorder };
      case 'info':
        return { bg: Colors.odSoft, text: Colors.odDark, border: Colors.odBorder };
      case 'purple':
        return { bg: Colors.purpleSoft, text: Colors.purple, border: '#DDD6FE' };
      case 'neutral':
        return { bg: Colors.surfaceSubtle, text: Colors.textSecondary, border: Colors.border };
      case 'primary':
      default:
        return { bg: Colors.primarySoft, text: Colors.primary, border: '#BFDBFE' };
    }
  };

  const colors = getColors();

  return (
    <View
      style={[
        styles.badge,
        size === 'sm' ? styles.badgeSm : styles.badgeMd,
        { backgroundColor: colors.bg, borderColor: colors.border },
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          size === 'sm' ? styles.textSm : styles.textMd,
          { color: colors.text },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeSm: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeMd: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  text: {
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  textSm: {
    fontSize: 10,
  },
  textMd: {
    fontSize: 12,
  },
});
