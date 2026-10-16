import React from 'react';
import { useWindowDimensions } from 'react-native';
import { LandingWeb } from './LandingWeb';
import { LandingMobile } from './LandingMobile';

export interface LandingScreenProps {
  onGoToLogin: () => void;
  onGoToRegister: () => void;
  onLoginSuccess: () => void;
  onOpenSuperAdmin?: () => void;
}

/**
 * Landing Screen Orchestrator
 *
 * Chooses between Web and Mobile landing experiences:
 * - Web / Desktop (width >= 768): Full editorial web landing matching Image 1
 *   (top navbar, 2-column hero, 3 feature cards, 3-step breakdown, bottom banner, and footer)
 * - Mobile (width < 768 / Native Mobile): Compact mobile landing matching Image 2
 *   (top brand, framed chalkboard card, headline, and pinned bottom action bar)
 */
export const LandingScreen: React.FC<LandingScreenProps> = ({
  onGoToLogin,
  onGoToRegister,
  onLoginSuccess,
  onOpenSuperAdmin,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  if (isDesktop) {
    return (
      <LandingWeb
        onGoToLogin={onGoToLogin}
        onGoToRequestAccess={onGoToRegister}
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
