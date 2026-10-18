/**
 * =============================================================================
 * SUPER ADMIN API CLIENT MODULE
 * Typed client for Super-Admin routes with robust error handling and normalization.
 * Connects to Fastify modular monolith at /api/v1
 * =============================================================================
 */

import { apiClient, ApiError } from './client';
import {
  ApiResponse,
  BackendAttendanceSessionDTO,
  BackendRosterResponse,
  AuthUserDTO,
  AssignSubstitutePayload,
} from './types';

export interface BackendDepartmentDTO {
  id: string;
  name: string;
  code: string;
  deptCode: string;
  icon: string;
  color: string;
}

export interface BackendAcademicClassDTO {
  id: string;
  departmentId: string;
  year: number;
  section: string;
  label: string;
  room: string;
  capacity: number;
  isActive: boolean;
}

export interface BackendAuditEventDTO {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  timestamp: string;
  details?: Record<string, any>;
  reason?: string;
  ipAddress?: string;
}

export interface BackendSectionTransferDTO {
  id: string;
  studentId: string;
  fromClassId: string;
  toClassId: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedBy: string;
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  effectiveDate?: string;
  rejectionReason?: string;
}

export interface BackendSubstitutionDTO {
  id: string;
  sessionDate: string;
  periodId: string;
  classId: string;
  subjectId: string;
  regularFacultyId: string;
  substituteFacultyId?: string;
  coverageStatus: 'UNASSIGNED' | 'ASSIGNED' | 'CANCELLED';
  assignedBy?: string;
  assignedAt?: string;
  notes?: string;
  hasConflictWarning: boolean;
  conflictReason?: string;
}

export interface BackendFacultyAvailabilityDTO {
  id: string;
  staffId: string;
  date: string;
  type: 'AVAILABLE' | 'FULL_DAY_UNAVAILABLE' | 'PERIODS_UNAVAILABLE';
  unavailablePeriods: string[];
  notes?: string;
  updatedAt: string;
}


export class SuperAdminApi {
  // ── Departments ─────────────────────────────────────────────────────────────
  public async getDepartments(): Promise<BackendDepartmentDTO[]> {
    try {
      const res = await apiClient.get<{ departments: BackendDepartmentDTO[] }>('/departments');
      return res.departments || [];
    } catch (err: any) {
      throw this.normalizeError(err, 'Failed to fetch departments from backend.');
    }
  }

  public async getDepartmentById(id: string): Promise<BackendDepartmentDTO> {
    try {
      const res = await apiClient.get<{ department: BackendDepartmentDTO }>(`/departments/${encodeURIComponent(id)}`);
      return res.department;
    } catch (err: any) {
      throw this.normalizeError(err, `Failed to fetch department "${id}".`);
    }
  }

  // ── Classes & Rosters ───────────────────────────────────────────────────────
  public async getClasses(departmentId?: string): Promise<BackendAcademicClassDTO[]> {
    try {
      const query = departmentId && departmentId !== 'ALL' ? `?departmentId=${encodeURIComponent(departmentId)}` : '';
      const res = await apiClient.get<{ classes: BackendAcademicClassDTO[] }>(`/classes${query}`);
      return res.classes || [];
    } catch (err: any) {
      throw this.normalizeError(err, 'Failed to fetch academic classes from backend.');
    }
  }

  public async getClassRoster(classId: string, date?: string): Promise<BackendRosterResponse> {
    try {
      const query = date ? `?date=${encodeURIComponent(date)}` : '';
      return await apiClient.get<BackendRosterResponse>(`/classes/${encodeURIComponent(classId)}/roster${query}`);
    } catch (err: any) {
      throw this.normalizeError(err, `Failed to fetch roster for class "${classId}".`);
    }
  }

  public async assignClassCoordinator(classId: string, facultyId: string): Promise<{ message: string }> {
    try {
      return await apiClient.post(`/classes/${encodeURIComponent(classId)}/coordinator`, { facultyId });
    } catch (err: any) {
      throw this.normalizeError(err, `Failed to assign Class Coordinator for class "${classId}".`);
    }
  }

  // ── Attendance Sessions & Approvals ─────────────────────────────────────────
  public async getAttendanceSessions(filters?: {
    facultyId?: string;
    departmentId?: string;
    date?: string;
    status?: string;
    classId?: string;
  }): Promise<BackendAttendanceSessionDTO[]> {
    try {
      const params = new URLSearchParams();
      if (filters?.facultyId && filters.facultyId !== 'ALL') params.append('facultyId', filters.facultyId);
      if (filters?.departmentId && filters.departmentId !== 'ALL') params.append('departmentId', filters.departmentId);
      if (filters?.date) params.append('date', filters.date);
      if (filters?.status && filters.status !== 'ALL') params.append('status', filters.status);
      if (filters?.classId && filters.classId !== 'ALL') params.append('classId', filters.classId);

      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await apiClient.get<{ sessions: BackendAttendanceSessionDTO[] }>(`/attendance/sessions${qs}`);
      return res.sessions || [];
    } catch (err: any) {
      throw this.normalizeError(err, 'Failed to fetch attendance sessions from backend.');
    }
  }

  public async getSessionById(sessionId: string): Promise<{
    session: BackendAttendanceSessionDTO;
    editAllowance?: { maxEdits: number; usedEdits: number };
  }> {
    try {
      return await apiClient.get(`/attendance/sessions/${encodeURIComponent(sessionId)}`);
    } catch (err: any) {
      throw this.normalizeError(err, `Failed to fetch attendance session "${sessionId}".`);
    }
  }

  public async finalizeSession(sessionId: string): Promise<{ session: BackendAttendanceSessionDTO; message: string }> {
    try {
      return await apiClient.post(`/attendance/sessions/${encodeURIComponent(sessionId)}/finalize`, {});
    } catch (err: any) {
      throw this.normalizeError(err, `Failed to finalize attendance session "${sessionId}".`);
    }
  }

  // ── Reviews Queue ───────────────────────────────────────────────────────────
  public async getPendingReviews(): Promise<BackendAttendanceSessionDTO[]> {
    try {
      const res = await apiClient.get<{ pendingReviews: BackendAttendanceSessionDTO[] }>('/reviews/pending');
      return res.pendingReviews || [];
    } catch (err: any) {
      throw this.normalizeError(err, 'Failed to fetch pending reviews.');
    }
  }

  public async acceptReview(sessionId: string): Promise<{ session: BackendAttendanceSessionDTO; message: string }> {
    try {
      return await apiClient.post(`/reviews/${encodeURIComponent(sessionId)}/accept`, {});
    } catch (err: any) {
      throw this.normalizeError(err, `Failed to accept attendance review for session "${sessionId}".`);
    }
  }

  public async rejectReview(sessionId: string, reason: string): Promise<{ session: BackendAttendanceSessionDTO; message: string }> {
    try {
      return await apiClient.post(`/reviews/${encodeURIComponent(sessionId)}/reject`, { reason });
    } catch (err: any) {
      throw this.normalizeError(err, `Failed to reject attendance review for session "${sessionId}".`);
    }
  }

  // ── Memberships & Staff Approvals ───────────────────────────────────────────
  public async getPendingMemberships(): Promise<AuthUserDTO[]> {
    try {
      const res = await apiClient.get<{ pendingMemberships: AuthUserDTO[] }>('/memberships/pending');
      return res.pendingMemberships || [];
    } catch (err: any) {
      throw this.normalizeError(err, 'Failed to fetch pending faculty memberships.');
    }
  }

  public async approveMembership(staffId: string): Promise<{ message: string; user: AuthUserDTO }> {
    try {
      return await apiClient.post(`/memberships/${encodeURIComponent(staffId)}/approve`, {});
    } catch (err: any) {
      throw this.normalizeError(err, `Failed to approve faculty membership for ID "${staffId}".`);
    }
  }

  public async rejectMembership(staffId: string, reason: string): Promise<{ message: string; user: AuthUserDTO }> {
    try {
      return await apiClient.post(`/memberships/${encodeURIComponent(staffId)}/reject`, { reason });
    } catch (err: any) {
      throw this.normalizeError(err, `Failed to reject faculty membership for ID "${staffId}".`);
    }
  }

  // ── Section Transfers ───────────────────────────────────────────────────────
  public async getSectionTransfers(status?: string): Promise<BackendSectionTransferDTO[]> {
    try {
      const query = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
      const res = await apiClient.get<{ transfers: BackendSectionTransferDTO[] }>(`/transfers${query}`);
      return res.transfers || [];
    } catch (err: any) {
      throw this.normalizeError(err, 'Failed to fetch section transfers from backend.');
    }
  }

  public async approveTransfer(transferId: string, effectiveDate: string): Promise<{ transferRequest: BackendSectionTransferDTO; message: string }> {
    try {
      return await apiClient.post(`/transfers/${encodeURIComponent(transferId)}/approve`, { effectiveDate });
    } catch (err: any) {
      throw this.normalizeError(err, `Failed to approve section transfer "${transferId}".`);
    }
  }

  public async rejectTransfer(transferId: string, reason: string): Promise<{ transferRequest: BackendSectionTransferDTO; message: string }> {
    try {
      return await apiClient.post(`/transfers/${encodeURIComponent(transferId)}/reject`, { reason });
    } catch (err: any) {
      throw this.normalizeError(err, `Failed to reject section transfer "${transferId}".`);
    }
  }

  // ── Substitutions & Availability ────────────────────────────────────────────
  public async getSubstitutions(date?: string): Promise<BackendSubstitutionDTO[]> {
    try {
      const query = date ? `?date=${encodeURIComponent(date)}` : '';
      const res = await apiClient.get<{ substitutions: BackendSubstitutionDTO[] }>(`/substitutions${query}`);
      return res.substitutions || [];
    } catch (err: any) {
      throw this.normalizeError(err, 'Failed to fetch faculty substitutions.');
    }
  }

  public async assignSubstitution(payload: AssignSubstitutePayload): Promise<{
    substitution: BackendSubstitutionDTO;
    warning?: string;
    message: string;
  }> {
    try {
      return await apiClient.post('/substitutions/assign', payload);
    } catch (err: any) {
      throw this.normalizeError(err, 'Failed to assign faculty substitute.');
    }
  }

  public async getFacultyAvailability(facultyId?: string, date?: string): Promise<BackendFacultyAvailabilityDTO> {
    try {
      const params = new URLSearchParams();
      if (facultyId) params.append('facultyId', facultyId);
      if (date) params.append('date', date);
      const query = params.toString() ? `?${params.toString()}` : '';

      const res = await apiClient.get<{ availability: BackendFacultyAvailabilityDTO }>(`/substitutions/availability${query}`);
      return res.availability;
    } catch (err: any) {
      throw this.normalizeError(err, 'Failed to fetch faculty availability.');
    }
  }

  // ── Audit Trail ─────────────────────────────────────────────────────────────
  public async getAuditEvents(options?: {
    limit?: number;
    action?: string;
    targetType?: string;
  }): Promise<{ events: BackendAuditEventDTO[]; count: number }> {
    try {
      const params = new URLSearchParams();
      if (options?.limit) params.append('limit', options.limit.toString());
      if (options?.action && options.action !== 'ALL') params.append('action', options.action);
      if (options?.targetType && options.targetType !== 'ALL') params.append('targetType', options.targetType);
      const query = params.toString() ? `?${params.toString()}` : '';

      return await apiClient.get<{ events: BackendAuditEventDTO[]; count: number }>(`/audit/events${query}`);
    } catch (err: any) {
      throw this.normalizeError(err, 'Failed to fetch audit log trail.');
    }
  }

  // ── System Health ───────────────────────────────────────────────────────────
  public async getHealth(): Promise<{ status: string; timestamp: string; environment: string; version: string; uptime: number }> {
    try {
      const res = await apiClient.get<{ status: string; timestamp: string; environment: string; version: string; uptime: number }>('http://127.0.0.1:4000/api/health', { requiresAuth: false } as any);
      return res;
    } catch (err: any) {
      throw this.normalizeError(err, 'Backend health check failed.');
    }
  }

  private normalizeError(err: any, fallbackMessage: string): Error {
    if (err instanceof ApiError) {
      return err;
    }
    const msg = err?.message || fallbackMessage;
    return new Error(msg);
  }
}

export const superAdminApi = new SuperAdminApi();
