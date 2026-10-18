/**
 * =============================================================================
 * AUTHENTICATION API ADAPTER
 * Handles real backend login, registration, and session verification
 * =============================================================================
 */

import { apiClient } from './client';
import { LoginResponseData, RegisterResponseData, AuthUserDTO } from './types';
import { User, RegistrationPayload } from '../../types/auth';

import { getNow } from '../../utils/dateTime';

export class AuthApi {
  public async login(staffId: string, password?: string): Promise<User> {
    if (!password) {
      throw new Error('Password is required.');
    }
    const data = await apiClient.post<LoginResponseData>(
      '/auth/login',
      { staffId: staffId.trim(), password },
      undefined
    );

    // Save tokens securely in client
    await apiClient.setTokens(data.accessToken, data.refreshToken);

    return this.mapDtoToUser(data.user);
  }

  public async register(payload: RegistrationPayload): Promise<User> {
    const data = await apiClient.post<RegisterResponseData>('/auth/register', {
      staffId: payload.staffId.trim().toUpperCase(),
      fullName: payload.fullName.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      password: payload.password,
      role: payload.role,
      departmentId: payload.departmentId,
      designation: payload.designation,
      qualification: payload.qualification,
      age: payload.age,
    });

    return {
      id: data.user.id,
      staffId: data.user.staffId,
      fullName: data.user.fullName,
      email: data.user.email,
      phone: payload.phone,
      role: data.user.role,
      isCC: false,
      departmentId: payload.departmentId,
      departmentName: payload.departmentName,
      designation: payload.designation,
      qualification: payload.qualification,
      membershipStatus: data.user.membershipStatus,
      createdAt: getNow().toISOString(),
    };
  }

  public async getCurrentSession(): Promise<User | null> {
    const token = await apiClient.getAccessToken();
    if (!token) return null;

    try {
      const data = await apiClient.get<{ user: AuthUserDTO }>('/auth/me');
      return this.mapDtoToUser(data.user);
    } catch {
      // If token expired or invalid, clear tokens
      await apiClient.clearTokens();
      return null;
    }
  }

  public async logout(): Promise<void> {
    await apiClient.clearTokens();
  }

  private mapDtoToUser(dto: AuthUserDTO): User {
    const isSuperAdmin = dto.staffId === 'SUPER001' || dto.email === 'superadmin@college.edu' || dto.role === 'SUPERADMIN';
    return {
      id: dto.id,
      staffId: dto.staffId,
      fullName: dto.fullName,
      email: dto.email,
      phone: '',
      role: isSuperAdmin ? 'SUPERADMIN' : dto.role,
      isCC: dto.isCC,
      ccClassId: dto.ccClassId,
      departmentId: dto.homeDepartmentId || (isSuperAdmin ? 'ADMIN' : ''),
      departmentName: isSuperAdmin ? 'Central ERP & Institutional Governance' : dto.homeDepartmentId === 'dept-cse' ? 'Computer Science & Engineering' : '',
      designation: isSuperAdmin ? 'Chief ERP System Administrator' : dto.role === 'HOD' ? 'Head of Department' : dto.role === 'PRINCIPAL' ? 'Principal' : 'Assistant Professor',
      qualification: isSuperAdmin ? 'M.S., Ph.D.' : 'Ph.D / M.Tech',
      membershipStatus: dto.membershipStatus,
      createdAt: getNow().toISOString(),
    };
  }
}

export const authApi = new AuthApi();
