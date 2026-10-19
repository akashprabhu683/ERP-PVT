import React from 'react';
import { View, Text, StyleSheet, AccessibilityRole } from 'react-native';
import { SuperAdminTheme } from '../theme';

export interface BarChartItem {
  id: string;
  label: string;
  value: number; // 0 - 100
}

interface AdminBarChartProps {
  title?: string;
  subtitle?: string;
  data: BarChartItem[];
  benchmark?: number; // default 75
}

export const AdminBarChart: React.FC<AdminBarChartProps> = ({
  title,
  subtitle,
  data,
  benchmark = 75,
}) => {
  const altText = data
    .map((d) => `${d.label}: ${d.value}% (${d.value >= benchmark ? 'Compliant' : 'Shortage'})`)
    .join(', ');

  return (
    <View
      style={styles.container}
      accessible={true}
      accessibilityRole={'summary' as AccessibilityRole}
      accessibilityLabel={`Department attendance comparison bar chart. ${altText}`}
    >
      {title ? (
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      ) : null}

      <View style={styles.chartBody}>
        {data.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Nothing here yet</Text>
          </View>
        ) : (
          <View style={styles.barsList}>
            {data.map((item) => {
              const isShortage = item.value < benchmark;
              const barColor = isShortage ? SuperAdminTheme.brick : SuperAdminTheme.successGreen;

              return (
                <View key={item.id} style={styles.barRow}>
                  {/* Label */}
                  <Text style={styles.labelCol}>{item.label}</Text>

                  {/* Track with Benchmark indicator */}
                  <View style={styles.trackCol}>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${Math.min(100, Math.max(0, item.value))}%`,
                            backgroundColor: barColor,
                          },
                        ]}
                      />
                      {/* Vertical line at 75% benchmark */}
                      <View
                        style={[
                          styles.benchmarkLine,
                          { left: `${benchmark}%` },
                        ]}
                      />
                    </View>
                  </View>

                  {/* Value */}
                  <Text style={styles.valueCol}>{item.value}%</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
  },
  subtitle: {
    fontSize: 12,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 2,
  },
  chartBody: {
    width: '100%',
  },
  barsList: {
    gap: 12,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
  },
  labelCol: {
    width: 48,
    fontSize: 12,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  trackCol: {
    flex: 1,
    height: 14,
    marginHorizontal: 12,
    justifyContent: 'center',
  },
  barTrack: {
    height: 12,
    borderRadius: 6,
    backgroundColor: SuperAdminTheme.sand,
    overflow: 'hidden',
    position: 'relative',
  },
  barFill: {
    height: '100%',
    borderRadius: 6,
  },
  benchmarkLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: '#8FA79E',
  },
  valueCol: {
    width: 38,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  emptyContainer: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
});
