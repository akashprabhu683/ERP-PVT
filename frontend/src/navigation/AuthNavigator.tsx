import React, { useState } from 'react';
import { StyleSheet, Platform } from 'react-native';
import { SplashScreen } from '../screens/landing/SplashScreen';
import { LandingScreen } from '../screens/landing/LandingScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { PendingApprovalScreen } from '../screens/auth/PendingApprovalScreen';
import { useAuth } from '../context/AuthContext';

type AuthScreenState = 'splash' | 'landing' | 'login' | 'register' | 'pending';

interface AuthNavigatorProps {
  onAuthenticated: () => void;
  onOpenSuperAdminPortal?: () => void;
}

export const AuthNavigator: React.FC<AuthNavigatorProps> = ({
  onAuthenticated,
  onOpenSuperAdminPortal,
}) => {
  const { currentUser } = useAuth();

  // Web starts directly on the web landing (split-screen login).
  // Native Android/iOS starts on the full-bleed Splash screen.
  const [currentScreen, setCurrentScreen] = useState<AuthScreenState>(
    Platform.OS === 'web' ? 'landing' : 'splash'
  );

  // If currentUser is already pending, go to pending screen
  if (currentUser && currentUser.membershipStatus !== 'APPROVED') {
    return (
      <PendingApprovalScreen
        onApprovalCompleted={onAuthenticated}
        onLogout={() => setCurrentScreen(Platform.OS === 'web' ? 'landing' : 'login')}
      />
    );
  }

  switch (currentScreen) {
    case 'splash':
      return (
        <SplashScreen
          onFinish={() => setCurrentScreen('landing')}
          onSkipToHome={onAuthenticated}
        />
      );

    case 'landing':
      return (
        <LandingScreen
          onGoToLogin={() => setCurrentScreen('login')}
          onGoToRegister={() => setCurrentScreen('register')}
          onLoginSuccess={() => {
            if (currentUser && currentUser.membershipStatus !== 'APPROVED') {
              setCurrentScreen('pending');
            } else {
              onAuthenticated();
            }
          }}
          onOpenSuperAdmin={onOpenSuperAdminPortal}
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
          onLogout={() => setCurrentScreen(Platform.OS === 'web' ? 'landing' : 'login')}
        />
      );

    case 'login':
    default:
      return (
        <LoginScreen
          onNavigateToRegister={() => setCurrentScreen('register')}
          onOpenSuperAdmin={onOpenSuperAdminPortal}
          onNavigateBack={() => setCurrentScreen('landing')}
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
