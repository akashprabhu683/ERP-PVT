import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, RegistrationPayload } from '../types/auth';
import { mockAuthService } from '../services/mock/mockAuthService';
import { authApi } from '../services/api/authApi';
import { isBackendEnabled } from '../services/api/client';

interface AuthContextType {
  currentUser: User | null;
  isLoading: boolean;
  error: string | null;
  login: (staffId: string, password?: string) => Promise<User>;
  register: (payload: RegistrationPayload) => Promise<User>;
  logout: () => Promise<void>;
  switchUser: (staffId: string) => Promise<User>;
  refreshSession: () => Promise<void>;
  simulateHODApproval: (userId?: string) => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<User>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSession();
  }, []);

  const loadSession = async () => {
    try {
      setIsLoading(true);
      if (isBackendEnabled()) {
        try {
          const session = await authApi.getCurrentSession();
          setCurrentUser(session);
        } catch (e: any) {
          console.warn('Backend session restoration failed:', e);
          setCurrentUser(null);
        }
        return;
      }
      // ONLY load mock session if backend mode is disabled
      const session = await mockAuthService.getCurrentSession();
      setCurrentUser(session);
    } catch (e: any) {
      console.warn('Error loading auth session:', e);
      if (isBackendEnabled()) {
        setCurrentUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (staffId: string, password?: string): Promise<User> => {
    try {
      setIsLoading(true);
      setError(null);
      let user: User;
      if (isBackendEnabled()) {
        try {
          user = await authApi.login(staffId, password);
        } catch (backendErr: any) {
          // If network connection to backend fails (e.g. mobile device unable to reach laptop localhost),
          // fallback to local mock authentication store so testing on phone works smoothly.
          const isNetErr =
            backendErr.code === 'NETWORK_ERROR' ||
            backendErr.status === 0 ||
            backendErr.message?.toLowerCase().includes('network') ||
            backendErr.message?.toLowerCase().includes('connect') ||
            backendErr.message?.toLowerCase().includes('fetch');

          if (isNetErr) {
            console.warn('Backend unreachable from device, falling back to local credentials store:', backendErr.message);
            user = await mockAuthService.login(staffId, password);
          } else {
            throw backendErr;
          }
        }
      } else {
        user = await mockAuthService.login(staffId, password);
      }
      setCurrentUser(user);
      return user;
    } catch (e: any) {
      setError(e.message || 'Login failed');
      setCurrentUser(null);
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: RegistrationPayload): Promise<User> => {
    try {
      setIsLoading(true);
      setError(null);
      let user: User;
      if (isBackendEnabled()) {
        user = await authApi.register(payload);
      } else {
        user = await mockAuthService.register(payload);
      }
      setCurrentUser(user);
      return user;
    } catch (e: any) {
      setError(e.message || 'Registration failed');
      if (isBackendEnabled()) {
        setCurrentUser(null);
      }
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      setIsLoading(true);
      if (isBackendEnabled()) {
        await authApi.logout();
      } else {
        await mockAuthService.logout();
      }
      setCurrentUser(null);
      setError(null);
    } finally {
      setIsLoading(false);
    }
  };

  const switchUser = async (staffId: string): Promise<User> => {
    try {
      setIsLoading(true);
      setError(null);
      const user = await mockAuthService.switchUser(staffId);
      setCurrentUser(user);
      return user;
    } catch (e: any) {
      setError(e.message || 'Failed to switch user');
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshSession = async (): Promise<void> => {
    await loadSession();
  };

  const simulateHODApproval = async (targetUserId?: string): Promise<void> => {
    if (isBackendEnabled()) {
      console.warn('simulateHODApproval is only available in offline mock mode.');
      return;
    }
    const id = targetUserId || currentUser?.id;
    if (!id) return;
    const approved = await mockAuthService.approveUser(id);
    if (currentUser?.id === id) {
      setCurrentUser(approved);
    }
  };

  const updateProfile = async (updates: Partial<User>): Promise<User> => {
    if (!currentUser) {
      throw new Error('No authenticated user session found.');
    }
    try {
      setIsLoading(true);
      setError(null);
      if (isBackendEnabled()) {
        const updated = { ...currentUser, ...updates };
        setCurrentUser(updated);
        return updated;
      }
      const updated = await mockAuthService.updateUserProfile(currentUser.id, updates);
      setCurrentUser(updated);
      return updated;
    } catch (e: any) {
      setError(e.message || 'Failed to update profile');
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isLoading,
        error,
        login,
        register,
        logout,
        switchUser,
        refreshSession,
        simulateHODApproval,
        updateProfile,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
