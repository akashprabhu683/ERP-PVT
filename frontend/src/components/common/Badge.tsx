import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { Colors, Typography, Radius } from '../../theme/colors';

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
        return { bg: Colors.presentSoft, text: Colors.present, border: Colors.presentBorder };
      case 'danger':
      case 'error':
        return { bg: Colors.absentSoft, text: Colors.absent, border: Colors.absentBorder };
      case 'warning':
        return { bg: Colors.pendingSoft, text: Colors.pending, border: Colors.pendingBorder };
      case 'info':
        return { bg: Colors.odSoft, text: Colors.od, border: Colors.odBorder };
      case 'purple':
        return { bg: Colors.purpleSoft, text: Colors.purple, border: '#C4B5E8' };
      case 'neutral':
        return { bg: Colors.surfaceSubtle, text: Colors.textMuted, border: Colors.border };
      case 'primary':
      default:
        return { bg: Colors.primarySoft, text: Colors.primary, border: Colors.primaryBorder };
    }
  };

  const c = getColors();

  return (
    <View
      style={[
        styles.badge,
        size === 'sm' ? styles.badgeSm : styles.badgeMd,
        { backgroundColor: c.bg, borderColor: c.border },
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          size === 'sm' ? styles.textSm : styles.textMd,
          { color: c.text },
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
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeSm: {
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  badgeMd: {
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  text: {
    fontWeight: Typography.semibold,
    letterSpacing: 0.2,
  },
  textSm: {
    fontSize: Typography.xs - 1,
  },
  textMd: {
    fontSize: Typography.xs,
  },
});
