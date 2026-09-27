import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { ReadOnlyBanner } from '../../components/shell/ReadOnlyBanner';
import { INITIAL_DEPARTMENTS } from '../../data/seedData';
import { Badge } from '../../components/common/Badge';

export const DepartmentsScreen: React.FC = () => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ReadOnlyBanner />

      <View style={styles.header}>
        <Text style={styles.title}>College Academic Departments</Text>
        <Text style={styles.subtitle}>
          10 active departments • Engineering, Technology & Management Sciences [READ-ONLY]
        </Text>
      </View>

      <View style={styles.grid}>
        {INITIAL_DEPARTMENTS.map((dept) => (
          <View key={dept.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: `${dept.color}15` }]}>
                <Ionicons name={dept.icon as any} size={22} color={dept.color} />
              </View>
              <View style={styles.badgeBox}>
                <Badge label={`CODE ${dept.deptCode}`} variant="primary" size="sm" />
              </View>
            </View>

            <Text style={styles.deptName}>{dept.name}</Text>
            <Text style={styles.deptCodeText}>Discipline: {dept.code}</Text>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>350+</Text>
                <Text style={styles.statDesc}>Students</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>18</Text>
                <Text style={styles.statDesc}>Faculty</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: Colors.presentDark }]}>93%</Text>
                <Text style={styles.statDesc}>Avg Rate</Text>
              </View>
            </View>

            <View style={styles.readOnlyFooter}>
              <Ionicons name="lock-closed-outline" size={13} color={Colors.textMuted} />
              <Text style={styles.readOnlyFooterText}>Institutional Read-Only Access</Text>
            </View>
          </View>
        ))}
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
    marginVertical: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    flex: 1,
    minWidth: 260,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeBox: {
    alignSelf: 'flex-start',
  },
  deptName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    lineHeight: 20,
    minHeight: 40,
  },
  deptCodeText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  statDesc: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: Colors.border,
  },
  readOnlyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
    paddingTop: 6,
  },
  readOnlyFooterText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
  },
});
