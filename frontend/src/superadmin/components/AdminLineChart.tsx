import React from 'react';
import { View, Text, StyleSheet, Platform, AccessibilityRole } from 'react-native';
import { SuperAdminTheme } from '../theme';

export interface LineChartPoint {
  date: string; // e.g. "Tue 13", "Wed 14"
  value: number; // percentage 0 - 100
}

interface AdminLineChartProps {
  title?: string;
  data: LineChartPoint[];
  benchmark?: number; // 75
  height?: number;
}

export const AdminLineChart: React.FC<AdminLineChartProps> = ({
  title,
  data,
  benchmark = 75,
  height = 190,
}) => {
  const chartWidth = 520;
  const paddingLeft = 36;
  const paddingRight = 24;
  const paddingTop = 28;
  const paddingBottom = 28;

  const innerWidth = chartWidth - paddingLeft - paddingRight;
  const innerHeight = height - paddingTop - paddingBottom;

  const minY = 65;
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
    data.length === 0
      ? 'No attendance sessions recorded yet.'
      : data.map((d) => `${d.date}: ${d.value}%`).join(', ');

  return (
    <View
      style={styles.container}
      accessible={true}
      accessibilityRole={'summary' as AccessibilityRole}
      accessibilityLabel={`Last 5 teaching days attendance trend. ${textSummary}`}
    >
      {title ? <Text style={styles.title}>{title}</Text> : null}

      {data.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Nothing here yet</Text>
        </View>
      ) : (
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
              // Horizontal grid lines (70, 80, 90, 100)
              [70, 80, 90, 100].map((level) => {
                const y = getY(level);
                return React.createElement(
                  'g',
                  { key: level },
                  React.createElement('line', {
                    x1: paddingLeft,
                    y1: y,
                    x2: chartWidth - paddingRight,
                    y2: y,
                    stroke: '#E8E2D8',
                    strokeWidth: 1,
                  }),
                  React.createElement(
                    'text',
                    {
                      x: paddingLeft - 8,
                      y: y + 4,
                      fill: SuperAdminTheme.muted,
                      fontSize: 11,
                      textAnchor: 'end',
                      fontFamily: SuperAdminTheme.fontBody,
                    },
                    level.toString()
                  )
                );
              }),

              // 75% red dashed benchmark line
              React.createElement('line', {
                x1: paddingLeft,
                y1: benchmarkY,
                x2: chartWidth - paddingRight,
                y2: benchmarkY,
                stroke: SuperAdminTheme.brick,
                strokeWidth: 1.5,
                strokeDasharray: '4 4',
              }),

              // Trend Polyline
              data.length > 1 &&
                React.createElement('polyline', {
                  fill: 'none',
                  stroke: SuperAdminTheme.sidebarGreen,
                  strokeWidth: 2.5,
                  points: pointsString,
                }),

              // Point markers and value labels
              ...data.map((d, i) => {
                const cx = getX(i);
                const cy = getY(d.value);

                return React.createElement(
                  'g',
                  { key: i },
                  // Percentage label above node
                  React.createElement(
                    'text',
                    {
                      x: cx,
                      y: cy - 9,
                      fill: SuperAdminTheme.ink,
                      fontSize: 12,
                      fontWeight: '700',
                      textAnchor: 'middle',
                      fontFamily: SuperAdminTheme.fontBody,
                    },
                    `${d.value}%`
                  ),
                  // Outer node circle
                  React.createElement('circle', {
                    cx: cx,
                    cy: cy,
                    r: 4.5,
                    fill: SuperAdminTheme.sidebarGreen,
                  }),
                  // X-axis date label below
                  React.createElement(
                    'text',
                    {
                      x: cx,
                      y: height - 6,
                      fill: SuperAdminTheme.muted,
                      fontSize: 12,
                      textAnchor: 'middle',
                      fontFamily: SuperAdminTheme.fontBody,
                    },
                    d.date
                  )
                );
              })
            )
          ) : (
            <View style={styles.nativeFallback}>
              {data.map((d, i) => (
                <View key={i} style={styles.nativePoint}>
                  <Text style={styles.nativeVal}>{d.value}%</Text>
                  <Text style={styles.nativeDate}>{d.date}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    marginBottom: 8,
  },
  chartWrapper: {
    width: '100%',
  },
  emptyContainer: {
    paddingVertical: 36,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  nativeFallback: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: '100%',
  },
  nativePoint: {
    alignItems: 'center',
  },
  nativeVal: {
    fontSize: 13,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
  },
  nativeDate: {
    fontSize: 11,
    color: SuperAdminTheme.muted,
    marginTop: 4,
  },
});
