import React from 'react';
import { View, Text, StyleSheet, Platform, AccessibilityRole } from 'react-native';
import { SuperAdminTheme } from '../theme';

export interface DonutSegment {
  percent: number; // 0 - 100
  color: string;
  label?: string;
  count?: number | string;
}

interface AdminDonutChartProps {
  size?: number;
  strokeWidth?: number;
  segments: DonutSegment[];
  centerValue: string;
  centerLabel?: string;
  showLegend?: boolean;
  accessibleAltText?: string;
}

export const AdminDonutChart: React.FC<AdminDonutChartProps> = ({
  size = 140,
  strokeWidth = 22,
  segments,
  centerValue,
  centerLabel,
  showLegend = true,
  accessibleAltText,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const altDescription =
    accessibleAltText ||
    `Donut chart ${centerLabel || ''}: ${centerValue}. Breakdown: ${segments
      .map((s) => `${s.label || 'Segment'}: ${s.percent}%`)
      .join(', ')}`;

  let accumulatedOffset = 0;

  return (
    <View
      style={styles.container}
      accessible={true}
      accessibilityRole={'summary' as AccessibilityRole}
      accessibilityLabel={altDescription}
    >
      <View style={[styles.chartWrapper, { width: size, height: size }]}>
        {Platform.OS === 'web' ? (
          React.createElement(
            'svg',
            {
              width: size,
              height: size,
              viewBox: `0 0 ${size} ${size}`,
              style: { transform: 'rotate(-90deg)' },
            },
            // Background track ring
            React.createElement('circle', {
              cx: size / 2,
              cy: size / 2,
              r: radius,
              fill: 'transparent',
              stroke: SuperAdminTheme.sand,
              strokeWidth: strokeWidth,
            }),
            // Colored segments
            ...segments.map((seg, idx) => {
              const strokeDasharray = `${(seg.percent / 100) * circumference} ${circumference}`;
              const strokeDashoffset = -accumulatedOffset;
              accumulatedOffset += (seg.percent / 100) * circumference;

              return React.createElement('circle', {
                key: idx,
                cx: size / 2,
                cy: size / 2,
                r: radius,
                fill: 'transparent',
                stroke: seg.color,
                strokeWidth: strokeWidth,
                strokeDasharray: strokeDasharray,
                strokeDashoffset: strokeDashoffset,
                strokeLinecap: 'butt',
              });
            })
          )
        ) : (
          <View
            style={[
              styles.nativeRing,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderWidth: strokeWidth,
                borderColor: segments[0]?.color || SuperAdminTheme.sidebarGreen,
              },
            ]}
          />
        )}

        {/* Center Text */}
        <View style={styles.centerOverlay} pointerEvents="none">
          <Text style={styles.centerValue}>{centerValue}</Text>
          {centerLabel ? <Text style={styles.centerLabel}>{centerLabel}</Text> : null}
        </View>
      </View>

      {/* Side Legend */}
      {showLegend && (
        <View style={styles.legendContainer}>
          {segments.map((seg, idx) => (
            <View key={idx} style={styles.legendRow}>
              <View style={styles.legendLeft}>
                <View style={[styles.legendSquare, { backgroundColor: seg.color }]} />
                <Text style={styles.legendLabelText}>{seg.label}</Text>
              </View>
              <Text style={styles.legendPercentText}>{seg.percent}%</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 12,
  },
  chartWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerValue: {
    fontSize: 26,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
  },
  centerLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 2,
  },
  nativeRing: {
    position: 'absolute',
  },
  legendContainer: {
    flex: 1,
    marginLeft: 28,
    justifyContent: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendSquare: {
    width: 10,
    height: 10,
    borderRadius: 2,
    marginRight: 10,
  },
  legendLabelText: {
    fontSize: 13,
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
    fontWeight: '400',
  },
  legendPercentText: {
    fontSize: 13,
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
    fontWeight: '600',
  },
});
