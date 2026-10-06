import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, RegistrationPayload } from '../../types/auth';
import { INITIAL_MOCK_USERS } from '../../mock/users';

const USERS_STORAGE_KEY = '@campus_erp_mock_users_v1';
const CURRENT_USER_KEY = '@campus_erp_current_user_v1';

class MockAuthService {
  private users: User[] = [];
  private initialized: boolean = false;

  async initialize() {
    if (this.initialized) return;
    try {
      const stored = await AsyncStorage.getItem(USERS_STORAGE_KEY);
      if (stored) {
        const parsed: User[] = JSON.parse(stored);
        // Ensure initial mock users have latest passwords and metadata updated
        const updated = parsed.map((u) => {
          const initUser = INITIAL_MOCK_USERS.find(
            (init) => init.staffId.toUpperCase() === u.staffId.toUpperCase() || init.id === u.id
          );
          if (initUser) {
            return {
              ...u,
              password: initUser.password || u.password,
              fullName: u.fullName || initUser.fullName,
              role: u.role || initUser.role,
              isCC: u.isCC !== undefined ? u.isCC : initUser.isCC,
              ccClassId: u.ccClassId || initUser.ccClassId,
            };
          }
          return u;
        });

        // Seamlessly merge any new users in INITIAL_MOCK_USERS (such as SUPER001) that aren't in stored cache yet
        INITIAL_MOCK_USERS.forEach((initUser) => {
          const exists = updated.some(
            (u) =>
              u.staffId.toUpperCase() === initUser.staffId.toUpperCase() ||
              u.id === initUser.id ||
              u.email.toLowerCase() === initUser.email.toLowerCase()
          );
          if (!exists) {
            updated.unshift(initUser);
          }
        });

        this.users = updated;
        await AsyncStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(this.users));
      } else {
        this.users = [...INITIAL_MOCK_USERS];
        await AsyncStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(this.users));
      }
    } catch {
      this.users = [...INITIAL_MOCK_USERS];
    }
    this.initialized = true;
  }

  private async persist() {
    try {
      await AsyncStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(this.users));
    } catch (e) {
      console.warn('Failed to persist users to AsyncStorage', e);
    }
  }

  async login(staffIdOrEmail: string, password?: string): Promise<User> {
    await this.initialize();
    const cleanId = staffIdOrEmail.trim().toUpperCase();
    const cleanEmail = staffIdOrEmail.trim().toLowerCase();

    let user = this.users.find(
      (u) => u.staffId.toUpperCase() === cleanId || u.email.toLowerCase() === cleanEmail
    );

    // Dynamic recovery fallback: check INITIAL_MOCK_USERS if user was added after storage initialized
    if (!user) {
      const fallback = INITIAL_MOCK_USERS.find(
        (u) => u.staffId.toUpperCase() === cleanId || u.email.toLowerCase() === cleanEmail
      );
      if (fallback) {
        this.users.unshift(fallback);
        await this.persist();
        user = fallback;
      }
    }

    if (!user) {
      throw new Error(`Staff ID or Email "${staffIdOrEmail}" not found in institutional records.`);
    }

    if (!password || !password.trim()) {
      throw new Error('Please enter your institutional password.');
    }

    if (user.password && user.password !== password.trim()) {
      throw new Error('Incorrect password. Please verify your credentials.');
    }

    // Persist current session
    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    return user;
  }

  async getCurrentSession(): Promise<User | null> {
    await this.initialize();
    try {
      const stored = await AsyncStorage.getItem(CURRENT_USER_KEY);
      if (stored) {
        const parsed: User = JSON.parse(stored);
        // Refresh with latest state in case status was updated
        const refreshed = this.users.find((u) => u.id === parsed.id) || parsed;
        return refreshed;
      }
    } catch {}
    return null;
  }

  async logout(): Promise<void> {
    try {
      await AsyncStorage.removeItem(CURRENT_USER_KEY);
    } catch {}
  }

  private listeners: Array<() => void> = [];

  public subscribe(callback: () => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  private notify() {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (e) {
        console.warn('Listener error in mockAuthService', e);
      }
    });
  }

  async register(payload: RegistrationPayload): Promise<User> {
    await this.initialize();
    const cleanStaffId = payload.staffId.trim().toUpperCase();

    // Check if staff ID already exists
    const existing = this.users.find((u) => u.staffId.toUpperCase() === cleanStaffId);
    if (existing) {
      throw new Error(`Staff ID "${cleanStaffId}" is already registered. Please log in.`);
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      staffId: cleanStaffId,
      password: payload.password,
      fullName: payload.fullName.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      role: payload.role, // 'FACULTY' or 'HOD'
      isCC: false,
      departmentId: payload.departmentId,
      departmentName: payload.departmentName,
      age: payload.age,
      designation: payload.designation.trim(),
      qualification: payload.qualification.trim(),
      membershipStatus: 'PENDING', // Registration does NOT automatically grant department access!
      createdAt: new Date().toISOString(),
    };

    this.users.unshift(newUser);
    await this.persist();
    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(newUser));
    this.notify();

    return newUser;
  }

  async getPendingUsers(departmentId?: string): Promise<User[]> {
    await this.initialize();
    return this.users.filter((u) => {
      if (u.membershipStatus !== 'PENDING') return false;
      if (!departmentId) return true;
      const cleanDept = departmentId.toLowerCase().replace('dept-', '');
      const userDept = (u.departmentId || '').toLowerCase().replace('dept-', '');
      return cleanDept === userDept || u.departmentId === departmentId;
    });
  }

  async approveUser(userId: string): Promise<User> {
    await this.initialize();
    const idx = this.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found');

    this.users[idx] = {
      ...this.users[idx],
      membershipStatus: 'APPROVED',
      rejectionReason: undefined,
    };
    await this.persist();

    // If current session is this user, update it
    const current = await this.getCurrentSession();
    if (current && current.id === userId) {
      await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(this.users[idx]));
    }
    this.notify();

    return this.users[idx];
  }

  async rejectUser(userId: string, reason: string): Promise<User> {
    await this.initialize();
    const idx = this.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found');

    this.users[idx] = {
      ...this.users[idx],
      membershipStatus: 'REJECTED',
      rejectionReason: reason.trim() || 'Department registration rejected by HOD.',
    };
    await this.persist();

    // If current session is this user, update it
    const current = await this.getCurrentSession();
    if (current && current.id === userId) {
      await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(this.users[idx]));
    }
    this.notify();

    return this.users[idx];
  }

  async getAllUsers(): Promise<User[]> {
    await this.initialize();
    return [...this.users];
  }

  /**
   * Update specific fields on a user record and persist.
   * Used by HOD service when assigning/removing CC roles.
   */
  async updateUser(staffId: string, updates: Partial<Pick<User, 'isCC' | 'ccClassId' | 'membershipStatus'>>): Promise<User> {
    return this.updateUserProfile(staffId, updates);
  }

  /**
   * Update full profile fields on a user record and persist to storage and session.
   */
  async updateUserProfile(userIdOrStaffId: string, updates: Partial<User>): Promise<User> {
    await this.initialize();
    const cleanKey = userIdOrStaffId.trim().toUpperCase();
    const idx = this.users.findIndex(
      (u) => u.id === userIdOrStaffId || u.staffId.toUpperCase() === cleanKey
    );
    if (idx === -1) throw new Error(`User "${userIdOrStaffId}" not found.`);

    this.users[idx] = {
      ...this.users[idx],
      ...updates,
    };
    await this.persist();

    // If current session is this user, update current session
    const current = await this.getCurrentSession();
    if (
      current &&
      (current.id === this.users[idx].id ||
        current.staffId.toUpperCase() === this.users[idx].staffId.toUpperCase())
    ) {
      await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(this.users[idx]));
    }

    return this.users[idx];
  }

  async resetToDefaults(): Promise<void> {
    this.users = [...INITIAL_MOCK_USERS];
    await this.persist();
    await this.logout();
  }
}

export const mockAuthService = new MockAuthService();
