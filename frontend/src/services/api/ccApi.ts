/**
 * =============================================================================
 * CLASS COORDINATOR (CC) API ADAPTER
 * Connects Class Coordinator Workflows to Fastify Backend
 * =============================================================================
 */

import { apiClient } from './client';
import { CCEditPayload, CCEditResponseData, SectionTransferRequestPayload } from './types';
import { AttendanceSession, AttendanceStatus, Student } from '../../types/attendance';
import { attendanceApi } from './attendanceApi';

export class CCApi {
  /**
   * Retrieves active roster for the CC's class
   */
  public async getClassRoster(classId: string, date?: string): Promise<Student[]> {
    return attendanceApi.getClassRoster(classId, date);
  }

  /**
   * Retrieves attendance sessions for CC oversight
   */
  public async getClassSessions(classId: string, date?: string): Promise<AttendanceSession[]> {
    return attendanceApi.getSessions({ classId, date });
  }

  /**
   * Gets CC edit allowance for a session (max 2 rounds)
   */
  public async getEditAllowance(sessionId: string): Promise<{ maxEdits: number; usedEdits: number }> {
    const res = await apiClient.get<{
      session: any;
      editAllowance: { maxEdits: number; usedEdits: number };
    }>(`/attendance/sessions/${sessionId}`);
    return res.editAllowance;
  }

  /**
   * Submits CC batch edit round (authoritatively evaluated on backend)
   */
  public async submitCCBatchEdit(
    sessionId: string,
    edits: Array<{ studentId: string; fromStatus: AttendanceStatus; toStatus: AttendanceStatus }>
  ): Promise<CCEditResponseData> {
    const payload: CCEditPayload = {
      edits: edits.map((e) => ({
        studentId: e.studentId,
        fromStatus: e.fromStatus,
        toStatus: e.toStatus,
      })),
    };

    return apiClient.patch<CCEditResponseData>(`/attendance/sessions/${sessionId}/cc-edit`, payload);
  }

  /**
   * Requests a section transfer for a student
   */
  public async requestSectionTransfer(payload: SectionTransferRequestPayload): Promise<void> {
    await apiClient.post('/transfers/request', payload);
  }
}

export const ccApi = new CCApi();
