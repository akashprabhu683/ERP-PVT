import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  useWindowDimensions,
  Modal,
  TouchableOpacity,
} from 'react-native';
import { Colors, Spacing } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import {
  ScreenId,
  getNavItemsForUser,
  getDefaultScreenForUser,
  getScreenTitle,
} from '../../utils/permissions';
import { AppHeader } from './AppHeader';
import { SidebarNav } from './SidebarNav';
import { BottomNav } from './BottomNav';
import { ProfileMenuModal } from './ProfileMenuModal';
import { RouteGuard } from './RouteGuard';
import { TeachingAssignment, AttendanceSession } from '../../types/attendance';

// Screens — use the Phase-3 FacultyHomeScreen (not the legacy HomeScreen)
import { FacultyHomeScreen } from '../../screens/FacultyHomeScreen';
import { AttendanceScreen } from '../../screens/AttendanceScreen';
import { HistoryScreen } from '../../screens/HistoryScreen';
import { ProfileScreen } from '../../screens/ProfileScreen';
import { NotificationsScreen } from '../../screens/common/NotificationsScreen';

// HOD Screens
import { HODHomeScreen } from '../../screens/hod/HODHomeScreen';
import { AttendanceReviewsScreen } from '../../screens/hod/AttendanceReviewsScreen';
import { ClassesScreen } from '../../screens/hod/ClassesScreen';
import { HODStaffScreen } from '../../screens/hod/HODStaffScreen';
import { TimetableScreen } from '../../screens/hod/TimetableScreen';
import { SubstitutionScreen } from '../../screens/hod/SubstitutionScreen';
import { HODReportsScreen } from '../../screens/hod/HODReportsScreen';
import { MembershipApprovalScreen } from '../../screens/hod/MembershipApprovalScreen';
import { TransferApprovalScreen } from '../../screens/hod/TransferApprovalScreen';

// CC Screens
import { CCHomeScreen } from '../../screens/cc/CCHomeScreen';
import { CCScheduleScreen } from '../../screens/cc/CCScheduleScreen';
import { CCDashboardScreen } from '../../screens/cc/CCDashboardScreen';
import { CCRosterScreen } from '../../screens/cc/CCRosterScreen';
import { CCImportScreen } from '../../screens/cc/CCImportScreen';
import { CCTransfersScreen } from '../../screens/cc/CCTransfersScreen';
import { CCAttendanceOversightScreen } from '../../screens/cc/CCAttendanceOversightScreen';

// Principal Screens
import { PrincipalHomeScreen } from '../../screens/principal/PrincipalHomeScreen';
import { DepartmentsScreen } from '../../screens/principal/DepartmentsScreen';
import { CollegeAttendanceScreen } from '../../screens/principal/CollegeAttendanceScreen';
import { PrincipalReportsScreen } from '../../screens/principal/PrincipalReportsScreen';

// Super Admin Screens
import { SuperAdminDashboardScreen } from '../../superadmin/screens/SuperAdminDashboardScreen';
import { SuperAdminStaffScreen } from '../../superadmin/screens/SuperAdminStaffScreen';
import { SuperAdminDepartmentsScreen } from '../../superadmin/screens/SuperAdminDepartmentsScreen';
import { SuperAdminClassesScreen } from '../../superadmin/screens/SuperAdminClassesScreen';
import { SuperAdminStudentsScreen } from '../../superadmin/screens/SuperAdminStudentsScreen';
import { SuperAdminAttendanceScreen } from '../../superadmin/screens/SuperAdminAttendanceScreen';
import { SuperAdminStorageScreen } from '../../superadmin/screens/SuperAdminStorageScreen';
import { SuperAdminTransfersScreen } from '../../superadmin/screens/SuperAdminTransfersScreen';
import { SuperAdminSubstitutionsScreen } from '../../superadmin/screens/SuperAdminSubstitutionsScreen';

export const AppShell: React.FC = () => {
  const { currentUser } = useAuth();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 760;

  // Navigation Items according to current user role
  const navItems = getNavItemsForUser(currentUser);
  const defaultScreen = getDefaultScreenForUser(currentUser);

  const [activeScreen, setActiveScreen] = useState<ScreenId>(defaultScreen);
  const [profileMenuVisible, setProfileMenuVisible] = useState(false);
  const [mobileMenuVisible, setMobileMenuVisible] = useState(false);

  // Cross-screen navigation state for the faculty correction workflow
  // When faculty clicks "Correct" on a rejected session, we carry the assignment + session into AttendanceScreen
  const [pendingCorrectionAssignment, setPendingCorrectionAssignment] = useState<TeachingAssignment | undefined>(undefined);
  const [pendingCorrectionSession, setPendingCorrectionSession] = useState<AttendanceSession | undefined>(undefined);

  // If user role changes (e.g. switched from Faculty to HOD or Principal), reset activeScreen
  useEffect(() => {
    setActiveScreen(getDefaultScreenForUser(currentUser));
    // Clear any lingering correction state on role/user switch
    setPendingCorrectionAssignment(undefined);
    setPendingCorrectionSession(undefined);
  }, [currentUser?.role, currentUser?.staffId]);

  const navigateToAttendance = (assignment?: TeachingAssignment, sessionToCorrect?: AttendanceSession) => {
    setPendingCorrectionAssignment(assignment);
    setPendingCorrectionSession(sessionToCorrect);
    setActiveScreen('Attendance');
  };

  // Role-aware notification badge count
  const notificationBadgeCount = (() => {
    if (!currentUser || activeScreen === 'Notifications') return 0;
    if (currentUser.role === 'PRINCIPAL') return 5;
    if (currentUser.role === 'HOD') return 4;
    return 2; // Faculty / CC
  })();

  const { title, subtitle } = getScreenTitle(activeScreen, currentUser);

  const renderActiveScreenContent = () => {
    switch (activeScreen) {
      // CC dedicated 5-tab views
      case 'CCHome':
        return (
          <CCHomeScreen
            onNavigateToAttendance={() => setActiveScreen('Attendance')}
            onNavigateToSchedule={() => setActiveScreen('CCSchedule')}
            onNavigateToOversight={() => setActiveScreen('CCAttendanceOversight')}
            onNavigateToProfile={() => setActiveScreen('Profile')}
            onNavigateToNotifications={() => setActiveScreen('Notifications')}
            onNavigateToRoster={() => setActiveScreen('CCRoster')}
            onNavigateToTransfers={() => setActiveScreen('CCTransfers')}
            onNavigateToImport={() => setActiveScreen('CCImport')}
          />
        );
      case 'CCSchedule':
        return (
          <CCScheduleScreen
            onNavigateToAttendance={() => setActiveScreen('Attendance')}
          />
        );

      // Faculty views
      case 'FacultyHome':
        return (
          <FacultyHomeScreen
            onNavigateToAttendance={navigateToAttendance}
            onNavigateToHistory={() => setActiveScreen('History')}
            onNavigateToAvailability={() => setActiveScreen('Notifications')}
            onNavigateToNotifications={() => setActiveScreen('Notifications')}
          />
        );
        case 'Attendance':
          return (
            <AttendanceScreen
              selectedAssignment={pendingCorrectionAssignment ?? null}
              sessionToCorrect={pendingCorrectionSession ?? null}
              onSessionSubmitted={() => {
                // Clear correction state and return home
                setPendingCorrectionAssignment(undefined);
                setPendingCorrectionSession(undefined);
                setActiveScreen(currentUser?.isCC ? 'CCHome' : 'FacultyHome');
              }}
              onNavigateBack={() => {
                setPendingCorrectionAssignment(undefined);
                setPendingCorrectionSession(undefined);
                setActiveScreen(currentUser?.isCC ? 'CCHome' : 'FacultyHome');
              }}
            />
          );
      case 'History':
        return (
          <HistoryScreen
            onNavigateToCorrection={(session, assignment) => navigateToAttendance(assignment, session)}
          />
        );

      // CC extra views (Faculty + isCC)
      case 'CCDashboard':
        return (
          <CCDashboardScreen
            onNavigateTo={(screen) => setActiveScreen(screen)}
          />
        );
      case 'CCRoster':
        return <CCRosterScreen />;
      case 'CCImport':
        return <CCImportScreen />;
      case 'CCTransfers':
        return <CCTransfersScreen />;
      case 'CCAttendanceOversight':
        return <CCAttendanceOversightScreen />;

      // HOD views
      case 'HODHome':
        return <HODHomeScreen onNavigateTo={(screen) => setActiveScreen(screen)} />;
      case 'AttendanceReviews':
        return <AttendanceReviewsScreen />;
      case 'Classes':
        return <ClassesScreen />;
      case 'HODStaff':
        return <HODStaffScreen />;
      case 'Timetable':
        return <TimetableScreen />;
      case 'Substitution':
        return <SubstitutionScreen />;
      case 'HODReports':
        return <HODReportsScreen />;
      case 'MembershipApproval':
        return <MembershipApprovalScreen />;
      case 'TransferApproval':
        return <TransferApprovalScreen />;

      // Super Admin views
      case 'SuperAdminDashboard':
        return <SuperAdminDashboardScreen onNavigateTo={(screen) => setActiveScreen(screen)} />;
      case 'SuperAdminStaff':
        return <SuperAdminStaffScreen />;
      case 'SuperAdminDepartments':
        return <SuperAdminDepartmentsScreen />;
      case 'SuperAdminClasses':
        return <SuperAdminClassesScreen />;
      case 'SuperAdminStudents':
        return <SuperAdminStudentsScreen />;
      case 'SuperAdminAttendance':
        return <SuperAdminAttendanceScreen />;
      case 'SuperAdminTransfers':
        return <SuperAdminTransfersScreen />;
      case 'SuperAdminSubstitutions':
        return <SuperAdminSubstitutionsScreen />;
      case 'SuperAdminStorage':
        return <SuperAdminStorageScreen />;

      // Principal views
      case 'PrincipalHome':
        return <PrincipalHomeScreen onNavigateTo={(screen) => setActiveScreen(screen)} />;
      case 'Departments':
        return <DepartmentsScreen />;
      case 'PrincipalAttendance':
        return <CollegeAttendanceScreen />;
      case 'PrincipalReports':
        return <PrincipalReportsScreen />;

      // Shared views
      case 'Notifications':
        return <NotificationsScreen onNavigateTo={(screen) => setActiveScreen(screen)} />;
      case 'Profile':
        return <ProfileScreen />;

      default:
        return (
          <FacultyHomeScreen
            onNavigateToAttendance={navigateToAttendance}
            onNavigateToHistory={() => setActiveScreen('History')}
            onNavigateToAvailability={() => setActiveScreen('Notifications')}
            onNavigateToNotifications={() => setActiveScreen('Notifications')}
          />
        );
    }
  };

  return (
    <View style={styles.shell}>
      {/* Desktop Layout: Left Sidebar + Right Content */}
      <View style={styles.body}>
        {isDesktop && (
          <SidebarNav
            navItems={navItems}
            activeScreen={activeScreen}
            onSelectScreen={(screen) => setActiveScreen(screen)}
            onOpenProfileMenu={() => setProfileMenuVisible(true)}
          />
        )}

        {/* Main Content Area */}
        <View style={styles.contentArea}>
          {(isDesktop || (activeScreen !== 'FacultyHome' && activeScreen !== 'Attendance' && activeScreen !== 'AttendanceReviews')) && (
            <AppHeader
              title={title}
              subtitle={subtitle}
              onOpenProfileMenu={() => setProfileMenuVisible(true)}
              onOpenNotifications={() => setActiveScreen('Notifications')}
              unreadNotificationsCount={notificationBadgeCount}
              onOpenMenu={() => setMobileMenuVisible(true)}
            />
          )}

          <View style={styles.screenWrapper}>
            <RouteGuard
              screenId={activeScreen}
              onNavigateHome={() => setActiveScreen(getDefaultScreenForUser(currentUser))}
            >
              {renderActiveScreenContent()}
            </RouteGuard>
          </View>
        </View>
      </View>

      {/* Mobile Drawer Navigation Modal (below 760px) */}
      {!isDesktop && (
        <Modal
          visible={mobileMenuVisible}
          animationType="fade"
          transparent
          onRequestClose={() => setMobileMenuVisible(false)}
        >
          <View style={styles.mobileDrawerOverlay}>
            <TouchableOpacity
              style={styles.mobileDrawerBackdrop}
              activeOpacity={1}
              onPress={() => setMobileMenuVisible(false)}
            />
            <View style={styles.mobileDrawerContent}>
              <SidebarNav
                navItems={navItems}
                activeScreen={activeScreen}
                onSelectScreen={(screen) => {
                  setActiveScreen(screen);
                  setMobileMenuVisible(false);
                }}
                onOpenProfileMenu={() => {
                  setMobileMenuVisible(false);
                  setProfileMenuVisible(true);
                }}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Mobile Layout: Bottom Navigation Bar */}
      {!isDesktop && (
        <BottomNav
          navItems={navItems}
          activeScreen={activeScreen}
          onSelectScreen={(screen) => setActiveScreen(screen)}
          onOpenProfileMenu={() => setProfileMenuVisible(true)}
        />
      )}

      {/* Global Profile & Switch Role Modal */}
      <ProfileMenuModal
        visible={profileMenuVisible}
        onClose={() => setProfileMenuVisible(false)}
        onNavigateToProfile={() => setActiveScreen('Profile')}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: Colors.background,
    height: '100%',
  },
  body: {
    flex: 1,
    flexDirection: 'row',
  },
  contentArea: {
    flex: 1,
    flexDirection: 'column',
    overflow: 'hidden',
    minHeight: 0,
  },
  screenWrapper: {
    flex: 1,
    backgroundColor: Colors.background,
    minHeight: 0,
  },
  mobileDrawerOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  mobileDrawerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 42, 39, 0.65)',
  },
  mobileDrawerContent: {
    width: 280,
    backgroundColor: Colors.surface,
    height: '100%',
  },
});

