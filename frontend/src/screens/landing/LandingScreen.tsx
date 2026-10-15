import React from 'react';
import { Platform } from 'react-native';
import { LandingMobile } from './LandingMobile';
import { LoginScreen } from '../auth/LoginScreen';

export interface LandingScreenProps {
  onGoToLogin: () => void;
  onGoToRegister: () => void;
  onLoginSuccess: () => void;
  onOpenSuperAdmin?: () => void;
}

/**
 * Landing Screen Orchestrator
 *
 * Chooses between Web and Native Mobile landing experiences based SOLELY on Platform.OS:
 * - Web (Platform.OS === 'web'): Reuses the existing split-screen Web Login (chalkboard panel
 *   on the left, sign-in form on the right). On narrow web windows (<900px), hides the left
 *   chalkboard panel and keeps the form.
 * - Native Android / iOS (Platform.OS !== 'web'): Presents the mobile-tailored LandingMobile
 *   experience with chalkboard card preview and pinned bottom action bar.
 *
 * NOTE: Selection is strictly made by Platform.OS, never by screen width.
 */
export const LandingScreen: React.FC<LandingScreenProps> = ({
  onGoToLogin,
  onGoToRegister,
  onLoginSuccess,
  onOpenSuperAdmin,
}) => {
  // Display the dedicated Landing page with chalkboard showcase and action buttons for both Web and Mobile.
  // Clicking "Sign in" navigates to <LoginScreen />.
  // Note: Platform.OS === 'web' previously bypassed to <LoginScreen directly.
  return (
    <LandingMobile
      onGoToLogin={onGoToLogin}
      onGoToRequestAccess={onGoToRegister}
    />
  );
};
