import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SuperAdminTheme } from '../theme';
import {
  DashboardIcon,
  LiveAttendanceIcon,
  StudentsFacultyIcon,
  DepartmentsIcon,
  TimetableClassesIcon,
  HolidaysSaturdaysIcon,
  AttendanceLogsIcon,
  SectionTransfersIcon,
  SubstitutionsIcon,
  AuditLogStorageIcon,
  AdminProfileIcon,
} from './AdminIcons';

export type SuperAdminScreenKey =
  | 'Dashboard'
  | 'LiveAttendance'
  | 'StudentsFaculty'
  | 'Departments'
  | 'TimetableClasses'
  | 'HolidaysSaturdays'
  | 'AttendanceLogs'
  | 'SectionTransfers'
  | 'Substitutions'
  | 'AuditLogStorage'
  | 'AdminProfile';

interface NavItemDef {
  key: SuperAdminScreenKey;
  label: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
}

interface NavGroupDef {
  heading: string;
  items: NavItemDef[];
}

const NAV_GROUPS: NavGroupDef[] = [
  {
    heading: 'OVERVIEW',
    items: [
      { key: 'Dashboard', label: 'Dashboard', icon: DashboardIcon },
      { key: 'LiveAttendance', label: 'Live attendance', icon: LiveAttendanceIcon },
    ],
  },
  {
    heading: 'PEOPLE AND PLACES',
    items: [
      { key: 'StudentsFaculty', label: 'Students & faculty', icon: StudentsFacultyIcon },
      { key: 'Departments', label: 'Departments', icon: DepartmentsIcon },
    ],
  },
  {
    heading: 'ACADEMICS',
    items: [
      { key: 'Timetable & classes' as any, label: 'Timetable & classes', icon: TimetableClassesIcon, key_alias: 'TimetableClasses' },
      { key: 'HolidaysSaturdays', label: 'Holidays & Saturdays', icon: HolidaysSaturdaysIcon },
      { key: 'AttendanceLogs', label: 'Attendance logs', icon: AttendanceLogsIcon },
    ].map((it: any) => ({
      key: (it.key_alias || it.key) as SuperAdminScreenKey,
      label: it.label,
      icon: it.icon,
    })),
  },
  {
    heading: 'OPERATIONS',
    items: [
      { key: 'SectionTransfers', label: 'Section transfers', icon: SectionTransfersIcon },
      { key: 'Substitutions', label: 'Substitutions', icon: SubstitutionsIcon },
    ],
  },
  {
    heading: 'SYSTEM',
    items: [
      { key: 'AuditLogStorage', label: 'Audit log & storage', icon: AuditLogStorageIcon },
      { key: 'AdminProfile', label: 'Admin profile', icon: AdminProfileIcon },
    ],
  },
];

interface SuperAdminSidebarProps {
  activeScreen: SuperAdminScreenKey;
  onSelectScreen: (screen: SuperAdminScreenKey) => void;
}

export const SuperAdminSidebar: React.FC<SuperAdminSidebarProps> = ({
  activeScreen,
  onSelectScreen,
}) => {
  return (
    <View style={styles.sidebar}>
      {/* Brand Header */}
      <View style={styles.brandRow}>
        <View style={styles.marigoldDot} />
        <Text style={styles.brandText}>Campus ERP</Text>
      </View>

      {/* Nav Groups */}
      <ScrollView
        style={styles.navScroll}
        contentContainerStyle={styles.navScrollContent}
        showsVerticalScrollIndicator={false}
      >
        {NAV_GROUPS.map((group) => (
          <View key={group.heading} style={styles.groupContainer}>
            <Text style={styles.groupHeading}>{group.heading}</Text>
            {group.items.map((item) => {
              const isActive = activeScreen === item.key;
              const IconComponent = item.icon;
              const iconColor = isActive ? SuperAdminTheme.marigold : SuperAdminTheme.sidebarIdle;

              return (
                <TouchableOpacity
                  key={item.key}
                  style={[
                    styles.navItem,
                    isActive && styles.navItemActive,
                  ]}
                  onPress={() => onSelectScreen(item.key)}
                  activeOpacity={0.8}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={item.label}
                >
                  {/* Left edge 3px marigold bar when active */}
                  {isActive && <View style={styles.activeEdgeBar} />}

                  <View style={styles.iconContainer}>
                    <IconComponent size={20} color={iconColor} />
                  </View>
                  <Text
                    style={[
                      styles.navLabel,
                      isActive ? styles.navLabelActive : styles.navLabelIdle,
                    ]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    width: 250,
    backgroundColor: SuperAdminTheme.sidebarGreen,
    height: '100%',
    paddingTop: 28,
    paddingHorizontal: 16,
    flexShrink: 0,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    marginBottom: 28,
  },
  marigoldDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: SuperAdminTheme.marigold,
    marginRight: 10,
  },
  brandText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: SuperAdminTheme.fontHeading,
    letterSpacing: -0.3,
  },
  navScroll: {
    flex: 1,
  },
  navScrollContent: {
    paddingBottom: 32,
  },
  groupContainer: {
    marginBottom: 20,
  },
  groupHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: SuperAdminTheme.sidebarHeader,
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  navItemActive: {
    backgroundColor: SuperAdminTheme.sidebarSelected,
  },
  activeEdgeBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: SuperAdminTheme.marigold,
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
  },
  iconContainer: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  navLabel: {
    fontSize: 14,
    fontFamily: SuperAdminTheme.fontBody,
  },
  navLabelIdle: {
    color: SuperAdminTheme.sidebarIdle,
    fontWeight: '500',
  },
  navLabelActive: {
    color: SuperAdminTheme.marigold,
    fontWeight: '700',
  },
});
