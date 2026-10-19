import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { SuperAdminLoginScreen } from './SuperAdminLoginScreen';
import { SuperAdminShell } from '../components/SuperAdminShell';
import { navigateToMainUrl } from '../utils/urlRouting';

interface SuperAdminPortalProps {
  onBackToMain?: () => void;
}

export const SuperAdminPortal: React.FC<SuperAdminPortalProps> = ({ onBackToMain }) => {
  const { currentUser } = useAuth();

  // If user is not logged in as Super Admin, present the dedicated Super Admin Login Page
  if (!currentUser || currentUser.role !== 'SUPERADMIN' || currentUser.membershipStatus !== 'APPROVED') {
    return (
      <SuperAdminLoginScreen
        onLoginSuccess={() => {}}
        onNavigateToFacultyPortal={onBackToMain || navigateToMainUrl}
      />
    );
  }

  // Authenticated as Super Admin: Render the dedicated Super Admin Shell
  return <SuperAdminShell />;
};
