/**
 * =============================================================================
 * REPOSITORY LAYER & DATA ACCESS COORDINATOR
 * Manages database entities, historical memberships, transactions, and audit logs.
 * =============================================================================
 */

import {
  SEED_DEPARTMENTS,
  SEED_STAFF_ACCOUNTS,
  SEED_CLASSES,
  SEED_SUBJECTS,
  SEED_TEACHING_ASSIGNMENTS,
  generateSeedStudentsForClass,
  SeedStaff,
  SeedDepartment,
  SeedClass,
  SeedSubject,
  SeedTeachingAssignment,
  SeedStudent,
} from './seedData';
import { RollCallStatus } from '../domain/calculations';
import { AcademicStatus } from '../domain/lifecycle';

export interface DbAttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  membershipId: string;
  status: RollCallStatus;
  remarks?: string;
  markedAt: string;
}

export interface DbAttendanceSession {
  id: string;
  classId: string;
  subjectId: string;
  facultyId: string;
  regularFacultyId: string;
  isSubstitute: boolean;
  substitutionId?: string;
  periodId: string;
  sessionDate: string; // YYYY-MM-DD
  academicStatus: AcademicStatus;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  odCount: number;
  rejectionReason?: string;
  hodReviewedBy?: string;
  hodReviewedAt?: string;
  createdAt: string;
  updatedAt: string;
  records: DbAttendanceRecord[];
}

export interface DbCCEditAllowance {
  sessionId: string;
  maxEdits: number;
  usedEdits: number;
  updatedAt: string;
}

export interface DbCCAttendanceEdit {
  id: string;
  sessionId: string;
  editRound: number;
  studentId: string;
  editedBy: string;
  editedAt: string;
  fromStatus: RollCallStatus;
  toStatus: RollCallStatus;
  isSameValue: boolean;
}

export interface DbStudentClassMembership {
  id: string;
  studentId: string;
  classId: string;
  isActive: boolean;
  joinedAt: string;
  leftAt?: string;
  changeReason: 'INITIAL_ENROLL' | 'TRANSFER_IN' | 'TRANSFER_OUT' | 'CC_ADDED' | 'CC_DEACTIVATED';
  changedBy?: string;
}

export interface DbSectionTransferRequest {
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

export interface DbFacultySubstitution {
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

export interface DbFacultyAvailability {
  id: string;
  staffId: string;
  date: string;
  type: 'AVAILABLE' | 'FULL_DAY_UNAVAILABLE' | 'PERIODS_UNAVAILABLE';
  unavailablePeriods: string[];
  notes?: string;
  updatedAt: string;
}

export interface DbAuditEvent {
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

export interface DbSyncOperation {
  id: string;
  clientOperationId: string;
  staffId: string;
  entityType: string;
  entityId: string;
  status: 'SUCCESS' | 'CONFLICT' | 'FAILED';
  errorMessage?: string;
  processedAt: string;
}

export class AppRepository {
  private departments: Map<string, SeedDepartment> = new Map();
  private staffAccounts: Map<string, SeedStaff> = new Map();
  private classes: Map<string, SeedClass> = new Map();
  private subjects: Map<string, SeedSubject> = new Map();
  private teachingAssignments: Map<string, SeedTeachingAssignment> = new Map();
  private students: Map<string, SeedStudent> = new Map();
  private memberships: Map<string, DbStudentClassMembership> = new Map();
  private sessions: Map<string, DbAttendanceSession> = new Map();
  private editAllowances: Map<string, DbCCEditAllowance> = new Map();
  private ccEdits: DbCCAttendanceEdit[] = [];
  private transferRequests: Map<string, DbSectionTransferRequest> = new Map();
  private substitutions: Map<string, DbFacultySubstitution> = new Map();
  private availabilities: Map<string, DbFacultyAvailability> = new Map();
  private auditEvents: DbAuditEvent[] = [];
  private syncOperations: Map<string, DbSyncOperation> = new Map();
  private revokedTokens: Set<string> = new Set();
  private resetTokens: Map<string, { token: string; expiresAt: number; attempts: number }> = new Map();

  constructor() {
    this.seedDefaults();
  }

  public async resetDevTestState(): Promise<void> {
    this.seedDefaults();
  }

  public seedDefaults() {
    this.departments.clear();
    this.staffAccounts.clear();
    this.classes.clear();
    this.subjects.clear();
    this.teachingAssignments.clear();
    this.students.clear();
    this.memberships.clear();
    this.sessions.clear();
    this.editAllowances.clear();
    this.ccEdits = [];
    this.transferRequests.clear();
    this.substitutions.clear();
    this.availabilities.clear();
    this.auditEvents = [];
    this.syncOperations.clear();

    // 1. Departments
    SEED_DEPARTMENTS.forEach((d) => this.departments.set(d.id, { ...d }));

    // 2. Staff Accounts
    SEED_STAFF_ACCOUNTS.forEach((s) => this.staffAccounts.set(s.id, { ...s }));

    // 3. Classes
    SEED_CLASSES.forEach((c) => this.classes.set(c.id, { ...c }));

    // 4. Subjects
    SEED_SUBJECTS.forEach((sub) => this.subjects.set(sub.id, { ...sub }));

    // 5. Teaching Assignments
    SEED_TEACHING_ASSIGNMENTS.forEach((asg) => this.teachingAssignments.set(asg.id, { ...asg }));

    // 6. Students & Memberships for CSE III-A and other classes
    ['class-cse-3-a', 'class-cse-3-b', 'class-cse-2-a'].forEach((classId) => {
      const studentsList = generateSeedStudentsForClass(classId, 45);
      studentsList.forEach((stud) => {
        this.students.set(stud.id, stud);
        const memId = `mem-${stud.id}-${classId}`;
        this.memberships.set(memId, {
          id: memId,
          studentId: stud.id,
          classId,
          isActive: true,
          joinedAt: '2026-06-01',
          changeReason: 'INITIAL_ENROLL',
        });
      });
    });

    // 7. Seed Past Attendance Sessions
    const today = new Date().toISOString().split('T')[0];
    const initialSession: DbAttendanceSession = {
      id: 'sess-today-p1-arun',
      classId: 'class-cse-3-a',
      subjectId: 'subj-cs8492',
      facultyId: 'user-faculty-001',
      regularFacultyId: 'user-faculty-001',
      isSubstitute: false,
      periodId: 'P1',
      sessionDate: today,
      academicStatus: 'SUBMITTED',
      totalStudents: 45,
      presentCount: 41,
      absentCount: 4,
      odCount: 0,
      createdAt: `${today}T09:15:00Z`,
      updatedAt: `${today}T09:15:00Z`,
      records: [],
    };
    this.sessions.set(initialSession.id, initialSession);
    this.editAllowances.set(initialSession.id, {
      sessionId: initialSession.id,
      maxEdits: 2,
      usedEdits: 0,
      updatedAt: `${today}T09:15:00Z`,
    });
  }

  // --- Staff & Auth ---
  public async findStaffById(id: string): Promise<SeedStaff | null> {
    return this.staffAccounts.get(id) || null;
  }

  public async findStaffByStaffId(staffId: string): Promise<SeedStaff | null> {
    const cleanId = staffId.trim().toUpperCase();
    for (const staff of this.staffAccounts.values()) {
      if (staff.staffId.toUpperCase() === cleanId || staff.email.toLowerCase() === cleanId.toLowerCase()) {
        return staff;
      }
    }
    return null;
  }

  public async findStaffByEmail(email: string): Promise<SeedStaff | null> {
    const cleanEmail = email.toLowerCase();
    for (const staff of this.staffAccounts.values()) {
      if (staff.email.toLowerCase() === cleanEmail) {
        return staff;
      }
    }
    return null;
  }

  // --- Token Revocation & Invalidation ---
  public async revokeToken(token: string): Promise<void> {
    this.revokedTokens.add(token);
  }

  public async isTokenRevoked(token: string): Promise<boolean> {
    return this.revokedTokens.has(token);
  }

  // --- Password Recovery & OTP ---
  public async createResetToken(staffId: string): Promise<string> {
    const token = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 15 * 60 * 1000; // 15 mins
    this.resetTokens.set(staffId, { token, expiresAt, attempts: 0 });
    return token;
  }

  public async getResetToken(staffId: string): Promise<{ token: string; expiresAt: number; attempts: number } | null> {
    return this.resetTokens.get(staffId) || null;
  }

  public async recordResetAttempt(staffId: string): Promise<void> {
    const item = this.resetTokens.get(staffId);
    if (item) item.attempts += 1;
  }

  public async invalidateResetToken(staffId: string): Promise<void> {
    this.resetTokens.delete(staffId);
  }

  public async createStaff(staff: SeedStaff): Promise<SeedStaff> {
    this.staffAccounts.set(staff.id, staff);
    return staff;
  }

  public async updateStaff(id: string, updates: Partial<SeedStaff>): Promise<SeedStaff> {
    const existing = this.staffAccounts.get(id);
    if (!existing) throw new Error(`Staff account ${id} not found.`);
    const updated = { ...existing, ...updates };
    this.staffAccounts.set(id, updated);
    return updated;
  }

  public async listPendingStaff(departmentId?: string): Promise<SeedStaff[]> {
    return Array.from(this.staffAccounts.values()).filter((s) => {
      if (s.membershipStatus !== 'PENDING') return false;
      if (departmentId && s.homeDepartmentId !== departmentId) return false;
      return true;
    });
  }

  // --- Departments & Classes ---
  public async listDepartments(): Promise<SeedDepartment[]> {
    return Array.from(this.departments.values());
  }

  public async getDepartmentById(id: string): Promise<SeedDepartment | null> {
    return this.departments.get(id) || null;
  }

  public async listClasses(departmentId?: string): Promise<SeedClass[]> {
    return Array.from(this.classes.values()).filter((c) => !departmentId || c.departmentId === departmentId);
  }

  public async getClassById(id: string): Promise<SeedClass | null> {
    return this.classes.get(id) || null;
  }

  // --- Students & Memberships ---
  public async getActiveRosterForClass(classId: string, effectiveDateStr?: string): Promise<Array<SeedStudent & { membershipId: string }>> {
    const targetDate = effectiveDateStr || new Date().toISOString().split('T')[0];
    const results: Array<SeedStudent & { membershipId: string }> = [];

    for (const mem of this.memberships.values()) {
      if (mem.classId === classId && mem.isActive) {
        if (mem.joinedAt <= targetDate && (!mem.leftAt || mem.leftAt > targetDate)) {
          const student = this.students.get(mem.studentId);
          if (student) {
            results.push({ ...student, membershipId: mem.id });
          }
        }
      }
    }
    return results;
  }

  public async transferStudentSection(
    studentId: string,
    fromClassId: string,
    toClassId: string,
    effectiveDateStr: string,
    actorId: string
  ): Promise<void> {
    // 1. Deactivate old membership
    for (const mem of this.memberships.values()) {
      if (mem.studentId === studentId && mem.classId === fromClassId && mem.isActive) {
        mem.isActive = false;
        mem.leftAt = effectiveDateStr;
        mem.changeReason = 'TRANSFER_OUT';
        mem.changedBy = actorId;
      }
    }

    // 2. Create new membership in target section
    const newMemId = `mem-${studentId}-${toClassId}`;
    this.memberships.set(newMemId, {
      id: newMemId,
      studentId,
      classId: toClassId,
      isActive: true,
      joinedAt: effectiveDateStr,
      changeReason: 'TRANSFER_IN',
      changedBy: actorId,
    });
  }

  // --- Teaching Assignments ---
  public async listAssignmentsForFaculty(staffId: string): Promise<SeedTeachingAssignment[]> {
    return Array.from(this.teachingAssignments.values()).filter((a) => a.staffId === staffId);
  }

  public async getAssignmentById(id: string): Promise<SeedTeachingAssignment | null> {
    return this.teachingAssignments.get(id) || null;
  }

  // --- Attendance Sessions & Records ---
  public async getSessionById(id: string): Promise<DbAttendanceSession | null> {
    return this.sessions.get(id) || null;
  }

  public async listSessions(filters?: {
    facultyId?: string;
    departmentId?: string;
    sessionDate?: string;
    academicStatus?: string;
    classId?: string;
  }): Promise<DbAttendanceSession[]> {
    return Array.from(this.sessions.values()).filter((s) => {
      if (filters?.facultyId && s.facultyId !== filters.facultyId) return false;
      if (filters?.sessionDate && s.sessionDate !== filters.sessionDate) return false;
      if (filters?.academicStatus && s.academicStatus !== filters.academicStatus) return false;
      if (filters?.classId && s.classId !== filters.classId) return false;
      return true;
    });
  }

  public async saveSession(session: DbAttendanceSession): Promise<DbAttendanceSession> {
    this.sessions.set(session.id, { ...session });
    if (!this.editAllowances.has(session.id)) {
      this.editAllowances.set(session.id, {
        sessionId: session.id,
        maxEdits: 2,
        usedEdits: 0,
        updatedAt: session.updatedAt,
      });
    }
    return session;
  }

  // --- CC Edit Allowance ---
  public async getCCEditAllowance(sessionId: string): Promise<DbCCEditAllowance> {
    let allowance = this.editAllowances.get(sessionId);
    if (!allowance) {
      allowance = {
        sessionId,
        maxEdits: 2,
        usedEdits: 0,
        updatedAt: new Date().toISOString(),
      };
      this.editAllowances.set(sessionId, allowance);
    }
    return allowance;
  }

  public async recordCCEdit(
    sessionId: string,
    newUsedEdits: number,
    edits: Array<{ studentId: string; fromStatus: RollCallStatus; toStatus: RollCallStatus; isSameValue: boolean }>,
    actorId: string
  ): Promise<void> {
    const allowance = await this.getCCEditAllowance(sessionId);
    allowance.usedEdits = newUsedEdits;
    allowance.updatedAt = new Date().toISOString();

    const round = newUsedEdits;
    edits.forEach((e) => {
      this.ccEdits.push({
        id: `edit-${Date.now()}-${Math.random()}`,
        sessionId,
        editRound: round,
        studentId: e.studentId,
        editedBy: actorId,
        editedAt: new Date().toISOString(),
        fromStatus: e.fromStatus,
        toStatus: e.toStatus,
        isSameValue: e.isSameValue,
      });
    });
  }

  // --- Transfer Requests ---
  public async createTransferRequest(req: DbSectionTransferRequest): Promise<DbSectionTransferRequest> {
    this.transferRequests.set(req.id, req);
    return req;
  }

  public async getTransferRequestById(id: string): Promise<DbSectionTransferRequest | null> {
    return this.transferRequests.get(id) || null;
  }

  public async listTransferRequests(status?: string): Promise<DbSectionTransferRequest[]> {
    return Array.from(this.transferRequests.values()).filter((r) => !status || r.status === status);
  }

  public async updateTransferRequest(id: string, updates: Partial<DbSectionTransferRequest>): Promise<DbSectionTransferRequest> {
    const existing = this.transferRequests.get(id);
    if (!existing) throw new Error(`Transfer request ${id} not found.`);
    const updated = { ...existing, ...updates };
    this.transferRequests.set(id, updated);
    return updated;
  }

  // --- Substitutions & Availability ---
  public async createSubstitution(sub: DbFacultySubstitution): Promise<DbFacultySubstitution> {
    this.substitutions.set(sub.id, sub);
    return sub;
  }

  public async listSubstitutions(dateStr?: string): Promise<DbFacultySubstitution[]> {
    return Array.from(this.substitutions.values()).filter((s) => !dateStr || s.sessionDate === dateStr);
  }

  public async getFacultyAvailability(staffId: string, dateStr: string): Promise<DbFacultyAvailability | null> {
    return this.availabilities.get(`${staffId}_${dateStr}`) || null;
  }

  public async setFacultyAvailability(avail: DbFacultyAvailability): Promise<DbFacultyAvailability> {
    this.availabilities.set(`${avail.staffId}_${avail.date}`, avail);
    return avail;
  }

  // --- Audit Events (Immutable Append-only) ---
  public async appendAuditEvent(event: Omit<DbAuditEvent, 'id' | 'timestamp'>): Promise<DbAuditEvent> {
    const fullEvent: DbAuditEvent = {
      ...event,
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      timestamp: new Date().toISOString(),
    };
    this.auditEvents.push(fullEvent);
    return fullEvent;
  }

  public async listAuditEvents(limit: number = 100): Promise<DbAuditEvent[]> {
    return [...this.auditEvents].reverse().slice(0, limit);
  }

  // --- Idempotency & Sync ---
  public async getSyncOperation(clientOperationId: string): Promise<DbSyncOperation | null> {
    return this.syncOperations.get(clientOperationId) || null;
  }

  public async recordSyncOperation(op: DbSyncOperation): Promise<void> {
    this.syncOperations.set(op.clientOperationId, op);
  }
}

export const repository = new AppRepository();
