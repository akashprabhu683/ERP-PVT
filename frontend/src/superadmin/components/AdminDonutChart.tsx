import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Colors, Typography } from '../../theme/colors';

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
}

export const AdminDonutChart: React.FC<AdminDonutChartProps> = ({
  size = 140,
  strokeWidth = 14,
  segments,
  centerValue,
  centerLabel,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Render pure SVG on web for razor-sharp rendering
  if (Platform.OS === 'web') {
    let accumulatedOffset = 0;

    return (
      <View style={[styles.container, { width: size, height: size }]}>
        {React.createElement(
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
        )}

        {/* Center Text Overlay */}
        <View style={styles.centerOverlay} pointerEvents="none">
          <Text style={styles.centerValue}>{centerValue}</Text>
          <Text style={styles.centerLabel}>{centerLabel}</Text>
        </View>
      </View>
    );
  }

  // Native fallback: stacked circular progress representation
  return (
    <View style={[styles.container, { width: size, height: size }]}>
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
      <View style={styles.centerOverlay}>
        <Text style={styles.centerValue}>{centerValue}</Text>
        <Text style={styles.centerLabel}>{centerLabel}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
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
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    fontFamily: Typography.fontFamilySerif,
    letterSpacing: -0.5,
  },
  centerLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginTop: 1,
  },
  nativeRing: {
    position: 'absolute',
  },
});
