import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  useWindowDimensions,
  Modal,
  TouchableOpacity,
} from 'react-native';
import { SuperAdminTheme } from '../theme';
import { SuperAdminSidebar, SuperAdminScreenKey } from './SuperAdminSidebar';
import { SuperAdminHeader } from './SuperAdminHeader';
import { CloseIcon } from './AdminIcons';

// Screens
import { SuperAdminDashboardScreen } from '../screens/SuperAdminDashboardScreen';
import { SuperAdminDeptAttendanceScreen } from '../screens/SuperAdminDeptAttendanceScreen';
import { SuperAdminStaffScreen } from '../screens/SuperAdminStaffScreen';
import { SuperAdminDepartmentsScreen } from '../screens/SuperAdminDepartmentsScreen';
import { SuperAdminClassesScreen } from '../screens/SuperAdminClassesScreen';
import { SuperAdminHolidaysScreen } from '../screens/SuperAdminHolidaysScreen';
import { SuperAdminAttendanceLogsScreen } from '../screens/SuperAdminAttendanceLogsScreen';
import { SuperAdminTransfersScreen } from '../screens/SuperAdminTransfersScreen';
import { SuperAdminSubstitutionsScreen } from '../screens/SuperAdminSubstitutionsScreen';
import { SuperAdminStorageScreen } from '../screens/SuperAdminStorageScreen';
import { SuperAdminProfileScreen } from '../screens/SuperAdminProfileScreen';

interface ScreenMeta {
  title: string;
  subtitle: string;
}

const SCREEN_METAS: Record<SuperAdminScreenKey, ScreenMeta> = {
  Dashboard: {
    title: 'Dashboard',
    subtitle: 'Real-time overview of college attendance',
  },
  LiveAttendance: {
    title: 'Live attendance',
    subtitle: "Today's roll calls across all departments",
  },
  StudentsFaculty: {
    title: 'Students & faculty',
    subtitle: 'Accounts, roles, and pending approvals',
  },
  Departments: {
    title: 'Departments',
    subtitle: 'Academic units, heads, and current attendance',
  },
  TimetableClasses: {
    title: 'Timetable & classes',
    subtitle: 'Sections, class coordinators, and timetable grid',
  },
  HolidaysSaturdays: {
    title: 'Holidays & Saturdays',
    subtitle: 'Academic calendar and working Saturday schedules',
  },
  AttendanceLogs: {
    title: 'Attendance logs',
    subtitle: 'Finalized and submitted session history',
  },
  SectionTransfers: {
    title: 'Section transfers',
    subtitle: 'Student class transfer requests',
  },
  Substitutions: {
    title: 'Substitutions',
    subtitle: 'Coverage for absent faculty members',
  },
  AuditLogStorage: {
    title: 'Audit log & storage',
    subtitle: 'Who did what, and when',
  },
  AdminProfile: {
    title: 'Admin profile',
    subtitle: 'Your account and this device',
  },
};

export const SuperAdminShell: React.FC = () => {
  const [activeScreen, setActiveScreen] = useState<SuperAdminScreenKey>('Dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { width } = useWindowDimensions();
  const isMobile = width < 760;

  const handleSelectScreen = (key: SuperAdminScreenKey) => {
    setActiveScreen(key);
    if (isMobile) {
      setMobileMenuOpen(false);
    }
  };

  const renderActiveScreen = () => {
    switch (activeScreen) {
      case 'Dashboard':
        return <SuperAdminDashboardScreen onNavigateTo={(screen) => handleSelectScreen(screen as SuperAdminScreenKey)} />;
      case 'LiveAttendance':
        return <SuperAdminDeptAttendanceScreen />;
      case 'StudentsFaculty':
        return <SuperAdminStaffScreen />;
      case 'Departments':
        return <SuperAdminDepartmentsScreen />;
      case 'TimetableClasses':
        return <SuperAdminClassesScreen />;
      case 'HolidaysSaturdays':
        return <SuperAdminHolidaysScreen />;
      case 'AttendanceLogs':
        return <SuperAdminAttendanceLogsScreen />;
      case 'SectionTransfers':
        return <SuperAdminTransfersScreen />;
      case 'Substitutions':
        return <SuperAdminSubstitutionsScreen />;
      case 'AuditLogStorage':
        return <SuperAdminStorageScreen />;
      case 'AdminProfile':
        return <SuperAdminProfileScreen />;
      default:
        return <SuperAdminDashboardScreen />;
    }
  };

  const meta = SCREEN_METAS[activeScreen] || {
    title: 'Campus ERP',
    subtitle: 'Super Admin Portal',
  };

  return (
    <View style={styles.container}>
      {/* Desktop Sidebar (>= 760px) */}
      {!isMobile && (
        <SuperAdminSidebar
          activeScreen={activeScreen}
          onSelectScreen={handleSelectScreen}
        />
      )}

      {/* Mobile Drawer (< 760px) */}
      {isMobile && (
        <Modal
          visible={mobileMenuOpen}
          animationType="fade"
          transparent
          onRequestClose={() => setMobileMenuOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              onPress={() => setMobileMenuOpen(false)}
              activeOpacity={1}
            />
            <View style={styles.modalDrawer}>
              <View style={styles.modalCloseRow}>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setMobileMenuOpen(false)}
                  accessibilityLabel="Close navigation menu"
                >
                  <CloseIcon size={24} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              <SuperAdminSidebar
                activeScreen={activeScreen}
                onSelectScreen={handleSelectScreen}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Main Content Area */}
      <View style={styles.mainArea}>
        <SuperAdminHeader
          title={meta.title}
          subtitle={meta.subtitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPressProfile={() => handleSelectScreen('AdminProfile')}
        />
        <View style={styles.screenContainer}>{renderActiveScreen()}</View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: SuperAdminTheme.paper,
  },
  mainArea: {
    flex: 1,
    height: '100%',
    backgroundColor: SuperAdminTheme.paper,
    overflow: 'hidden',
  },
  screenContainer: {
    flex: 1,
    backgroundColor: SuperAdminTheme.paper,
  },
  modalOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalBackdrop: {
    flex: 1,
  },
  modalDrawer: {
    width: 280,
    backgroundColor: SuperAdminTheme.sidebarGreen,
    height: '100%',
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    zIndex: 100,
  },
  modalCloseRow: {
    paddingHorizontal: 16,
    paddingTop: 16,
    alignItems: 'flex-end',
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
});
