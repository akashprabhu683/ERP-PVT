import React, { useState } from 'react';
import {
  TouchableOpacity,
  Text,
  View,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Platform,
} from 'react-native';
import { SuperAdminTheme } from '../theme';

interface DisabledTooltipButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tooltipText?: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'amber' | 'outline';
  style?: ViewStyle;
  textStyle?: TextStyle;
  size?: 'sm' | 'md' | 'lg';
  accessibilityLabel?: string;
}

export const DisabledTooltipButton: React.FC<DisabledTooltipButtonProps> = ({
  label,
  onPress,
  disabled = false,
  tooltipText = 'Not available for this account yet',
  variant = 'primary',
  style,
  textStyle,
  size = 'md',
  accessibilityLabel,
}) => {
  const [showTooltip, setShowTooltip] = useState(false);

  const getVariantStyles = (): { btn: ViewStyle; text: TextStyle } => {
    switch (variant) {
      case 'amber':
        return {
          btn: {
            backgroundColor: SuperAdminTheme.marigold,
            borderColor: SuperAdminTheme.marigold,
          },
          text: {
            color: SuperAdminTheme.ink,
            fontWeight: '600',
          },
        };
      case 'danger':
        return {
          btn: {
            backgroundColor: '#FFFFFF',
            borderColor: SuperAdminTheme.brick,
            borderWidth: 1.5,
          },
          text: {
            color: SuperAdminTheme.brick,
            fontWeight: '600',
          },
        };
      case 'outline':
        return {
          btn: {
            backgroundColor: '#FFFFFF',
            borderColor: SuperAdminTheme.border,
            borderWidth: 1.5,
          },
          text: {
            color: SuperAdminTheme.ink,
            fontWeight: '600',
          },
        };
      case 'secondary':
        return {
          btn: {
            backgroundColor: SuperAdminTheme.sand,
            borderColor: SuperAdminTheme.border,
            borderWidth: 1,
          },
          text: {
            color: SuperAdminTheme.ink,
            fontWeight: '600',
          },
        };
      case 'primary':
      default:
        return {
          btn: {
            backgroundColor: SuperAdminTheme.sidebarGreen,
            borderColor: SuperAdminTheme.sidebarGreen,
          },
          text: {
            color: '#FFFFFF',
            fontWeight: '600',
          },
        };
    }
  };

  const { btn: variantBtnStyle, text: variantTextStyle } = getVariantStyles();

  return (
    <View style={styles.wrapper}>
      <TouchableOpacity
        style={[
          styles.baseButton,
          size === 'sm' && styles.btnSm,
          size === 'md' && styles.btnMd,
          size === 'lg' && styles.btnLg,
          variantBtnStyle,
          disabled && styles.disabledButton,
          style,
        ]}
        onPress={() => {
          if (disabled) {
            setShowTooltip(true);
            setTimeout(() => setShowTooltip(false), 2600);
          } else {
            onPress();
          }
        }}
        activeOpacity={disabled ? 0.9 : 0.75}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityLabel={accessibilityLabel || label}
      >
        <Text
          style={[
            styles.baseText,
            variantTextStyle,
            disabled && styles.disabledText,
            textStyle,
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>

      {/* Tooltip Overlay */}
      {showTooltip && (
        <View style={styles.tooltipContainer} pointerEvents="none">
          <Text style={styles.tooltipText}>{tooltipText}</Text>
          <View style={styles.tooltipArrow} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  baseButton: {
    minHeight: 44, // Minimum 44px touch/click target per requirement
    minWidth: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    flexDirection: 'row',
  },
  btnSm: {
    minHeight: 44,
    paddingHorizontal: 12,
  },
  btnMd: {
    minHeight: 44,
    paddingHorizontal: 16,
  },
  btnLg: {
    minHeight: 48,
    paddingHorizontal: 20,
  },
  baseText: {
    fontSize: 14,
    fontFamily: SuperAdminTheme.fontBody,
  },
  disabledButton: {
    opacity: 0.55,
  },
  disabledText: {
    opacity: 0.85,
  },
  tooltipContainer: {
    position: 'absolute',
    bottom: '105%',
    backgroundColor: '#1F2A27',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    zIndex: 9999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 8,
    minWidth: 160,
    alignItems: 'center',
  },
  tooltipText: {
    color: '#FAF6EE',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  tooltipArrow: {
    position: 'absolute',
    top: '100%',
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#1F2A27',
  },
});
