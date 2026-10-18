import React from 'react';
import { View, Text, StyleSheet, Platform, AccessibilityRole } from 'react-native';
import { Colors, Typography, Radius, Spacing } from '../../theme/colors';

export interface LineChartPoint {
  date: string; // e.g. "Mon 09", "Tue 10", "13 Oct"
  value: number; // percentage 0 - 100
  label?: string;
}

interface AdminLineChartProps {
  title?: string;
  subtitle?: string;
  data: LineChartPoint[];
  benchmark?: number; // 75
  strokeColor?: string;
  height?: number;
}

export const AdminLineChart: React.FC<AdminLineChartProps> = ({
  title,
  subtitle,
  data,
  benchmark = 75,
  strokeColor = Colors.linkGreen,
  height = 160,
}) => {
  const chartWidth = 520;
  const paddingLeft = 40;
  const paddingRight = 30;
  const paddingTop = 20;
  const paddingBottom = 30;

  const innerWidth = chartWidth - paddingLeft - paddingRight;
  const innerHeight = height - paddingTop - paddingBottom;

  const minY = 0;
  const maxY = 100;

  const getX = (index: number) => {
    if (data.length <= 1) return paddingLeft + innerWidth / 2;
    return paddingLeft + (index / (data.length - 1)) * innerWidth;
  };

  const getY = (val: number) => {
    const clamped = Math.min(maxY, Math.max(minY, val));
    const ratio = (clamped - minY) / (maxY - minY);
    return paddingTop + (1 - ratio) * innerHeight;
  };

  const pointsString = data.map((d, i) => `${getX(i)},${getY(d.value)}`).join(' ');
  const benchmarkY = getY(benchmark);

  const textSummary =
    data.length === 0 ? 'No attendance sessions recorded yet.' : data.map((d) => `${d.date}: ${d.value}%`).join(', ');

  return (
    <View
      style={styles.container}
      accessible={true}
      accessibilityRole={'summary' as AccessibilityRole}
      accessibilityLabel={`Attendance trend line chart over time. ${textSummary}`}
    >
      {title ? (
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: strokeColor }]} />
              <Text style={styles.legendText}>Overall Rate</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDash, { backgroundColor: Colors.brick }]} />
              <Text style={styles.legendText}>75% Cutoff</Text>
            </View>
          </View>
        </View>
      ) : null}

      <View style={[styles.chartWrapper, { height }]}>
        {Platform.OS === 'web' ? (
          React.createElement(
            'svg',
            {
              width: '100%',
              height: height,
              viewBox: `0 0 ${chartWidth} ${height}`,
              preserveAspectRatio: 'xMidYMid meet',
            },
            // Background horizontal grid lines
            [0, 25, 50, 75, 100].map((level) => {
              const y = getY(level);
              return React.createElement(
                'g',
                { key: level },
                React.createElement('line', {
                  x1: paddingLeft,
                  y1: y,
                  x2: chartWidth - paddingRight,
                  y2: y,
                  stroke: level === benchmark ? Colors.brick : '#EFE7D6',
                  strokeWidth: level === benchmark ? 1.5 : 1,
                  strokeDasharray: level === benchmark ? '4 4' : 'none',
                }),
                React.createElement(
                  'text',
                  {
                    x: paddingLeft - 8,
                    y: y + 4,
                    textAnchor: 'end',
                    fontSize: '10',
                    fill: level === benchmark ? Colors.brick : Colors.muted,
                    fontFamily: Typography.fontFamilyBody,
                  },
                  `${level}%`
                )
              );
            }),
            data.length === 0
              ? React.createElement(
                  'text',
                  {
                    x: chartWidth / 2,
                    y: height / 2,
                    textAnchor: 'middle',
                    fontSize: '13',
                    fill: Colors.muted,
                    fontFamily: Typography.fontFamilyBody,
                  },
                  'Nothing here yet'
                )
              : [
                  // Area fill under polyline
                  React.createElement('polygon', {
                    key: 'area-fill',
                    points: `${getX(0)},${height - paddingBottom} ${pointsString} ${getX(data.length - 1)},${height - paddingBottom}`,
                    fill: '#D8ECE4',
                    opacity: 0.45,
                  }),
                  // Main Trend line
                  React.createElement('polyline', {
                    key: 'trend-line',
                    points: pointsString,
                    fill: 'none',
                    stroke: strokeColor,
                    strokeWidth: 2.5,
                    strokeLinecap: 'round',
                    strokeLinejoin: 'round',
                  }),
                ],
            // Point markers and labels
            ...data.map((point, idx) => {
              const cx = getX(idx);
              const cy = getY(point.value);
              const isBelowCutoff = point.value < benchmark;

              return React.createElement(
                'g',
                { key: `pt-${idx}` },
                // Outer circle ring
                React.createElement('circle', {
                  cx,
                  cy,
                  r: 5,
                  fill: isBelowCutoff ? Colors.brick : Colors.surface,
                  stroke: isBelowCutoff ? Colors.brick : strokeColor,
                  strokeWidth: 2,
                }),
                // Value text label above point
                React.createElement(
                  'text',
                  {
                    x: cx,
                    y: cy - 9,
                    textAnchor: 'middle',
                    fontSize: '11',
                    fontWeight: '700',
                    fill: isBelowCutoff ? Colors.brick : Colors.ink,
                    fontFamily: Typography.fontFamilyBody,
                  },
                  `${point.value}%`
                ),
                // X-axis date label
                React.createElement(
                  'text',
                  {
                    x: cx,
                    y: height - 10,
                    textAnchor: 'middle',
                    fontSize: '10',
                    fontWeight: '500',
                    fill: Colors.muted,
                    fontFamily: Typography.fontFamilyBody,
                  },
                  point.date
                )
              );
            })
          )
        ) : (
          <View style={styles.nativeFallback}>
            <Text style={styles.nativeFallbackText}>Trend: {textSummary}</Text>
          </View>
        )}
      </View>

      {/* Text Alternative for Screen Readers */}
      <View style={styles.altTextFooter}>
        <Text style={styles.altTextContent}>Data points: {textSummary}</Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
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
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendDash: {
    width: 12,
    height: 2,
    borderRadius: 1,
  },
  legendText: {
    fontSize: 11,
    color: Colors.ink,
    fontWeight: '500',
  },
  chartWrapper: {
    width: '100%',
    overflow: 'hidden',
  },
  nativeFallback: {
    padding: Spacing.md,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.sm,
  },
  nativeFallbackText: {
    fontSize: Typography.sm,
    color: Colors.ink,
  },
  altTextFooter: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  altTextContent: {
    fontSize: 10,
    color: Colors.muted,
    fontStyle: 'italic',
  },
});
