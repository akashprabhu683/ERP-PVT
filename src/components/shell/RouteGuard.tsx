import React, { ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { ScreenId, canUserAccessScreen, getDefaultScreenForUser } from '../../utils/permissions';
import { ErrorState } from './ErrorState';

interface RouteGuardProps {
  screenId: ScreenId;
  children: ReactNode;
  onNavigateHome: () => void;
}

export const RouteGuard: React.FC<RouteGuardProps> = ({
  screenId,
  children,
  onNavigateHome,
}) => {
  const { currentUser } = useAuth();

  const isPermitted = canUserAccessScreen(currentUser, screenId);

  if (!isPermitted) {
    const userRole = currentUser?.role || 'GUEST';
    return (
      <View style={styles.container}>
        <ErrorState
          title="Access Denied"
          message={`Your current role (${userRole}) is not authorized to access the "${screenId}" view.`}
          detail="Security policy restricts view access according to institutional delegation."
          onRetry={onNavigateHome}
          retryLabel="Return to My Home"
          isAccessDenied
        />
      </View>
    );
  }

  return <>{children}</>;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
