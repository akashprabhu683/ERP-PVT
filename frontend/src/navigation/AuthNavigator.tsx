import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { SplashScreen } from '../screens/auth/SplashScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { PendingApprovalScreen } from '../screens/auth/PendingApprovalScreen';
import { useAuth } from '../context/AuthContext';

type AuthScreenState = 'splash' | 'login' | 'register' | 'pending';

interface AuthNavigatorProps {
  onAuthenticated: () => void;
  onOpenSuperAdminPortal?: () => void;
}

export const AuthNavigator: React.FC<AuthNavigatorProps> = ({
  onAuthenticated,
  onOpenSuperAdminPortal,
}) => {
  const { currentUser } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<AuthScreenState>('splash');

  // If currentUser is already pending, go to pending screen
  if (currentUser && currentUser.membershipStatus !== 'APPROVED') {
    return (
      <PendingApprovalScreen
        onApprovalCompleted={onAuthenticated}
        onLogout={() => setCurrentScreen('login')}
      />
    );
  }

  switch (currentScreen) {
    case 'splash':
      return (
        <SplashScreen
          onContinue={() => {
            if (currentUser && currentUser.membershipStatus === 'APPROVED') {
              onAuthenticated();
            } else if (currentUser && currentUser.membershipStatus !== 'APPROVED') {
              setCurrentScreen('pending');
            } else {
              setCurrentScreen('login');
            }
          }}
          onGoToLogin={() => setCurrentScreen('login')}
          onGoToRegister={() => setCurrentScreen('register')}
        />
      );

    case 'register':
      return (
        <RegisterScreen
          onNavigateToLogin={() => setCurrentScreen('login')}
          onRegisterSuccess={() => {
            // New accounts are always PENDING
            setCurrentScreen('pending');
          }}
        />
      );

    case 'pending':
      return (
        <PendingApprovalScreen
          onApprovalCompleted={onAuthenticated}
          onLogout={() => setCurrentScreen('login')}
        />
      );

    case 'login':
    default:
      return (
        <LoginScreen
          onNavigateToRegister={() => setCurrentScreen('register')}
          onOpenSuperAdmin={onOpenSuperAdminPortal}
          onLoginSuccess={() => {
            if (currentUser && currentUser.membershipStatus !== 'APPROVED') {
              setCurrentScreen('pending');
            } else {
              onAuthenticated();
            }
          }}
        />
      );
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
