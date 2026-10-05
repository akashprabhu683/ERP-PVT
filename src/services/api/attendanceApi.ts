/**
 * =============================================================================
 * ATTENDANCE & TEACHING API ADAPTER
 * Connects Faculty & Teaching Workflows to Fastify Backend (/api/v1/attendance, /api/v1/classes)
 * =============================================================================
 */

import { apiClient } from './client';
import {
  BackendAttendanceSessionDTO,
  SubmitSessionResponseData,
  SubmitSessionPayload,
  BackendRosterResponse,
} from './types';
import {
  AttendanceSession,
  AttendanceRecord,
  TeachingAssignment,
  Student,
  PeriodId,
  AttendanceStatus,
} from '../../types/attendance';

export class AttendanceApi {
  /**
   * Retrieves active roster for a given class on a specific date.
   */
  public async getClassRoster(classId: string, date?: string): Promise<Student[]> {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    const res = await apiClient.get<BackendRosterResponse>(`/classes/${classId}/roster${query}`);

    return res.students.map((s) => ({
      id: s.id,
      departmentId: '',
      year: 3,
      section: 'A',
      regNo: s.regNo,
      fullName: s.fullName,
      email: s.email,
      phone: s.phone || '',
      parentPhone: s.parentPhone,
      address: s.address,
      avatarUrl: '',
      classId,
    }));
  }

  /**
   * Lists attendance sessions for faculty/department
   */
  public async getSessions(filters?: {
    facultyId?: string;
    departmentId?: string;
    date?: string;
    status?: string;
    classId?: string;
  }): Promise<AttendanceSession[]> {
    const params = new URLSearchParams();
    if (filters?.facultyId) params.append('facultyId', filters.facultyId);
    if (filters?.departmentId) params.append('departmentId', filters.departmentId);
    if (filters?.date) params.append('date', filters.date);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.classId) params.append('classId', filters.classId);

    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await apiClient.get<{ sessions: BackendAttendanceSessionDTO[] }>(
      `/attendance/sessions${qs}`
    );

    return res.sessions.map((s) => this.mapSessionDtoToModel(s));
  }

  /**
   * Gets single session details by ID
   */
  public async getSessionById(sessionId: string): Promise<AttendanceSession | null> {
    try {
      const res = await apiClient.get<{
        session: BackendAttendanceSessionDTO;
        editAllowance: { maxEdits: number; usedEdits: number };
      }>(`/attendance/sessions/${sessionId}`);
      return this.mapSessionDtoToModel(res.session);
    } catch {
      return null;
    }
  }

  /**
   * Authoritative backend roll call submission
   */
  public async submitSession(payload: SubmitSessionPayload): Promise<{
    session: AttendanceSession;
    attendanceRate: number;
    effectivePresentCount: number;
  }> {
    const res = await apiClient.post<SubmitSessionResponseData>(
      '/attendance/sessions',
      payload
    );

    return {
      session: this.mapSessionDtoToModel(res.session),
      attendanceRate: res.attendanceRate,
      effectivePresentCount: res.effectivePresentCount,
    };
  }

  /**
   * Resubmit attendance after HOD rejection
   */
  public async resubmitSession(
    sessionId: string,
    records: Array<{ studentId: string; status: AttendanceStatus; remarks?: string }>
  ): Promise<AttendanceSession> {
    const res = await apiClient.post<{ session: BackendAttendanceSessionDTO; message: string }>(
      `/attendance/sessions/${sessionId}/resubmit`,
      { records }
    );
    return this.mapSessionDtoToModel(res.session);
  }

  private mapSessionDtoToModel(dto: BackendAttendanceSessionDTO): AttendanceSession {
    const records: AttendanceRecord[] = (dto.records || []).map((r) => ({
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
      className: 'CSE III-A',
      subjectCode: 'CS8492',
      subjectName: 'Database Management Systems',
      facultyId: dto.facultyId,
      facultyName: 'Timetabled Faculty',
      departmentId: 'dept-cse',
      departmentName: 'Computer Science & Engineering',
      year: 3,
      section: 'A',
      timeSlot: '08:30 - 09:20',
      periodId: dto.periodId as PeriodId,
      sessionDate: dto.sessionDate,
      academicStatus: dto.academicStatus,
      syncStatus: 'SYNCED', // Authoritative backend result
      totalStudents: dto.totalStudents,
      presentCount: dto.presentCount,
      absentCount: dto.absentCount,
      odCount: dto.odCount,
      records,
      rejectionReason: dto.rejectionReason,
      createdAt: dto.createdAt,
      updatedAt: dto.updatedAt,
      isSubstitute: dto.isSubstitute,
      regularFacultyName: 'Prof. S. Arun Kumar',
    };
  }
}

export const attendanceApi = new AttendanceApi();
