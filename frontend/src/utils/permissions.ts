import { User, UserRole } from '../types/auth';

export type ScreenId =
  // Shared
  | 'Profile'
  | 'Notifications'
  // Super Admin
  | 'SuperAdminDashboard'
  | 'SuperAdminStaff'
  | 'SuperAdminDepartments'
  | 'SuperAdminClasses'
  | 'SuperAdminStudents'
  | 'SuperAdminAttendance'
  | 'SuperAdminStorage'
  | 'SuperAdminTransfers'
  | 'SuperAdminSubstitutions'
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
  | 'HODStaff'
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
 * Navigation items permitted for SUPER ADMIN.
 */
export const SUPERADMIN_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'SuperAdminDashboard',
    label: 'Dashboard',
    iconName: 'grid-outline',
    activeIconName: 'grid',
  },
  {
    id: 'SuperAdminStudents',
    label: 'Live Attendance',
    iconName: 'pulse-outline',
    activeIconName: 'pulse',
  },
  {
    id: 'SuperAdminClasses',
    label: 'Timetable & Classes',
    iconName: 'calendar-outline',
    activeIconName: 'calendar',
  },
  {
    id: 'SuperAdminStaff',
    label: 'Students & Faculty',
    iconName: 'people-outline',
    activeIconName: 'people',
  },
  {
    id: 'SuperAdminTransfers',
    label: 'Section Transfers',
    iconName: 'swap-horizontal-outline',
    activeIconName: 'swap-horizontal',
  },
  {
    id: 'SuperAdminSubstitutions',
    label: 'Substitutions & Cover',
    iconName: 'git-branch-outline',
    activeIconName: 'git-branch',
  },
  {
    id: 'SuperAdminAttendance',
    label: 'Holidays & Saturdays',
    iconName: 'sunny-outline',
    activeIconName: 'sunny',
  },
  {
    id: 'SuperAdminStorage',
    label: 'Audit Log & Storage',
    iconName: 'shield-checkmark-outline',
    activeIconName: 'shield-checkmark',
  },
  {
    id: 'SuperAdminDepartments',
    label: 'Department Settings',
    iconName: 'business-outline',
    activeIconName: 'business',
  },
  {
    id: 'Profile',
    label: 'Admin Profile',
    iconName: 'person-outline',
    activeIconName: 'person',
  },
];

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
    iconName: 'reader-outline',
    activeIconName: 'reader',
  },
  {
    id: 'History',
    label: 'History',
    iconName: 'time-outline',
    activeIconName: 'time',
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
    iconName: 'reader-outline',
    activeIconName: 'reader',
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
 * Navigation items permitted for HOD - Matching 4-tab Mobile Queue Design (Image 1)
 */
export const HOD_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'AttendanceReviews',
    label: 'Queue',
    iconName: 'home-outline',
    activeIconName: 'home',
  },
  {
    id: 'Classes',
    label: 'Department',
    iconName: 'reader-outline',
    activeIconName: 'reader',
  },
  {
    id: 'HODReports',
    label: 'History',
    iconName: 'time-outline',
    activeIconName: 'time',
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
    case 'SUPERADMIN':
      return SUPERADMIN_NAV_ITEMS;
    case 'PRINCIPAL':
      return PRINCIPAL_NAV_ITEMS;
    case 'HOD':
      return HOD_NAV_ITEMS;
    case 'FACULTY':
    default: {
      if (user.isCC && user.ccClassId) {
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
    case 'SUPERADMIN':
      return 'SuperAdminDashboard';
    case 'PRINCIPAL':
      return 'PrincipalHome';
    case 'HOD':
      return 'AttendanceReviews';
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
 */
export const canUserAccessScreen = (user: User | null, screenId: ScreenId): boolean => {
  if (!user || user.membershipStatus !== 'APPROVED') return false;

  // Super Admin has master authorization to all screens
  if (user.role === 'SUPERADMIN') return true;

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
      'HODStaff',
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
 * Check if the user has permission to directly register/onboard new faculty.
 * Department HODs have direct authority to onboard faculty for their own department.
 * Super Admin has college-wide onboarding permission.
 */
export const canRegisterFaculty = (user: User | null): boolean => {
  if (!user || user.membershipStatus !== 'APPROVED') return false;
  return user.role === 'HOD' || user.role === 'SUPERADMIN';
};

/**
 * Human-readable screen title for header.
 */
export const getScreenTitle = (screenId: ScreenId, user: User | null): { title: string; subtitle?: string } => {
  const isCC = isActiveClassCoordinator(user);

  switch (screenId) {
    // Super Admin Screens
    case 'SuperAdminDashboard':
      return {
        title: 'Good morning.',
        subtitle: 'Tuesday, 13 Oct 2026 · All departments',
      };
    case 'SuperAdminStaff':
      return {
        title: 'Students & Faculty',
        subtitle: 'Manage rosters, enrollments, and teaching assignments',
      };
    case 'SuperAdminDepartments':
      return {
        title: 'Department Settings',
        subtitle: 'All 21 Academic Engineering & Management departments',
      };
    case 'SuperAdminClasses':
      return {
        title: 'Timetable & Classes',
        subtitle: 'Import timetable CSV, manage class sections, and assign coordinators',
      };
    case 'SuperAdminStudents':
      return {
        title: 'Live Attendance',
        subtitle: 'Real-time department, year, and section attendance tracking',
      };
    case 'SuperAdminAttendance':
      return {
        title: 'Holidays & Working Saturdays',
        subtitle: 'Academic calendar, institutional non-working days, and compensatory shifts',
      };
    case 'SuperAdminTransfers':
      return {
        title: 'Section Transfers',
        subtitle: 'Student class and section reallocation requests initiated by Class Coordinators',
      };
    case 'SuperAdminSubstitutions':
      return {
        title: 'Faculty Substitutions & Coverage',
        subtitle: 'Daily period coverage allocations, substitute assignments, and leave tracking',
      };
    case 'SuperAdminStorage':
      return {
        title: 'Audit Log & Storage',
        subtitle: 'Immutable trace of attendance modifications, approvals, and system state',
      };

    // CC Screens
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
    case 'HODStaff':
      return {
        title: 'Department Staff',
        subtitle: 'Faculty directory, roles & CC assignments',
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
