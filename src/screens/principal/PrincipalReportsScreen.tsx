import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Colors } from '../../theme/colors';
import { ReadOnlyBanner } from '../../components/shell/ReadOnlyBanner';
import { EmptyState } from '../../components/shell/EmptyState';

export const PrincipalReportsScreen: React.FC = () => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ReadOnlyBanner />

      <View style={styles.header}>
        <Text style={styles.title}>Institutional Analytics & Accreditation</Text>
        <Text style={styles.subtitle}>
          College-wide compliance, NIRF / NBA attendance benchmarks, and semester audit reports [READ-ONLY]
        </Text>
      </View>

      {/* Benchmark Metric Cards */}
      <View style={styles.metricGrid}>
        <View style={styles.card}>
          <Text style={styles.metricVal}>92.6%</Text>
          <Text style={styles.metricLabel}>Overall College Attendance</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.metricVal}>98.4%</Text>
          <Text style={styles.metricLabel}>Faculty Session Punctuality</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.metricVal}>3.2%</Text>
          <Text style={styles.metricLabel}>College Condonation Rate</Text>
        </View>
      </View>

      <EmptyState
        icon="document-text-outline"
        title="Accreditation Audit Stream Ready"
        description="Daily automated rollup compiles attendance percentage logs for all 10 departments, validating compliance with Anna University / AICTE regulations."
        badgeLabel="AICTE & NBA COMPLIANT"
        isReadOnly
      />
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
    maxWidth: 800,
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
  metricGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  metricVal: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  metricLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
    fontWeight: '500',
  },
});
