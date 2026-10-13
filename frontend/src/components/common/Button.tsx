import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../theme/colors';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'success' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  iconPosition = 'left',
  fullWidth = true,
  style,
  textStyle,
}) => {
  const getContainerStyle = (): ViewStyle => {
    let base: ViewStyle = {
      ...styles.button,
      ...(fullWidth ? styles.fullWidth : {}),
      ...styles[`size_${size}`],
    };

    switch (variant) {
      case 'primary':
        base = { ...base, backgroundColor: Colors.primary };
        break;
      case 'secondary':
        base = {
          ...base,
          backgroundColor: Colors.primarySoft,
          borderWidth: 1,
          borderColor: Colors.primaryBorder,
        };
        break;
      case 'outline':
        base = {
          ...base,
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: Colors.border,
        };
        break;
      case 'danger':
        base = { ...base, backgroundColor: Colors.absent };
        break;
      case 'success':
        base = { ...base, backgroundColor: Colors.present };
        break;
      case 'ghost':
        base = { ...base, backgroundColor: 'transparent' };
        break;
    }

    if (disabled || loading) {
      base = { ...base, opacity: 0.5 };
    }

    return base;
  };

  const getTextStyle = (): TextStyle => {
    let base: TextStyle = {
      ...styles.text,
      ...styles[`textSize_${size}`],
    };

    switch (variant) {
      case 'primary':
      case 'danger':
      case 'success':
        base = { ...base, color: Colors.surface };
        break;
      case 'secondary':
      case 'outline':
      case 'ghost':
        base = { ...base, color: Colors.primary };
        break;
    }

    return base;
  };

  const iconColor =
    variant === 'primary' || variant === 'danger' || variant === 'success'
      ? Colors.surface
      : Colors.primary;

  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 18 : 16;

  return (
    <TouchableOpacity
      style={[getContainerStyle(), style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator size="small" color={iconColor} />
      ) : (
        <View style={styles.contentRow}>
          {icon && iconPosition === 'left' && (
            <Ionicons name={icon} size={iconSize} color={iconColor} style={styles.iconLeft} />
          )}
          <Text style={[getTextStyle(), textStyle]}>{title}</Text>
          {icon && iconPosition === 'right' && (
            <Ionicons name={icon} size={iconSize} color={iconColor} style={styles.iconRight} />
          )}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  fullWidth: {
    width: '100%',
  },
  size_sm: {
    paddingVertical: 7,
    paddingHorizontal: Spacing.md,
  },
  size_md: {
    paddingVertical: 11,
    paddingHorizontal: Spacing.lg,
  },
  size_lg: {
    paddingVertical: 13,
    paddingHorizontal: Spacing.xl,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: Typography.semibold,
    textAlign: 'center',
    letterSpacing: 0.1,
  },
  textSize_sm: {
    fontSize: Typography.sm,
  },
  textSize_md: {
    fontSize: Typography.base,
  },
  textSize_lg: {
    fontSize: Typography.md,
  },
  iconLeft: {
    marginRight: Spacing.sm - 2,
  },
  iconRight: {
    marginLeft: Spacing.sm - 2,
  },
});
