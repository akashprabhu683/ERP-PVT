import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';

interface ThumbControlsProps {
  onUndo: () => void;
  onSwipeLeft: () => void; // Absent
  onSwipeRight: () => void; // Present
  canUndo: boolean;
  disabled?: boolean;
}

export const ThumbControls: React.FC<ThumbControlsProps> = ({
  onUndo,
  onSwipeLeft,
  onSwipeRight,
  canUndo,
  disabled = false,
}) => {
  return (
    <View style={styles.container}>
      {/* Undo Button */}
      <TouchableOpacity
        style={[styles.btn, styles.undoBtn, !canUndo && styles.btnDisabled]}
        onPress={onUndo}
        disabled={!canUndo || disabled}
        activeOpacity={0.7}
      >
        <Ionicons name="arrow-undo" size={24} color={canUndo ? Colors.textSecondary : Colors.textMuted} />
        <Text style={[styles.label, { color: canUndo ? Colors.textSecondary : Colors.textMuted }]}>
          Undo
        </Text>
      </TouchableOpacity>

      {/* Absent Button (Swipe Left) */}
      <TouchableOpacity
        style={[styles.btn, styles.absentBtn, disabled && styles.btnDisabled]}
        onPress={onSwipeLeft}
        disabled={disabled}
        activeOpacity={0.8}
      >
        <View style={styles.iconCircleAbsent}>
          <Ionicons name="close" size={32} color={Colors.surface} />
        </View>
        <Text style={[styles.label, styles.absentLabel]}>Absent</Text>
      </TouchableOpacity>

      {/* Present Button (Swipe Right) */}
      <TouchableOpacity
        style={[styles.btn, styles.presentBtn, disabled && styles.btnDisabled]}
        onPress={onSwipeRight}
        disabled={disabled}
        activeOpacity={0.8}
      >
        <View style={styles.iconCirclePresent}>
          <Ionicons name="checkmark" size={32} color={Colors.surface} />
        </View>
        <Text style={[styles.label, styles.presentLabel]}>Present</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.35,
  },
  undoBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  absentBtn: {
    alignItems: 'center',
  },
  presentBtn: {
    alignItems: 'center',
  },
  iconCircleAbsent: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.absent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.absent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  iconCirclePresent: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.present,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.present,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  absentLabel: {
    color: Colors.absentDark,
  },
  presentLabel: {
    color: Colors.presentDark,
  },
});
