/**
 * =============================================================================
 * HOD (HEAD OF DEPARTMENT) API ADAPTER
 * Connects HOD Review, Decision, Membership & Class Workflows to Fastify Backend
 * =============================================================================
 */

import { apiClient } from './client';
import { HODReviewEditPayload, AssignSubstitutePayload } from './types';
import { AttendanceSession, AttendanceStatus, AttendanceRecord, PeriodId } from '../../types/attendance';

export class HODApi {
  /**
   * Retrieves pending sessions submitted for review
   */
  public async getPendingReviews(): Promise<AttendanceSession[]> {
    const res = await apiClient.get<{ pendingReviews: any[] }>('/reviews/pending');
    return res.pendingReviews.map((dto) => this.mapSessionDto(dto));
  }

  /**
   * Accepts an attendance session
   */
  public async acceptSession(sessionId: string): Promise<AttendanceSession> {
    const res = await apiClient.post<{ session: any; message: string }>(
      `/reviews/${sessionId}/accept`
    );
    return this.mapSessionDto(res.session);
  }

  /**
   * Rejects an attendance session with mandatory reason
   */
  public async rejectSession(sessionId: string, reason: string): Promise<AttendanceSession> {
    const res = await apiClient.post<{ session: any; message: string }>(
      `/reviews/${sessionId}/reject`,
      { reason }
    );
    return this.mapSessionDto(res.session);
  }

  /**
   * HOD window edit
   */
  public async editSession(sessionId: string, payload: HODReviewEditPayload): Promise<AttendanceSession> {
    const res = await apiClient.patch<{ session: any; message: string }>(
      `/reviews/${sessionId}/edit`,
      payload
    );
    return this.mapSessionDto(res.session);
  }

  /**
   * Lists pending faculty membership registrations
   */
  public async getPendingMemberships(): Promise<any[]> {
    const res = await apiClient.get<{ pendingMemberships: any[] }>('/memberships/pending');
    return res.pendingMemberships;
  }

  /**
   * Approves faculty membership
   */
  public async approveMembership(staffId: string): Promise<void> {
    await apiClient.post(`/memberships/${staffId}/approve`);
  }

  /**
   * Rejects faculty membership with reason
   */
  public async rejectMembership(staffId: string, reason: string): Promise<void> {
    await apiClient.post(`/memberships/${staffId}/reject`, { reason });
  }

  /**
   * Assigns a Class Coordinator
   */
  public async assignCoordinator(classId: string, facultyId: string): Promise<void> {
    await apiClient.post(`/classes/${classId}/coordinator`, { facultyId });
  }

  /**
   * Assigns a faculty substitute
   */
  public async assignSubstitute(payload: AssignSubstitutePayload): Promise<any> {
    return apiClient.post('/substitutions/assign', payload);
  }

  /**
   * Approves section transfer
   */
  public async approveTransfer(transferId: string, effectiveDate: string): Promise<void> {
    await apiClient.post(`/transfers/${transferId}/approve`, { effectiveDate });
  }

  /**
   * Rejects section transfer
   */
  public async rejectTransfer(transferId: string, reason: string): Promise<void> {
    await apiClient.post(`/transfers/${transferId}/reject`, { reason });
  }

  private mapSessionDto(dto: any): AttendanceSession {
    const records: AttendanceRecord[] = (dto.records || []).map((r: any) => ({
      id: r.id,
      sessionId: r.sessionId,
      studentId: r.studentId,
      status: r.status as AttendanceStatus,
      remarks: r.remarks,
      markedAt: r.markedAt,
    }));

    return {
      id: dto.id,
      classId: dto.classId,
      className: dto.className,
      subjectCode: dto.subjectCode,
      subjectName: dto.subjectName,
      facultyId: dto.facultyId,
      facultyName: dto.facultyName || 'Timetabled Faculty',
      regularFacultyName: dto.regularFacultyName,
      isSubstitute: dto.isSubstitute,
      departmentId: dto.departmentId || 'dept-cse',
      departmentName: dto.departmentName || 'Computer Science & Engineering',
      year: dto.year || 3,
      section: dto.section || 'A',
      timeSlot: dto.timeSlot || '08:30 - 09:20',
      periodId: dto.periodId as PeriodId,
      sessionDate: dto.sessionDate,
      academicStatus: dto.academicStatus,
      syncStatus: 'SYNCED',
      totalStudents: dto.totalStudents,
      presentCount: dto.presentCount,
      absentCount: dto.absentCount,
      odCount: dto.odCount,
      records,
      rejectionReason: dto.rejectionReason,
      hodReviewedAt: dto.hodReviewedAt,
      hodReviewedBy: dto.hodReviewedBy,
      createdAt: dto.createdAt,
      updatedAt: dto.updatedAt,
    };
  }
}

export const hodApi = new HODApi();
