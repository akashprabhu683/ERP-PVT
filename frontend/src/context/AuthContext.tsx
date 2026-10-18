import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, RegistrationPayload } from '../types/auth';
import { authApi } from '../services/api/authApi';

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
      const session = await authApi.getCurrentSession();
      setCurrentUser(session);
    } catch (e: any) {
      console.warn('Backend session restoration failed:', e);
      setCurrentUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (staffId: string, password?: string): Promise<User> => {
    try {
      setIsLoading(true);
      setError(null);
      const user = await authApi.login(staffId, password);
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
      const user = await authApi.register(payload);
      setCurrentUser(user);
      return user;
    } catch (e: any) {
      setError(e.message || 'Registration failed');
      setCurrentUser(null);
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      setIsLoading(true);
      await authApi.logout();
      setCurrentUser(null);
      setError(null);
    } finally {
      setIsLoading(false);
    }
  };

  const switchUser = async (_staffId: string): Promise<User> => {
    // In production truth mode, direct user switching without credentials is prohibited
    throw new Error('Direct account switching without password authentication is disabled. Please log in with credentials.');
  };

  const refreshSession = async (): Promise<void> => {
    await loadSession();
  };

  const simulateHODApproval = async (_userId?: string): Promise<void> => {
    // No-op in live backend truth mode
  };

  const updateProfile = async (updates: Partial<User>): Promise<User> => {
    if (!currentUser) {
      throw new Error('No authenticated user session found.');
    }
    const updated = { ...currentUser, ...updates };
    setCurrentUser(updated);
    return updated;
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
