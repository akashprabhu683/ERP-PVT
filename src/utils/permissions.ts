import { User, UserRole } from '../types/auth';

export type ScreenId =
  // Shared
  | 'Profile'
  | 'Notifications'
  // Faculty
  | 'FacultyHome'
  | 'Attendance'
  | 'History'
  // CC (Faculty + isCC)
  | 'CCHome'
  | 'CCSchedule'
  | 'CCDashboard'
  | 'CCRoster'
  | 'CCImport'
  | 'CCTransfers'
  | 'CCAttendanceOversight'
  // HOD
  | 'HODHome'
  | 'AttendanceReviews'
  | 'Classes'
  | 'Timetable'
  | 'Substitution'
  | 'HODReports'
  | 'MembershipApproval'
  | 'TransferApproval'
  // Principal
  | 'PrincipalHome'
  | 'Departments'
  | 'PrincipalAttendance'
  | 'PrincipalReports';

export interface NavItemConfig {
  id: ScreenId;
  label: string;
  iconName: string;
  activeIconName: string;
  badgeCount?: number;
  isCCFeature?: boolean;
  isReadOnly?: boolean;
}

/**
 * Navigation items permitted for FACULTY.
 */
export const FACULTY_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'FacultyHome',
    label: 'Home',
    iconName: 'home-outline',
    activeIconName: 'home',
  },
  {
    id: 'Attendance',
    label: 'Attendance',
    iconName: 'checkbox-outline',
    activeIconName: 'checkbox',
  },
  {
    id: 'History',
    label: 'History',
    iconName: 'time-outline',
    activeIconName: 'time',
  },
  {
    id: 'Notifications',
    label: 'Notifications',
    iconName: 'notifications-outline',
    activeIconName: 'notifications',
    badgeCount: 2,
  },
  {
    id: 'Profile',
    label: 'Profile',
    iconName: 'person-outline',
    activeIconName: 'person',
  },
];

/**
 * Navigation items permitted for CLASS COORDINATOR (CC).
 * 5 primary navigation tabs:
 * 1. Home (Today's attendance %, Leave & OD students)
 * 2. Attendance (Period-based attendance marker)
 * 3. Schedule (Class period schedule)
 * 4. Reviews / Oversight (Class attendance list, Approve, Edit, Send to HOD)
 * 5. Profile (CC Profile section)
 */
export const CC_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'CCHome',
    label: 'Home',
    iconName: 'home-outline',
    activeIconName: 'home',
  },
  {
    id: 'Attendance',
    label: 'Attendance',
    iconName: 'checkbox-outline',
    activeIconName: 'checkbox',
  },
  {
    id: 'CCSchedule',
    label: 'Schedule',
    iconName: 'calendar-outline',
    activeIconName: 'calendar',
  },
  {
    id: 'CCAttendanceOversight',
    label: 'Reviews',
    iconName: 'document-text-outline',
    activeIconName: 'document-text',
    badgeCount: 2,
  },
  {
    id: 'Profile',
    label: 'Profile',
    iconName: 'person-outline',
    activeIconName: 'person',
  },
];

/**
 * Legacy extra CC items (if needed)
 */
export const CC_EXTRA_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'CCDashboard',
    label: 'CC Tools',
    iconName: 'shield-outline',
    activeIconName: 'shield',
    isCCFeature: true,
  },
];

/**
 * Navigation items permitted for HOD.
 * Total 8 destinations.
 */
export const HOD_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'HODHome',
    label: 'Home',
    iconName: 'home-outline',
    activeIconName: 'home',
  },
  {
    id: 'AttendanceReviews',
    label: 'Reviews',
    iconName: 'checkmark-circle-outline',
    activeIconName: 'checkmark-circle',
    badgeCount: 3,
  },
  {
    id: 'MembershipApproval',
    label: 'Approvals',
    iconName: 'person-add-outline',
    activeIconName: 'person-add',
  },
  {
    id: 'Classes',
    label: 'Classes',
    iconName: 'school-outline',
    activeIconName: 'school',
  },
  {
    id: 'Timetable',
    label: 'Timetable',
    iconName: 'calendar-outline',
    activeIconName: 'calendar',
  },
  {
    id: 'Substitution',
    label: 'Substitution',
    iconName: 'swap-horizontal-outline',
    activeIconName: 'swap-horizontal',
  },
  {
    id: 'HODReports',
    label: 'Reports',
    iconName: 'bar-chart-outline',
    activeIconName: 'bar-chart',
  },
  {
    id: 'Notifications',
    label: 'Alerts',
    iconName: 'notifications-outline',
    activeIconName: 'notifications',
    badgeCount: 4,
  },
  {
    id: 'Profile',
    label: 'Profile',
    iconName: 'person-outline',
    activeIconName: 'person',
  },
];

/**
 * Navigation items permitted for PRINCIPAL.
 * All destinations are Read-Only oversight views.
 */
export const PRINCIPAL_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'PrincipalHome',
    label: 'Home',
    iconName: 'home-outline',
    activeIconName: 'home',
    isReadOnly: true,
  },
  {
    id: 'Departments',
    label: 'Departments',
    iconName: 'business-outline',
    activeIconName: 'business',
    isReadOnly: true,
  },
  {
    id: 'PrincipalAttendance',
    label: 'Attendance',
    iconName: 'checkbox-outline',
    activeIconName: 'checkbox',
    isReadOnly: true,
  },
  {
    id: 'PrincipalReports',
    label: 'Reports',
    iconName: 'bar-chart-outline',
    activeIconName: 'bar-chart',
    isReadOnly: true,
  },
  {
    id: 'Notifications',
    label: 'Alerts',
    iconName: 'notifications-outline',
    activeIconName: 'notifications',
    isReadOnly: true,
    badgeCount: 5,
  },
  {
    id: 'Profile',
    label: 'Profile',
    iconName: 'person-outline',
    activeIconName: 'person',
    isReadOnly: true,
  },
];

/**
 * Get navigation configuration list tailored to the authenticated user's role.
 */
export const getNavItemsForUser = (user: User | null): NavItemConfig[] => {
  if (!user || user.membershipStatus !== 'APPROVED') return [];

  switch (user.role) {
    case 'PRINCIPAL':
      return PRINCIPAL_NAV_ITEMS;
    case 'HOD':
      return HOD_NAV_ITEMS;
    case 'FACULTY':
    default: {
      if (user.isCC && user.ccClassId) {
        // CC gets the dedicated 5-tab CC navigation
        return CC_NAV_ITEMS;
      }
      return FACULTY_NAV_ITEMS;
    }
  }
};

/**
 * Get the initial default landing screen for a user based on role.
 */
export const getDefaultScreenForUser = (user: User | null): ScreenId => {
  if (!user) return 'FacultyHome';
  switch (user.role) {
    case 'PRINCIPAL':
      return 'PrincipalHome';
    case 'HOD':
      return 'HODHome';
    case 'FACULTY':
    default:
      if (user.isCC && user.ccClassId) {
        return 'CCHome';
      }
      return 'FacultyHome';
  }
};

/**
 * Centralized Route Guard check.
 * Verifies whether the specified role has permission to access a screen.
 */
export const canUserAccessScreen = (user: User | null, screenId: ScreenId): boolean => {
  if (!user || user.membershipStatus !== 'APPROVED') return false;

  // Shared routes
  if (screenId === 'Profile' || screenId === 'Notifications') return true;

  if (user.role === 'PRINCIPAL') {
    return ['PrincipalHome', 'Departments', 'PrincipalAttendance', 'PrincipalReports'].includes(screenId);
  }

  if (user.role === 'HOD') {
    return [
      'HODHome',
      'AttendanceReviews',
      'Classes',
      'Timetable',
      'Substitution',
      'HODReports',
      'MembershipApproval',
      'TransferApproval',
    ].includes(screenId);
  }

  if (user.role === 'FACULTY') {
    const facultyScreens = ['FacultyHome', 'Attendance', 'History'];
    if (facultyScreens.includes(screenId)) return true;
    // CC-only screens
    const ccScreens = [
      'CCHome',
      'CCSchedule',
      'CCDashboard',
      'CCRoster',
      'CCImport',
      'CCTransfers',
      'CCAttendanceOversight',
    ];
    if (ccScreens.includes(screenId)) {
      return user.isCC === true && !!user.ccClassId;
    }
  }

  return false;
};

/**
 * Check if the user is an active Class Coordinator.
 */
export const isActiveClassCoordinator = (user: User | null): boolean => {
  return !!user && user.role === 'FACULTY' && user.isCC === true && !!user.ccClassId;
};

/**
 * Human-readable screen title for header.
 */
export const getScreenTitle = (screenId: ScreenId, user: User | null): { title: string; subtitle?: string } => {
  const isCC = isActiveClassCoordinator(user);

  switch (screenId) {
    case 'CCHome':
      return {
        title: `CC OF ${user?.ccClassId || 'III CSE A'}`,
        subtitle: `${user?.fullName || 'Punitha'} • Class Coordinator`,
      };
    case 'CCSchedule':
      return {
        title: 'Class Period Schedule',
        subtitle: `${user?.ccClassId || 'III CSE A'} • Weekly Master Timetable`,
      };
    case 'FacultyHome':
      return {
        title: 'Faculty Portal',
        subtitle: isCC ? `Class Coordinator • ${user?.ccClassId}` : user?.departmentName || 'Campus ERP',
      };
    case 'Attendance':
      return {
        title: 'Roll Call & Attendance',
        subtitle: isCC ? `Class: ${user?.ccClassId || 'III CSE A'} • Period Attendance` : 'Select Period & Mark Roll Call',
      };
    case 'History':
      return {
        title: 'Attendance History',
        subtitle: 'Session logs & student attendance records',
      };
    case 'CCDashboard':
      return {
        title: 'Class Coordinator',
        subtitle: `${user?.ccClassId || 'CC'} • Dashboard`,
      };
    case 'CCRoster':
      return {
        title: 'Class Roster',
        subtitle: `${user?.ccClassId || 'III CSE A'} • Student Roster Management`,
      };
    case 'CCImport':
      return {
        title: 'Import Students',
        subtitle: 'Excel / CSV bulk student import',
      };
    case 'CCTransfers':
      return {
        title: 'Section Transfers',
        subtitle: 'Transfer requests & HOD decisions',
      };
    case 'CCAttendanceOversight':
      return {
        title: 'Class Attendance Oversight',
        subtitle: `${user?.ccClassId || 'III CSE A'} • Approve, Edit & Send to HOD`,
      };
    case 'HODHome':
      return {
        title: 'Department Overview',
        subtitle: `${user?.departmentName || 'HOD Portal'} • Administration`,
      };
    case 'AttendanceReviews':
      return {
        title: 'Attendance Reviews',
        subtitle: 'Pending faculty attendance submission approvals',
      };
    case 'Classes':
      return {
        title: 'Department Classes',
        subtitle: 'Course batches, sections & faculty allocations',
      };
    case 'Timetable':
      return {
        title: 'Department Timetable',
        subtitle: 'Weekly schedule & lab session allocation',
      };
    case 'Substitution':
      return {
        title: 'Faculty Substitution',
        subtitle: 'Manage duty leave & class coverage',
      };
    case 'HODReports':
      return {
        title: 'Department Reports',
        subtitle: 'Attendance percentages & student shortage alerts',
      };
    case 'MembershipApproval':
      return {
        title: 'Faculty Registrations',
        subtitle: 'Approve or reject department membership requests',
      };
    case 'TransferApproval':
      return {
        title: 'Section Transfer Requests',
        subtitle: 'Review CC-submitted student section transfer requests',
      };
    case 'PrincipalHome':
      return {
        title: 'Executive Oversight',
        subtitle: 'College-Wide Live Academic Operations [READ-ONLY]',
      };
    case 'Departments':
      return {
        title: 'College Departments',
        subtitle: '10 Academic Departments Directory [READ-ONLY]',
      };
    case 'PrincipalAttendance':
      return {
        title: 'College Attendance Oversight',
        subtitle: 'Institution-wide roll calls & session records [READ-ONLY]',
      };
    case 'PrincipalReports':
      return {
        title: 'Institutional Analytics',
        subtitle: 'College-wide trends & accreditation audits [READ-ONLY]',
      };
    case 'Notifications':
      return {
        title: 'Campus Notifications',
        subtitle: 'Broadcasts, approval alerts & reminders',
      };
    case 'Profile':
      return {
        title: 'Staff Profile',
        subtitle: 'Institutional credentials & device sync status',
      };
    default:
      return { title: 'Campus ERP' };
  }
};
