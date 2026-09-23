import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { AcademicYear } from '../../types/attendance';

interface YearCardProps {
  year: AcademicYear;
  title: string;
  semesterText: string;
  activeClassesCount: number;
  onPress: () => void;
}

export const YearCard: React.FC<YearCardProps> = ({
  year,
  title,
  semesterText,
  activeClassesCount,
  onPress,
}) => {
  const getYearBadgeColor = () => {
    switch (year) {
      case 1: return '#3B82F6';
      case 2: return '#10B981';
      case 3: return '#8B5CF6';
      case 4: return '#F59E0B';
    }
  };

  const accentColor = getYearBadgeColor();

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.82}
      onPress={onPress}
    >
      <View style={[styles.iconContainer, { backgroundColor: `${accentColor}15` }]}>
        <Ionicons name="school" size={28} color={accentColor} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.semester}>{semesterText}</Text>
        <View style={styles.metaRow}>
          <View style={[styles.dot, { backgroundColor: accentColor }]} />
          <Text style={styles.classesCount}>{activeClassesCount} Classes Active</Text>
        </View>
      </View>
      <View style={styles.arrowContainer}>
        <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconContainer: {
    width: 54,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.2,
  },
  semester: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  classesCount: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  arrowContainer: {
    marginLeft: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
