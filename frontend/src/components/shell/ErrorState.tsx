import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../theme/colors';

interface ErrorStateProps {
  title?: string;
  message: string;
  detail?: string;
  onRetry?: () => void;
  retryLabel?: string;
  isAccessDenied?: boolean;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  detail,
  onRetry,
  retryLabel = 'Return to Home',
  isAccessDenied = false,
}) => {
  const displayTitle = title || (isAccessDenied ? 'Access Restricted' : 'Unable to Load View');
  const icon = isAccessDenied ? 'shield-outline' : 'alert-circle-outline';
  const iconColor = isAccessDenied ? Colors.pending : Colors.absent;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconBox,
          { borderColor: isAccessDenied ? Colors.pendingBorder : Colors.absentBorder },
        ]}
      >
        <Ionicons name={icon} size={32} color={iconColor} />
      </View>
      <Text style={styles.title}>{displayTitle}</Text>
      <Text style={styles.message}>{message}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}

      {onRetry && (
        <TouchableOpacity style={styles.btn} onPress={onRetry} activeOpacity={0.8}>
          <Text style={styles.btnText}>{retryLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: Spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: Spacing.lg,
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: Typography.lg,
    fontWeight: Typography.semibold,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.xs,
    letterSpacing: -0.2,
  },
  message: {
    fontSize: Typography.sm,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
    marginBottom: Spacing.xs,
  },
  detail: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: Spacing.lg,
    fontStyle: 'italic',
  },
  btn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 9,
    borderRadius: Radius.md,
    marginTop: Spacing.sm,
  },
  btnText: {
    color: Colors.textInverse,
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
  },
});
