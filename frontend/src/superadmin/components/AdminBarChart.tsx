import React from 'react';
import { View, Text, StyleSheet, Platform, AccessibilityRole } from 'react-native';
import { Colors, Typography, Radius, Spacing } from '../../theme/colors';

export interface BarChartItem {
  id: string;
  label: string;
  sublabel?: string;
  value: number; // 0 - 100
  secondaryLabel?: string;
  benchmark?: number; // default 75
}

interface AdminBarChartProps {
  title?: string;
  subtitle?: string;
  data: BarChartItem[];
  benchmark?: number; // 75% shortage threshold
  benchmarkLabel?: string;
  accessibleAltText?: string;
  isCard?: boolean;
}

export const AdminBarChart: React.FC<AdminBarChartProps> = ({
  title,
  subtitle,
  data,
  benchmark = 75,
  benchmarkLabel = '75% Mandatory Minimum',
  accessibleAltText,
  isCard = true,
}) => {
  // Construct accessible textual alternative summary
  const altText =
    accessibleAltText ||
    data.map((d) => `${d.label}: ${d.value}% (${d.value >= benchmark ? 'Standing' : 'Shortage'})`).join(', ');

  return (
    <View
      style={[styles.container, !isCard && styles.containerBorderless]}
      accessible={true}
      accessibilityRole={'summary' as AccessibilityRole}
      accessibilityLabel={`Department attendance comparison bar chart. ${altText}`}
    >
      {title ? (
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          <View style={styles.benchmarkLegend}>
            <View style={styles.benchmarkLineIndicator} />
            <Text style={styles.benchmarkLegendText}>{benchmarkLabel}</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.chartBody}>
        {/* Benchmark Reference Marker */}
        <View style={[styles.benchmarkMarkerLine, { left: `${benchmark}%` }]} pointerEvents="none" />

        {data.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Nothing here yet</Text>
          </View>
        ) : (
          data.map((item) => {
          const isShortage = item.value < benchmark;
          const barColor = isShortage ? Colors.brick : Colors.linkGreen;
          const statusText = isShortage ? 'Shortage' : 'Compliant';

          return (
            <View key={item.id} style={styles.barRow}>
              {/* Row Label */}
              <View style={styles.labelCol}>
                <Text style={styles.labelText} numberOfLines={1}>
                  {item.label}
                </Text>
                {item.sublabel ? (
                  <Text style={styles.sublabelText} numberOfLines={1}>
                    {item.sublabel}
                  </Text>
                ) : null}
              </View>

              {/* Bar Track & Fill */}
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
                </View>
              </View>

              {/* Value and Two Cues: Color + Status Badge/Pattern */}
              <View style={styles.valueCol}>
                <Text style={[styles.valueText, { color: barColor }]}>{item.value}%</Text>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: isShortage ? '#FCE8E2' : '#D8ECE4',
                      borderColor: isShortage ? Colors.brick : Colors.linkGreen,
                    },
                  ]}
                >
                  <Text style={[styles.statusPillText, { color: barColor }]}>{statusText}</Text>
                </View>
              </View>
            </View>
          );
        }))}
      </View>

      {/* Screen-reader / Accessible Text Alternative (visually hidden) */}
      <View style={styles.srOnly}>
        <Text>{altText}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  containerBorderless: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    borderWidth: 0,
    borderColor: 'transparent',
    padding: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  title: {
    fontSize: Typography.md,
    fontWeight: '700',
    color: Colors.ink,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: Typography.xs,
    color: Colors.muted,
    marginTop: 2,
  },
  benchmarkLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.sand,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.xs,
  },
  benchmarkLineIndicator: {
    width: 12,
    height: 2,
    backgroundColor: Colors.brick,
    borderRadius: 1,
  },
  benchmarkLegendText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.ink,
  },
  chartBody: {
    position: 'relative',
    gap: Spacing.sm,
  },
  benchmarkMarkerLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1.5,
    borderLeftWidth: 1.5,
    borderLeftColor: Colors.brick,
    borderStyle: 'dashed',
    zIndex: 2,
    marginLeft: 110, // accounts for label column width
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  labelCol: {
    width: 110,
    paddingRight: Spacing.sm,
  },
  labelText: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.ink,
  },
  sublabelText: {
    fontSize: Typography.xs - 1,
    color: Colors.muted,
  },
  trackCol: {
    flex: 1,
    paddingHorizontal: Spacing.xs,
  },
  barTrack: {
    height: 16,
    backgroundColor: '#EFE7D6',
    borderRadius: Radius.xs,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: Radius.xs,
  },
  valueCol: {
    width: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  valueText: {
    fontSize: Typography.sm,
    fontWeight: '700',
  },
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  srOnly: {
    position: 'absolute',
    width: 1,
    height: 1,
    padding: 0,
    margin: -1,
    overflow: 'hidden',
    opacity: 0,
  },
  emptyContainer: {
    paddingVertical: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: Typography.sm,
    color: Colors.muted,
  },
});
