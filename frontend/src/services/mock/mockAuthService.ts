import AsyncStorage from '@react-native-async-storage/async-storage';
import bcrypt from 'bcryptjs';
import { User, RegistrationPayload } from '../../types/auth';
import { INITIAL_MOCK_USERS } from '../../mock/users';
import { validateEmail, validatePassword } from '../../utils/security';

const USERS_STORAGE_KEY = '@campus_erp_mock_users_v1';
const CURRENT_USER_KEY = '@campus_erp_current_user_v1';

function deduplicateUsers(list: User[]): User[] {
  const seenIds = new Set<string>();
  const seenStaffIds = new Set<string>();
  const seenEmails = new Set<string>();
  const result: User[] = [];

  for (const u of list) {
    if (!u) continue;
    const cleanId = (u.id || '').trim();
    const cleanStaffId = (u.staffId || '').trim().toUpperCase();
    const cleanEmail = (u.email || '').trim().toLowerCase();

    if (cleanId && seenIds.has(cleanId)) continue;
    if (cleanStaffId && seenStaffIds.has(cleanStaffId)) continue;
    if (cleanEmail && seenEmails.has(cleanEmail)) continue;

    if (cleanId) seenIds.add(cleanId);
    if (cleanStaffId) seenStaffIds.add(cleanStaffId);
    if (cleanEmail) seenEmails.add(cleanEmail);

    result.push(u);
  }

  return result;
}

class MockAuthService {
  private users: User[] = [];
  private initialized: boolean = false;
  private loginAttempts = new Map<string, { attempts: number; firstAttemptAt: number; lockedUntil?: number }>();

  async initialize() {
    if (this.initialized) return;
    try {
      const stored = await AsyncStorage.getItem(USERS_STORAGE_KEY);
      if (stored) {
        const rawParsed: User[] = JSON.parse(stored);
        // Step 1: Immediately deduplicate stored data to purge any past duplicates
        const parsed = deduplicateUsers(Array.isArray(rawParsed) ? rawParsed : []);

        // Step 2: Ensure initial mock users have latest passwords and metadata updated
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

        // Step 3: Seamlessly merge any new users in INITIAL_MOCK_USERS (such as SUPER001) that aren't in stored cache yet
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

        // Step 4: Strict final deduplication before memory assignment & persistence
        this.users = deduplicateUsers(updated);
        await AsyncStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(this.users));
      } else {
        this.users = deduplicateUsers([...INITIAL_MOCK_USERS]);
        await AsyncStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(this.users));
      }
    } catch {
      this.users = deduplicateUsers([...INITIAL_MOCK_USERS]);
    }
    this.initialized = true;
  }

  private async persist() {
    try {
      this.users = deduplicateUsers(this.users);
      await AsyncStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(this.users));
    } catch (e) {
      console.warn('Failed to persist users to AsyncStorage', e);
    }
  }

  async login(staffIdOrEmail: string, password?: string): Promise<User> {
    await this.initialize();
    const cleanId = staffIdOrEmail.toUpperCase();
    const cleanEmail = staffIdOrEmail.toLowerCase();
    const rateKey = cleanId;

    // Rate limiting check
    const now = Date.now();
    const attemptRecord = this.loginAttempts.get(rateKey);
    if (attemptRecord) {
      if (attemptRecord.lockedUntil && attemptRecord.lockedUntil > now) {
        const remainingSeconds = Math.ceil((attemptRecord.lockedUntil - now) / 1000);
        throw new Error(`Too many failed login attempts. Please try again after ${remainingSeconds} seconds.`);
      }
      if (now - attemptRecord.firstAttemptAt > 15 * 60 * 1000) {
        this.loginAttempts.delete(rateKey);
      }
    }

    const recordFailure = () => {
      const rec = this.loginAttempts.get(rateKey);
      if (!rec || now - rec.firstAttemptAt > 15 * 60 * 1000) {
        this.loginAttempts.set(rateKey, { attempts: 1, firstAttemptAt: now });
      } else {
        rec.attempts += 1;
        if (rec.attempts >= 5) {
          rec.lockedUntil = now + 15 * 60 * 1000;
        }
      }
    };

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

    const GENERIC_ERROR = 'Invalid institutional credentials. Please check your Staff ID or password.';

    if (!user) {
      recordFailure();
      throw new Error(GENERIC_ERROR);
    }

    if (!password) {
      recordFailure();
      throw new Error(GENERIC_ERROR);
    }

    // Secure verification without modifying/trimming password characters
    let isMatch = false;
    if (user.password) {
      if (user.password.startsWith('$2')) {
        isMatch = bcrypt.compareSync(password, user.password);
      } else {
        isMatch = user.password === password;
      }
    }

    if (!isMatch) {
      recordFailure();
      throw new Error(GENERIC_ERROR);
    }

    // Reset rate limiter on successful authentication
    this.loginAttempts.delete(rateKey);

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

    // 1. Validate email (reject whitespace, length, syntax)
    const emailRes = validateEmail(payload.email);
    if (!emailRes.valid) {
      throw new Error(emailRes.error);
    }

    // 2. Validate password policy (no trimming, 8-128 chars, complexity, blacklist)
    const passRes = validatePassword(payload.password);
    if (!passRes.valid) {
      throw new Error(passRes.error);
    }

    const cleanStaffId = payload.staffId.trim().toUpperCase();
    const cleanEmail = payload.email.toLowerCase();

    // 3. Database uniqueness enforcement (Staff ID and Email)
    const existingId = this.users.find((u) => u.staffId.toUpperCase() === cleanStaffId);
    const existingEmail = this.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existingId || existingEmail) {
      throw new Error('An account with these institutional credentials already exists or is pending approval.');
    }

    // 4. Secure bcrypt hashing (salt rounds: 10)
    const hashedPassword = bcrypt.hashSync(payload.password, 10);

    const newUser: User = {
      id: `user-${Date.now()}`,
      staffId: cleanStaffId,
      password: hashedPassword,
      fullName: payload.fullName.trim(),
      email: cleanEmail,
      phone: payload.phone.trim(),
      role: payload.role, // 'FACULTY' or 'HOD'
      isCC: false,
      departmentId: payload.departmentId,
      departmentName: payload.departmentName,
      age: payload.age,
      designation: payload.designation.trim(),
      qualification: payload.qualification.trim(),
      membershipStatus: 'PENDING',
      createdAt: new Date().toISOString(),
    };

    this.users.unshift(newUser);
    await this.persist();
    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(newUser));
    this.notify();

    return newUser;
  }

  /**
   * Directly onboards a faculty member by Department HOD authority.
   * Auto-approved and associated with the HOD's department without changing active session.
   */
  async registerFacultyByHOD(payload: {
    staffId: string;
    fullName: string;
    email: string;
    phone: string;
    designation: string;
    qualification: string;
    departmentId: string;
    departmentName: string;
    password?: string;
    age?: number;
  }): Promise<User> {
    await this.initialize();

    const emailRes = validateEmail(payload.email);
    if (!emailRes.valid) {
      throw new Error(emailRes.error);
    }

    const rawPassword = payload.password || 'Faculty@123';
    const passRes = validatePassword(rawPassword);
    if (!passRes.valid) {
      throw new Error(passRes.error);
    }

    const cleanStaffId = payload.staffId.trim().toUpperCase();
    const cleanEmail = payload.email.toLowerCase();

    const existingId = this.users.find((u) => u.staffId.toUpperCase() === cleanStaffId);
    const existingEmail = this.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existingId || existingEmail) {
      throw new Error('An account with these institutional credentials already exists.');
    }

    const hashedPassword = bcrypt.hashSync(rawPassword, 10);

    const newUser: User = {
      id: `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      staffId: cleanStaffId,
      password: hashedPassword,
      fullName: payload.fullName.trim(),
      email: cleanEmail,
      phone: payload.phone.trim(),
      role: 'FACULTY',
      isCC: false,
      departmentId: payload.departmentId,
      departmentName: payload.departmentName,
      age: payload.age || 32,
      designation: payload.designation.trim() || 'Assistant Professor',
      qualification: payload.qualification.trim() || 'M.E. / M.Tech',
      membershipStatus: 'APPROVED', // Pre-approved by Department HOD!
      createdAt: new Date().toISOString(),
    };

    this.users.unshift(newUser);
    await this.persist();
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
    return deduplicateUsers([...this.users]);
  }

  async switchUser(staffIdOrId: string): Promise<User> {
    await this.initialize();
    const clean = staffIdOrId.trim().toUpperCase();
    const user = this.users.find(
      (u) => u.staffId.toUpperCase() === clean || u.id.toUpperCase() === clean
    );
    if (!user) {
      throw new Error(`User "${staffIdOrId}" not found for role switch.`);
    }
    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    this.notify();
    return user;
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
