import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';

interface ConnectionSyncIndicatorProps {
  isOnline?: boolean;
  isSyncing?: boolean;
  pendingCount?: number;
  compact?: boolean;
  onPress?: () => void;
}

export const ConnectionSyncIndicator: React.FC<ConnectionSyncIndicatorProps> = ({
  isOnline = true,
  isSyncing = false,
  pendingCount = 0,
  compact = false,
  onPress,
}) => {
  const getStatus = () => {
    if (!isOnline) {
      return {
        label: 'Offline',
        dotColor: Colors.absent,
        bgColor: Colors.absentSoft,
        borderColor: Colors.absentBorder,
        icon: 'cloud-offline' as const,
      };
    }
    if (isSyncing) {
      return {
        label: 'Syncing...',
        dotColor: Colors.primaryLight,
        bgColor: Colors.primarySoft,
        borderColor: Colors.border,
        icon: 'sync' as const,
      };
    }
    if (pendingCount > 0) {
      return {
        label: `${pendingCount} queued`,
        dotColor: Colors.pending,
        bgColor: Colors.pendingSoft,
        borderColor: Colors.pendingBorder,
        icon: 'cloud-upload-outline' as const,
      };
    }
    return {
      label: 'Live Synced',
      dotColor: Colors.present,
      bgColor: Colors.presentSoft,
      borderColor: Colors.presentBorder,
      icon: 'checkmark-circle-outline' as const,
    };
  };

  const status = getStatus();

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { backgroundColor: status.bgColor, borderColor: status.borderColor },
        compact && styles.compact,
      ]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
    >
      <View style={[styles.dot, { backgroundColor: status.dotColor }]} />
      {!compact && (
        <Text style={[styles.label, { color: status.dotColor }]} numberOfLines={1}>
          {status.label}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  compact: {
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 10,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
