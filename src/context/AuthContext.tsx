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
        const session = await authApi.getCurrentSession();
        if (session) {
          setCurrentUser(session);
          return;
        }
      }
      const session = await mockAuthService.getCurrentSession();
      setCurrentUser(session);
    } catch (e: any) {
      console.warn('Error loading auth session', e);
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
        user = await authApi.login(staffId, password);
      } else {
        user = await mockAuthService.login(staffId, password);
      }
      setCurrentUser(user);
      return user;
    } catch (e: any) {
      setError(e.message || 'Login failed');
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
      }
      await mockAuthService.logout();
      setCurrentUser(null);
      setError(null);
    } finally {
      setIsLoading(false);
    }
  };

  const switchUser = async (staffId: string): Promise<User> => {
    return await login(staffId);
  };

  const refreshSession = async (): Promise<void> => {
    await loadSession();
  };

  const simulateHODApproval = async (targetUserId?: string): Promise<void> => {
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
