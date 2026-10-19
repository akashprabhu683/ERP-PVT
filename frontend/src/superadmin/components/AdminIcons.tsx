import React from 'react';
import Svg, { Path, Rect, Circle, Ellipse, SvgProps } from 'react-native-svg';

export interface AdminIconProps extends SvgProps {
  size?: number;
  color?: string;
}

export const DashboardIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Rect x="3" y="3" width="8" height="10" rx="2" />
    <Rect x="13" y="3" width="8" height="6" rx="2" />
    <Rect x="13" y="11" width="8" height="10" rx="2" />
    <Rect x="3" y="15" width="8" height="6" rx="2" />
  </Svg>
);

export const LiveAttendanceIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Circle cx="9" cy="8" r="3.2" />
    <Path d="M3.5 19c.5-3.2 3-5 5.5-5s5 1.8 5.5 5" />
    <Path d="M15.5 10.5l2 2 3.5-4" />
  </Svg>
);

export const StudentsFacultyIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Circle cx="9" cy="8" r="3" />
    <Circle cx="17" cy="9" r="2.4" />
    <Path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5" />
    <Path d="M16 14c2.4 0 4.4 1.3 5 4" />
  </Svg>
);

export const DepartmentsIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Path d="M3 9l9-5 9 5" />
    <Path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" />
    <Path d="M3 20h18" />
  </Svg>
);

export const TimetableClassesIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Rect x="3" y="4" width="18" height="17" rx="2.5" />
    <Path d="M3 9h18M9 9v12M15 9v12" />
  </Svg>
);

export const HolidaysSaturdaysIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Rect x="3.5" y="5" width="17" height="15" rx="2.5" />
    <Path d="M8 3v4M16 3v4M3.5 10h17" />
    <Circle cx="12" cy="15" r="2" />
  </Svg>
);

export const AttendanceLogsIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Rect x="5" y="4" width="14" height="17" rx="2.5" />
    <Path d="M9 4V3h6v1M9 11h6M9 15h4" />
  </Svg>
);

export const SectionTransfersIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Path d="M4 8h13l-3-3M20 16H7l3 3" />
  </Svg>
);

export const SubstitutionsIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Circle cx="8" cy="8" r="3" />
    <Path d="M2.5 19c.5-3 2.7-4.5 5.5-4.5" />
    <Path d="M13 10h8l-2.5-2.5M21 15h-8l2.5 2.5" />
  </Svg>
);

export const AuditLogStorageIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Ellipse cx="12" cy="6" rx="7" ry="3" />
    <Path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
  </Svg>
);

export const AdminProfileIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Circle cx="12" cy="8.5" r="3.5" />
    <Path d="M5 20c.8-3.8 3.6-5.5 7-5.5s6.2 1.7 7 5.5" />
  </Svg>
);

export const MenuIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Path d="M4 6h16M4 12h16M4 18h16" />
  </Svg>
);

export const CloseIcon: React.FC<AdminIconProps> = ({ size = 20, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Path d="M18 6L6 18M6 6l12 12" />
  </Svg>
);

export const SearchIcon: React.FC<AdminIconProps> = ({ size = 18, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Circle cx="11" cy="11" r="7" />
    <Path d="M21 21l-4.35-4.35" />
  </Svg>
);

export const ChevronDownIcon: React.FC<AdminIconProps> = ({ size = 16, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Path d="M6 9l6 6 6-6" />
  </Svg>
);

export const CheckIcon: React.FC<AdminIconProps> = ({ size = 16, color = 'currentColor', ...props }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <Path d="M20 6L9 17l-5-5" />
  </Svg>
);
