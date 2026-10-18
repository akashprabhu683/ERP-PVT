import React from 'react';
import { View, Text, StyleSheet, Platform, AccessibilityRole } from 'react-native';
import { Colors, Typography, Radius, Spacing } from '../../theme/colors';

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
  centerLabel: string;
  showLegend?: boolean;
  accessibleAltText?: string;
}

export const AdminDonutChart: React.FC<AdminDonutChartProps> = ({
  size = 150,
  strokeWidth = 15,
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
    `Donut chart ${centerLabel}: ${centerValue}. Breakdown: ${segments
      .map((s) => `${s.label || 'Segment'}: ${s.percent}%${s.count !== undefined ? ` (${s.count})` : ''}`)
      .join(', ')}`;

  let accumulatedOffset = 0;

  return (
    <View
      style={styles.wrapper}
      accessible={true}
      accessibilityRole={'summary' as AccessibilityRole}
      accessibilityLabel={altDescription}
    >
      <View style={[styles.container, { width: size, height: size }]}>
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
              stroke: '#EFEBE3',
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
                borderColor: segments[0]?.color || Colors.primary,
              },
            ]}
          />
        )}

        {/* Center Text Overlay */}
        <View style={styles.centerOverlay} pointerEvents="none">
          <Text style={styles.centerValue}>{centerValue}</Text>
          <Text style={styles.centerLabel}>{centerLabel}</Text>
        </View>
      </View>

      {/* Modern Legend with Elegant Pills */}
      {showLegend && segments.some((s) => s.label) && (
        <View style={styles.legendContainer}>
          {segments.map((seg, idx) => (
            <View key={idx} style={styles.legendPill}>
              <View style={[styles.legendDot, { backgroundColor: seg.color }]} />
              <Text style={styles.legendLabelText}>{seg.label}</Text>
              <View style={styles.legendBadge}>
                <Text style={styles.legendBadgeText}>
                  {seg.percent}%{seg.count !== undefined ? ` (${seg.count})` : ''}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Visually hidden for screen readers only */}
      <View style={styles.srOnly}>
        <Text>{altDescription}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    width: '100%',
  },
  container: {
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
    fontWeight: '800',
    color: Colors.ink,
    fontFamily: Typography.fontFamilySerif,
    letterSpacing: -0.5,
  },
  centerLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.muted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  nativeRing: {
    position: 'absolute',
  },
  legendContainer: {
    marginTop: Spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    maxWidth: 360,
  },
  legendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F2EA',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    gap: 6,
    borderWidth: 1,
    borderColor: '#E8E3D7',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabelText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.ink,
  },
  legendBadge: {
    marginLeft: 2,
  },
  legendBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.muted,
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
});
