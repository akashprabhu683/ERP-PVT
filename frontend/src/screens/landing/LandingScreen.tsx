import React from 'react';
import { Platform } from 'react-native';
import { LoginScreen } from '../auth/LoginScreen';
import { LandingMobile } from './LandingMobile';

export interface LandingScreenProps {
  onGoToLogin: () => void;
  onGoToRegister: () => void;
  onLoginSuccess: () => void;
  onOpenSuperAdmin?: () => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({
  onGoToLogin,
  onGoToRegister,
  onLoginSuccess,
  onOpenSuperAdmin,
}) => {
  if (Platform.OS === 'web') {
    return (
      <LoginScreen
        onNavigateToRegister={onGoToRegister}
        onLoginSuccess={onLoginSuccess}
        onOpenSuperAdmin={onOpenSuperAdmin}
      />
    );
  }

  return (
    <LandingMobile
      onGoToLogin={onGoToLogin}
      onGoToRequestAccess={onGoToRegister}
    />
  );
};
