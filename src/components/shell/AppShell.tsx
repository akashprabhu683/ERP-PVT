import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Colors } from '../../theme/colors';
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

// Screens
import { HomeScreen as FacultyHomeScreen } from '../../screens/HomeScreen';
import { AttendanceScreen } from '../../screens/AttendanceScreen';
import { HistoryScreen } from '../../screens/HistoryScreen';
import { ProfileScreen } from '../../screens/ProfileScreen';
import { NotificationsScreen } from '../../screens/common/NotificationsScreen';

// HOD Screens
import { HODHomeScreen } from '../../screens/hod/HODHomeScreen';
import { AttendanceReviewsScreen } from '../../screens/hod/AttendanceReviewsScreen';
import { ClassesScreen } from '../../screens/hod/ClassesScreen';
import { TimetableScreen } from '../../screens/hod/TimetableScreen';
import { SubstitutionScreen } from '../../screens/hod/SubstitutionScreen';
import { HODReportsScreen } from '../../screens/hod/HODReportsScreen';
import { MembershipApprovalScreen } from '../../screens/hod/MembershipApprovalScreen';
import { TransferApprovalScreen } from '../../screens/hod/TransferApprovalScreen';

// CC Screens
import { CCDashboardScreen } from '../../screens/cc/CCDashboardScreen';
import { CCRosterScreen } from '../../screens/cc/CCRosterScreen';
import { CCImportScreen } from '../../screens/cc/CCImportScreen';
import { CCTransfersScreen } from '../../screens/cc/CCTransfersScreen';
import { CCAttendanceOversightScreen } from '../../screens/cc/CCAttendanceOversightScreen';

// Principal Screens
import { PrincipalHomeScreen } from '../../screens/principal/PrincipalHomeScreen';
import { DepartmentsScreen } from '../../screens/principal/DepartmentsScreen';
import { PrincipalReportsScreen } from '../../screens/principal/PrincipalReportsScreen';

export const AppShell: React.FC = () => {
  const { currentUser } = useAuth();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  // Navigation Items according to current user role
  const navItems = getNavItemsForUser(currentUser);
  const defaultScreen = getDefaultScreenForUser(currentUser);

  const [activeScreen, setActiveScreen] = useState<ScreenId>(defaultScreen);
  const [profileMenuVisible, setProfileMenuVisible] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // If user role changes (e.g. switched from Faculty to HOD or Principal), reset activeScreen
  useEffect(() => {
    setActiveScreen(getDefaultScreenForUser(currentUser));
  }, [currentUser?.role, currentUser?.staffId]);

  const { title, subtitle } = getScreenTitle(activeScreen, currentUser);

  const renderActiveScreenContent = () => {
    switch (activeScreen) {
      // Faculty views
      case 'FacultyHome':
        return (
          <FacultyHomeScreen
            onNavigateToAttendance={() => setActiveScreen('Attendance')}
          />
        );
      case 'Attendance':
        return (
          <AttendanceScreen
            onSessionSubmitted={() => setActiveScreen('FacultyHome')}
          />
        );
      case 'History':
        return <HistoryScreen />;

      // CC views (Faculty + isCC)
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

      // Principal views
      case 'PrincipalHome':
        return <PrincipalHomeScreen onNavigateTo={(screen) => setActiveScreen(screen)} />;
      case 'Departments':
        return <DepartmentsScreen />;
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
            onNavigateToAttendance={() => setActiveScreen('Attendance')}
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
          <AppHeader
            title={title}
            subtitle={subtitle}
            onOpenProfileMenu={() => setProfileMenuVisible(true)}
            onOpenNotifications={() => setActiveScreen('Notifications')}
            unreadNotificationsCount={activeScreen === 'Notifications' ? 0 : 2}
            onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            isSidebarOpen={isSidebarOpen}
          />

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
  },
  screenWrapper: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
