import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';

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
  const iconColor = isAccessDenied ? Colors.amber : Colors.absent;

  return (
    <View style={styles.container}>
      <View style={[styles.iconBox, { backgroundColor: isAccessDenied ? Colors.amberSoft : Colors.absentSoft }]}>
        <Ionicons name={icon} size={40} color={iconColor} />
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
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: 16,
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 360,
    marginBottom: 8,
  },
  detail: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 340,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  btn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 8,
  },
  btnText: {
    color: Colors.textInverse,
    fontSize: 13,
    fontWeight: '700',
  },
});
