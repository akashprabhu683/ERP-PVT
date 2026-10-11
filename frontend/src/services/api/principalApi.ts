/**
 * =============================================================================
 * PRINCIPAL (EXECUTIVE) API ADAPTER — READ-ONLY
 * Connects Principal Executive Dashboard & Oversight to Fastify Backend
 * =============================================================================
 */

import { apiClient } from './client';
import { Department } from '../../types/attendance';

export class PrincipalApi {
  /**
   * Retrieves all college departments (read-only)
   */
  public async getDepartments(): Promise<Department[]> {
    const res = await apiClient.get<{ departments: Department[] }>('/departments');
    return res.departments;
  }

  /**
   * Retrieves all college-wide sessions (read-only)
   */
  public async getCollegeSessions(date?: string): Promise<any[]> {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    const res = await apiClient.get<{ sessions: any[] }>(`/attendance/sessions${query}`);
    return res.sessions;
  }

  /**
   * Retrieves institutional audit log events (HOD and Principal only)
   */
  public async getAuditEvents(limit: number = 100): Promise<any[]> {
    const res = await apiClient.get<{ events: any[]; count: number }>(`/audit/events?limit=${limit}`);
    return res.events;
  }
}

export const principalApi = new PrincipalApi();
