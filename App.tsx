import React from 'react';
import { StyleSheet, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { AttendanceProvider } from './src/context/AttendanceContext';
import { Colors } from './src/theme/colors';
import { UpdateBanner } from './src/components/update/UpdateBanner';
import { AuthNavigator } from './src/navigation/AuthNavigator';
import { AppShell } from './src/components/shell/AppShell';

const MainAppContent: React.FC = () => {
  const { currentUser } = useAuth();

  // If not logged in or membership is pending/rejected, present AuthNavigator
  if (!currentUser || currentUser.membershipStatus !== 'APPROVED') {
    return <AuthNavigator onAuthenticated={() => {}} />;
  }

  // Approved authenticated session: Shared Application Shell
  return <AppShell />;
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AttendanceProvider>
          <SafeAreaView style={styles.safeArea} edges={['top']}>
            <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />
            <UpdateBanner />
            <MainAppContent />
          </SafeAreaView>
        </AttendanceProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
});

