import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { ReadOnlyBanner } from '../../components/shell/ReadOnlyBanner';
import { Badge } from '../../components/common/Badge';
import { ScreenId } from '../../utils/permissions';
import { INITIAL_DEPARTMENTS } from '../../data/seedData';

interface PrincipalHomeScreenProps {
  onNavigateTo: (screenId: ScreenId) => void;
}

export const PrincipalHomeScreen: React.FC<PrincipalHomeScreenProps> = ({ onNavigateTo }) => {
  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ReadOnlyBanner />

      {/* Executive Header */}
      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <Badge label="CHIEF EXECUTIVE OVERSIGHT" variant="primary" size="sm" />
          <Text style={styles.dateText}>📅 {formattedDate}</Text>
        </View>
        <Text style={styles.greeting}>Welcome, Dr. R. Sundararajan</Text>
        <Text style={styles.title}>College Academic Dashboard</Text>
        <Text style={styles.subtitle}>
          Real-time institutional oversight across all 10 engineering and technology departments.
        </Text>
      </View>

      {/* College-Wide KPI Metrics */}
      <View style={styles.kpiGrid}>
        <View style={styles.kpiCard}>
          <View style={[styles.kpiIconBox, { backgroundColor: Colors.presentSoft }]}>
            <Ionicons name="pie-chart" size={20} color={Colors.presentDark} />
          </View>
          <Text style={[styles.kpiValue, { color: Colors.presentDark }]}>92.6%</Text>
          <Text style={styles.kpiLabel}>College-Wide Attendance</Text>
        </View>

        <View style={styles.kpiCard}>
          <View style={[styles.kpiIconBox, { backgroundColor: Colors.primarySoft }]}>
            <Ionicons name="business" size={20} color={Colors.primary} />
          </View>
          <Text style={styles.kpiValue}>10 / 10</Text>
          <Text style={styles.kpiLabel}>Departments Active</Text>
        </View>

        <View style={styles.kpiCard}>
          <View style={[styles.kpiIconBox, { backgroundColor: Colors.purpleSoft }]}>
            <Ionicons name="people" size={20} color={Colors.purple} />
          </View>
          <Text style={styles.kpiValue}>3,420</Text>
          <Text style={styles.kpiLabel}>Enrolled Students</Text>
        </View>

        <View style={styles.kpiCard}>
          <View style={[styles.kpiIconBox, { backgroundColor: Colors.amberSoft }]}>
            <Ionicons name="school" size={20} color={Colors.amber} />
          </View>
          <Text style={styles.kpiValue}>168 / 175</Text>
          <Text style={styles.kpiLabel}>Faculty on Campus</Text>
        </View>
      </View>

      {/* Department Summary Feed */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Department Performance Today</Text>
          <TouchableOpacity onPress={() => onNavigateTo('Departments')} activeOpacity={0.7}>
            <Text style={styles.viewAllText}>View All 10 Departments ➔</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.deptList}>
          {INITIAL_DEPARTMENTS.slice(0, 5).map((dept, idx) => {
            const randomPerc = [95, 93, 91, 89, 94][idx % 5];
            return (
              <View key={dept.id} style={styles.deptRow}>
                <View style={[styles.deptColorDot, { backgroundColor: dept.color }]} />
                <View style={styles.deptInfo}>
                  <Text style={styles.deptName}>{dept.name}</Text>
                  <Text style={styles.deptCode}>Code: {dept.deptCode} • {dept.code}</Text>
                </View>
                <View style={styles.deptStat}>
                  <Text style={[styles.statVal, { color: randomPerc >= 90 ? Colors.presentDark : Colors.pending }]}>
                    {randomPerc}%
                  </Text>
                  <Text style={styles.statLabel}>Today's Rate</Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    maxWidth: 900,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    backgroundColor: Colors.surface,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: 14,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dateText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  greeting: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
    marginVertical: 4,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  kpiCard: {
    flex: 1,
    minWidth: 150,
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  kpiIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  kpiLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  deptList: {
    gap: 10,
  },
  deptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
  },
  deptColorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  deptInfo: {
    flex: 1,
  },
  deptName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  deptCode: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  deptStat: {
    alignItems: 'flex-end',
  },
  statVal: {
    fontSize: 15,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 10,
    color: Colors.textMuted,
  },
});
