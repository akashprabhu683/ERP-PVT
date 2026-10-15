import React, { useState, useEffect } from 'react';
import { StyleSheet, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { AttendanceProvider } from './src/context/AttendanceContext';
import { ToastProvider } from './src/context/ToastContext';
import { Colors } from './src/theme/colors';
import { UpdateBanner } from './src/components/update/UpdateBanner';
import { AuthNavigator } from './src/navigation/AuthNavigator';
import { AppShell } from './src/components/shell/AppShell';
import { SuperAdminPortal, isSuperAdminUrl, subscribeToUrlChanges, navigateToMainUrl, navigateToSuperAdminUrl } from './src/superadmin';

const MainAppContent: React.FC = () => {
  const { currentUser } = useAuth();
  const [isSuperAdminRoute, setIsSuperAdminRoute] = useState<boolean>(isSuperAdminUrl());

  useEffect(() => {
    const unsubscribe = subscribeToUrlChanges(() => {
      setIsSuperAdminRoute(isSuperAdminUrl());
    });
    return () => unsubscribe();
  }, []);

  // If current logged-in user is SUPERADMIN and on web, ensure address bar reflects /superadmin
  useEffect(() => {
    if (currentUser?.role === 'SUPERADMIN' && currentUser.membershipStatus === 'APPROVED') {
      navigateToSuperAdminUrl();
    }
  }, [currentUser?.role]);

  // 1. Dedicated Super Admin URL Route (e.g. /superadmin, /admin, #superadmin)
  if (isSuperAdminRoute) {
    return (
      <SuperAdminPortal
        onBackToMain={() => {
          navigateToMainUrl();
          setIsSuperAdminRoute(false);
        }}
      />
    );
  }

  // 2. Standard Portal: If not logged in or membership is pending/rejected, present AuthNavigator
  if (!currentUser || currentUser.membershipStatus !== 'APPROVED') {
    return (
      <AuthNavigator
        onAuthenticated={() => {}}
        onOpenSuperAdminPortal={() => {
          navigateToSuperAdminUrl();
          setIsSuperAdminRoute(true);
        }}
      />
    );
  }

  // 3. Approved authenticated session: Shared Application Shell
  return <AppShell />;
};

export default function App() {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const fontId = 'campus-erp-global-fonts';
      if (!document.getElementById(fontId)) {
        const link = document.createElement('link');
        link.id = fontId;
        link.rel = 'stylesheet';
        link.href =
          'https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,700;1,9..40,400;1,9..40,500;1,9..40,700&family=Fraunces:ital,opsz,wght@0,9..144,600;0,9..144,700;1,9..144,600;1,9..144,700&family=Inter:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600;1,700&display=swap';
        document.head.appendChild(link);
      }
    }
  }, []);

  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <AttendanceProvider>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
              <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
              <UpdateBanner />
              <MainAppContent />
            </SafeAreaView>
          </AttendanceProvider>
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
