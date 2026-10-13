import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  TeachingAssignment,
  AttendanceSession,
  FacultyAvailability,
  PeriodId,
  Student,
  AttendanceRecord,
  AttendanceStatus,
  AcademicStatus,
} from '../../types/attendance';
import { AttendanceStorage } from '../attendanceStorage';

const STORAGE_KEYS = {
  ASSIGNMENTS: '@campus_erp_teaching_assignments_v1',
  SESSIONS: '@campus_erp_faculty_sessions_v1',
  AVAILABILITY: '@campus_erp_faculty_availability_v1',
};

// Initial Realistic Teaching Assignments
// Note: Includes cross-department teaching (e.g. CSE faculty teaching in ECE department)
export const INITIAL_TEACHING_ASSIGNMENTS: TeachingAssignment[] = [
  // Dr. Rajesh Sharma (FAC001) - CSE Faculty
  {
    id: 'asg-rajesh-p1',
    facultyId: 'FAC001',
    facultyName: 'Dr. Rajesh Sharma',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'B',
    className: 'CSE · Year 3 · B',
    subjectCode: 'CS8492',
    subjectName: 'Database Management Systems',
    periodId: 'P1',
    dayOfWeek: 'Monday',
    room: 'Hall 302',
  },
  {
    id: 'asg-rajesh-p2',
    facultyId: 'FAC001',
    facultyName: 'Dr. Rajesh Sharma',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 1,
    section: 'A',
    className: 'CSE · Year 1 · A',
    subjectCode: 'GE8151',
    subjectName: 'Problem Solving and Python Programming',
    periodId: 'P2',
    dayOfWeek: 'Monday',
    room: 'Hall 101',
  },
  {
    id: 'asg-rajesh-p3',
    facultyId: 'FAC001',
    facultyName: 'Dr. Rajesh Sharma',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 2,
    section: 'A',
    className: 'CSE · Year 2 · Section A',
    subjectCode: 'CS8391',
    subjectName: 'Data Structures',
    periodId: 'P3',
    dayOfWeek: 'Monday',
    room: 'Hall 201',
  },
  {
    id: 'asg-rajesh-p4',
    facultyId: 'FAC001',
    facultyName: 'Dr. Rajesh Sharma',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 4,
    section: 'A',
    className: 'CSE · Year 4 · A',
    subjectCode: 'CS8791',
    subjectName: 'Cloud Architecture & DevOps',
    periodId: 'P4',
    dayOfWeek: 'Monday',
    room: 'Hall 401',
  },

  // Prof. Punitha (CC001) - Class Coordinator for CSE III-A
  {
    id: 'asg-punitha-mon-p1',
    facultyId: 'CC001',
    facultyName: 'Prof. Punitha',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    className: 'III CSE A',
    subjectCode: 'CS8451',
    subjectName: 'Operating Systems',
    periodId: 'P1',
    dayOfWeek: 'Monday',
    room: 'Hall 301',
  },
  {
    id: 'asg-punitha-mon-p3',
    facultyId: 'CC001',
    facultyName: 'Prof. Punitha',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    className: 'III CSE A',
    subjectCode: 'CS8461',
    subjectName: 'Operating Systems Laboratory',
    periodId: 'P3',
    dayOfWeek: 'Monday',
    room: 'Lab CSE-1',
  },
  {
    id: 'asg-punitha-mon-p4',
    facultyId: 'CC001',
    facultyName: 'Prof. Punitha',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    className: 'III CSE A',
    subjectCode: 'CS8461',
    subjectName: 'Operating Systems Laboratory',
    periodId: 'P4',
    dayOfWeek: 'Monday',
    room: 'Lab CSE-1',
  },
  {
    id: 'asg-punitha-mon-p5',
    facultyId: 'CC001',
    facultyName: 'Prof. Punitha',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-it',
    teachingDepartmentName: 'Information Technology',
    year: 2,
    section: 'A',
    className: 'II IT A',
    subjectCode: 'IT8391',
    subjectName: 'System Software Fundamentals',
    periodId: 'P5',
    dayOfWeek: 'Monday',
    room: 'Hall 203',
  },
  {
    id: 'asg-punitha-tue-p2',
    facultyId: 'CC001',
    facultyName: 'Prof. Punitha',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    className: 'III CSE A',
    subjectCode: 'CS8451',
    subjectName: 'Operating Systems',
    periodId: 'P2',
    dayOfWeek: 'Tuesday',
    room: 'Hall 301',
  },
  {
    id: 'asg-punitha-tue-p6',
    facultyId: 'CC001',
    facultyName: 'Prof. Punitha',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 4,
    section: 'A',
    className: 'IV CSE A',
    subjectCode: 'CS8702',
    subjectName: 'Cloud & Distributed Systems',
    periodId: 'P6',
    dayOfWeek: 'Tuesday',
    room: 'Hall 401',
  },
  {
    id: 'asg-punitha-wed-p1',
    facultyId: 'CC001',
    facultyName: 'Prof. Punitha',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    className: 'III CSE A',
    subjectCode: 'CS8451',
    subjectName: 'Operating Systems',
    periodId: 'P1',
    dayOfWeek: 'Wednesday',
    room: 'Hall 301',
  },
  {
    id: 'asg-punitha-wed-p4',
    facultyId: 'CC001',
    facultyName: 'Prof. Punitha',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-it',
    teachingDepartmentName: 'Information Technology',
    year: 2,
    section: 'A',
    className: 'II IT A',
    subjectCode: 'IT8391',
    subjectName: 'System Software Fundamentals',
    periodId: 'P4',
    dayOfWeek: 'Wednesday',
    room: 'Hall 203',
  },
  {
    id: 'asg-punitha-thu-p3',
    facultyId: 'CC001',
    facultyName: 'Prof. Punitha',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    className: 'III CSE A',
    subjectCode: 'CS8451',
    subjectName: 'Operating Systems',
    periodId: 'P3',
    dayOfWeek: 'Thursday',
    room: 'Hall 301',
  },
  {
    id: 'asg-punitha-fri-p4',
    facultyId: 'CC001',
    facultyName: 'Prof. Punitha',
    homeDepartmentId: 'dept-cse',
    homeDepartmentName: 'Computer Science & Engineering',
    teachingDepartmentId: 'dept-cse',
    teachingDepartmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    className: 'III CSE A',
    subjectCode: 'CS8451',
    subjectName: 'Operating Systems',
    periodId: 'P4',
    dayOfWeek: 'Friday',
    room: 'Hall 301',
  },
];

// Initial Realistic Past Sessions with Full Lifecycle States
const todayDateStr = new Date().toISOString().split('T')[0];

export const INITIAL_FACULTY_SESSIONS: AttendanceSession[] = [
  // Today's Accepted Session - P1 (CSE Year 3 B)
  {
    id: 'sess-today-p1-rajesh',
    facultyId: 'FAC001',
    facultyName: 'Dr. Rajesh Sharma',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'B',
    className: 'CSE · Year 3 · B',
    subjectCode: 'CS8492',
    subjectName: 'Database Management Systems',
    periodId: 'P1',
    sessionDate: todayDateStr,
    timeSlot: '08:30–09:20',
    academicStatus: 'ACCEPTED',
    syncStatus: 'SYNCED',
    totalStudents: 45,
    presentCount: 40,
    absentCount: 3,
    odCount: 2,
    createdAt: `${todayDateStr}T09:15:00Z`,
    updatedAt: `${todayDateStr}T09:25:00Z`,
    records: [],
  },
  // Today's REJECTED Session - P2 (CSE Year 1 A - Reason: roll mismatch)
  {
    id: 'sess-today-p2-rejected',
    facultyId: 'FAC001',
    facultyName: 'Dr. Rajesh Sharma',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 1,
    section: 'A',
    className: 'CSE · Year 1 · A',
    subjectCode: 'GE8151',
    subjectName: 'Problem Solving and Python Programming',
    periodId: 'P2',
    sessionDate: todayDateStr,
    timeSlot: '09:20–10:10',
    academicStatus: 'REJECTED',
    syncStatus: 'SYNCED',
    rejectionReason: 'roll mismatch',
    hodReviewedAt: `${todayDateStr}T10:15:00Z`,
    hodReviewedBy: 'Dr. K. Meenakshi (HOD)',
    totalStudents: 45,
    presentCount: 38,
    absentCount: 5,
    odCount: 2,
    createdAt: `${todayDateStr}T10:05:00Z`,
    updatedAt: `${todayDateStr}T10:15:00Z`,
    records: [],
  },
  // Today's Submitted Session in HOD Review Queue - P3 (CSE Year 2 Section A)
  {
    id: 'sess-today-p3-review-queue',
    facultyId: 'FAC001',
    facultyName: 'Dr. Rajesh Sharma',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 2,
    section: 'A',
    className: 'CSE · Year 2 · Section A',
    subjectCode: 'CS8391',
    subjectName: 'Data Structures',
    periodId: 'P3',
    sessionDate: todayDateStr,
    timeSlot: '10:10–11:00',
    academicStatus: 'SUBMITTED',
    syncStatus: 'SYNCED',
    totalStudents: 44,
    presentCount: 38,
    absentCount: 4,
    odCount: 2,
    createdAt: `${todayDateStr}T11:02:00Z`,
    updatedAt: `${todayDateStr}T11:02:00Z`,
    records: [
      { id: 'rec-1', sessionId: 'sess-today-p3-review-queue', studentId: 'stu-divya', status: 'A', markedAt: `${todayDateStr}T11:02:00Z` },
      { id: 'rec-2', sessionId: 'sess-today-p3-review-queue', studentId: 'stu-hari', status: 'A', markedAt: `${todayDateStr}T11:02:00Z` },
      { id: 'rec-3', sessionId: 'sess-today-p3-review-queue', studentId: 'stu-karan', status: 'A', markedAt: `${todayDateStr}T11:02:00Z` },
      { id: 'rec-4', sessionId: 'sess-today-p3-review-queue', studentId: 'stu-sneha', status: 'A', markedAt: `${todayDateStr}T11:02:00Z` },
    ],
  },
  // Yesterday's FINAL locked Session
  {
    id: 'sess-yesterday-p4-final',
    facultyId: 'FAC001',
    facultyName: 'Prof. S. Arun Kumar',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 4,
    section: 'A',
    className: 'CSE IV-A',
    subjectCode: 'CS8791',
    subjectName: 'Cloud Architecture & DevOps',
    periodId: 'P4',
    sessionDate: '2026-09-26',
    timeSlot: '11:15 - 12:00',
    academicStatus: 'FINAL',
    syncStatus: 'SYNCED',
    totalStudents: 45,
    presentCount: 42,
    absentCount: 2,
    odCount: 1,
    createdAt: '2026-09-26T11:50:00Z',
    updatedAt: '2026-09-26T13:00:00Z',
    records: [],
  },
  // Session for CC Priya
  {
    id: 'sess-priya-p1',
    facultyId: 'CC001',
    facultyName: 'Prof. T. Priya',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science & Engineering',
    year: 3,
    section: 'A',
    className: 'CSE III-A',
    subjectCode: 'CS8451',
    subjectName: 'Operating Systems',
    periodId: 'P1',
    sessionDate: todayDateStr,
    timeSlot: '08:30 - 09:20',
    academicStatus: 'SUBMITTED',
    syncStatus: 'SYNCED',
    totalStudents: 45,
    presentCount: 43,
    absentCount: 2,
    odCount: 0,
    createdAt: `${todayDateStr}T09:18:00Z`,
    updatedAt: `${todayDateStr}T09:18:00Z`,
    records: [],
  },
];

type TeachingStateListener = () => void;
const listeners: Set<TeachingStateListener> = new Set();

class MockTeachingService {
  private assignments: TeachingAssignment[] = [];
  private sessions: AttendanceSession[] = [];
  private availabilityMap: Record<string, FacultyAvailability> = {};
  private initialized: boolean = false;

  private notify() {
    listeners.forEach((fn) => fn());
  }

  subscribe(listener: TeachingStateListener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      const storedAsg = await AsyncStorage.getItem(STORAGE_KEYS.ASSIGNMENTS);
      this.assignments = storedAsg ? JSON.parse(storedAsg) : [...INITIAL_TEACHING_ASSIGNMENTS];

      const storedSess = await AsyncStorage.getItem(STORAGE_KEYS.SESSIONS);
      this.sessions = storedSess ? JSON.parse(storedSess) : [...INITIAL_FACULTY_SESSIONS];

      const storedAvail = await AsyncStorage.getItem(STORAGE_KEYS.AVAILABILITY);
      this.availabilityMap = storedAvail ? JSON.parse(storedAvail) : {};
    } catch {
      this.assignments = [...INITIAL_TEACHING_ASSIGNMENTS];
      this.sessions = [...INITIAL_FACULTY_SESSIONS];
      this.availabilityMap = {};
    }

    this.initialized = true;
  }

  async persistSessions(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(this.sessions));
      this.notify();
    } catch (e) {
      console.warn('Failed to persist sessions', e);
    }
  }

  async persistAssignments(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(this.assignments));
      this.notify();
    } catch (e) {
      console.warn('Failed to persist assignments', e);
    }
  }

  async addAssignment(asg: TeachingAssignment): Promise<void> {
    await this.initialize();
    this.assignments.unshift(asg);
    await this.persistAssignments();
  }

  async removeAssignment(assignmentId: string): Promise<void> {
    await this.initialize();
    this.assignments = this.assignments.filter((a) => a.id !== assignmentId);
    await this.persistAssignments();
  }

  async updateSession(updatedSession: AttendanceSession): Promise<AttendanceSession> {
    await this.initialize();
    const idx = this.sessions.findIndex((s) => s.id === updatedSession.id);
    if (idx !== -1) {
      this.sessions[idx] = updatedSession;
    } else {
      this.sessions.unshift(updatedSession);
    }
    await this.persistSessions();
    return updatedSession;
  }

  private async persistAvailability(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.AVAILABILITY, JSON.stringify(this.availabilityMap));
      this.notify();
    } catch (e) {
      console.warn('Failed to persist availability', e);
    }
  }

  // -------------------------------------------------------------
  // Teaching Assignments
  // -------------------------------------------------------------

  async getAssignmentsForFaculty(facultyStaffId: string): Promise<TeachingAssignment[]> {
    await this.initialize();
    return this.assignments.filter((a) => a.facultyId === facultyStaffId);
  }

  async getCurrentAssignmentForPeriod(
    facultyStaffId: string,
    periodId: PeriodId
  ): Promise<TeachingAssignment | null> {
    await this.initialize();
    const found = this.assignments.find(
      (a) => a.facultyId === facultyStaffId && a.periodId === periodId
    );
    return found || null;
  }

  // -------------------------------------------------------------
  // Faculty Availability
  // -------------------------------------------------------------

  async getAvailability(facultyStaffId: string, dateStr?: string): Promise<FacultyAvailability> {
    await this.initialize();
    const date = dateStr || new Date().toISOString().split('T')[0];
    const key = `${facultyStaffId}_${date}`;

    if (this.availabilityMap[key]) {
      return this.availabilityMap[key];
    }

    return {
      facultyId: facultyStaffId,
      date,
      type: 'AVAILABLE',
      unavailablePeriods: [],
      updatedAt: new Date().toISOString(),
    };
  }

  async setAvailability(
    facultyStaffId: string,
    type: FacultyAvailability['type'],
    unavailablePeriods: PeriodId[],
    notes?: string
  ): Promise<FacultyAvailability> {
    await this.initialize();
    const date = new Date().toISOString().split('T')[0];
    const key = `${facultyStaffId}_${date}`;

    const newRecord: FacultyAvailability = {
      facultyId: facultyStaffId,
      date,
      type,
      unavailablePeriods: type === 'AVAILABLE' ? [] : type === 'FULL_DAY_UNAVAILABLE' ? ['P1','P2','P3','P4','P5','P6','P7','P8'] : unavailablePeriods,
      notes,
      updatedAt: new Date().toISOString(),
    };

    this.availabilityMap[key] = newRecord;
    await this.persistAvailability();
    return newRecord;
  }

  isPeriodUnavailable(facultyStaffId: string, periodId: PeriodId, dateStr?: string): boolean {
    const date = dateStr || new Date().toISOString().split('T')[0];
    const key = `${facultyStaffId}_${date}`;
    const avail = this.availabilityMap[key];
    if (!avail || avail.type === 'AVAILABLE') return false;
    if (avail.type === 'FULL_DAY_UNAVAILABLE') return true;
    return avail.unavailablePeriods.includes(periodId);
  }

  // -------------------------------------------------------------
  // Attendance Sessions & Lifecycle
  // -------------------------------------------------------------

  async getSessionsForFaculty(facultyStaffId: string): Promise<AttendanceSession[]> {
    await this.initialize();
    return this.sessions.filter((s) => s.facultyId === facultyStaffId);
  }

  async getSessionById(sessionId: string): Promise<AttendanceSession | null> {
    await this.initialize();
    return this.sessions.find((s) => s.id === sessionId) || null;
  }

  async getSessionForAssignmentToday(
    assignmentId: string,
    facultyStaffId: string,
    periodId: PeriodId
  ): Promise<AttendanceSession | null> {
    await this.initialize();
    const today = new Date().toISOString().split('T')[0];
    return (
      this.sessions.find(
        (s) =>
          s.facultyId === facultyStaffId &&
          s.sessionDate === today &&
          s.periodId === periodId
      ) || null
    );
  }

  async submitAttendance(
    assignment: TeachingAssignment,
    facultyStaffId: string,
    facultyName: string,
    periodId: PeriodId,
    records: AttendanceRecord[],
    presentCount: number,
    absentCount: number,
    odCount: number,
    existingSessionId?: string
  ): Promise<AttendanceSession> {
    await this.initialize();
    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();

    const existingIndex = existingSessionId
      ? this.sessions.findIndex((s) => s.id === existingSessionId)
      : this.sessions.findIndex(
          (s) =>
            s.facultyId === facultyStaffId &&
            s.sessionDate === today &&
            s.periodId === periodId
        );

    // Determine lifecycle state transition
    let academicStatus: AcademicStatus = 'SUBMITTED';
    if (existingIndex !== -1 && this.sessions[existingIndex].academicStatus === 'REJECTED') {
      academicStatus = 'RESUBMITTED';
    }

    const session: AttendanceSession = {
      id: existingIndex !== -1 ? this.sessions[existingIndex].id : `sess-${Date.now()}`,
      facultyId: facultyStaffId,
      facultyName,
      departmentId: assignment.teachingDepartmentId,
      departmentName: assignment.teachingDepartmentName,
      year: assignment.year,
      section: assignment.section,
      className: assignment.className,
      subjectCode: assignment.subjectCode,
      subjectName: assignment.subjectName,
      periodId,
      sessionDate: today,
      timeSlot: `${assignment.periodId} (College Schedule)`,
      academicStatus,
      syncStatus: 'SYNCED', // Simulated immediate cloud sync
      totalStudents: records.length,
      presentCount,
      absentCount,
      odCount,
      rejectionReason: undefined, // Cleared upon resubmission
      createdAt: existingIndex !== -1 ? this.sessions[existingIndex].createdAt : nowIso,
      updatedAt: nowIso,
      records,
    };

    if (existingIndex !== -1) {
      this.sessions[existingIndex] = session;
    } else {
      this.sessions.unshift(session);
    }

    await this.persistSessions();
    return session;
  }

  async getStudentsForAssignment(assignment: TeachingAssignment): Promise<Student[]> {
    const fromStorage = await AttendanceStorage.getStudentsForSection(
      assignment.teachingDepartmentId,
      assignment.year,
      assignment.section
    );
    if (fromStorage && fromStorage.length > 0) return fromStorage;

    const NAMES = [
      'Arun Kumar', 'Divya S', 'Karthik R', 'Meena L', 'Naveen P',
      'Pooja S', 'Rahul M', 'Sneha V', 'Hari V', 'Karan Singhania',
      'Ananya Patel', 'Rohan Verma', 'Isha Deshmukh', 'Aditya Nair', 'Vikram Malhotra',
      'Kabir Sengupta', 'Deepak S', 'Arjun Reddy', 'Kavya Pillai', 'Siddharth Roy',
      'Tanvi Mehta', 'Varun Rao', 'Meera Bhatt', 'Rishi Kapoor', 'Avani Gupta',
      'Nisha Aggarwal', 'Devendra Chouhan', 'Rhea Bansal', 'Harsh Vardhan', 'Shreya Saxena',
      'Yashvardhan Jain', 'Anika Nambiar', 'Gaurav Tiwari', 'Simran Kaur', 'Manish Pandey',
      'Priyanka Das', 'Karthick J', 'Rupal Mishra', 'Aman Tripathi', 'Sakshi Goel',
      'Tarun Mittal', 'Neha Soni', 'Prateek Shukla', 'Zoya Khan', 'Sameer Quadri'
    ];

    const prefix = assignment.year === 2 ? '22CS' : assignment.year === 1 ? '23CS' : assignment.year === 3 ? '21CS' : '20CS';

    return NAMES.map((name, idx) => {
      const numStr = (idx + 1).toString().padStart(3, '0');
      return {
        id: `stu-${assignment.year}-${assignment.section}-${idx + 1}`,
        regNo: `${prefix}${numStr}`,
        fullName: name,
        departmentId: assignment.teachingDepartmentId,
        departmentName: assignment.teachingDepartmentName,
        year: assignment.year,
        section: assignment.section,
        email: `${name.toLowerCase().replace(/\s+/g, '.')}@college.edu`,
        phone: `+91 98${(10000000 + idx).toString().slice(0, 8)}`,
        parentPhone: `+91 94${(20000000 + idx).toString().slice(0, 8)}`,
        avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400`,
      };
    });
  }

  /**
   * Applies a set of record changes to an existing session and recalculates the tallies.
   * Used by CC oversight edits so the actual session data reflects the changes.
   * The editedBy string identifies who made the change (CC staff ID).
   */
  async applySessionRecords(
    sessionId: string,
    changedRecords: Record<string, AttendanceStatus>,
    editedBy: string
  ): Promise<AttendanceSession> {
    await this.initialize();
    const idx = this.sessions.findIndex((s) => s.id === sessionId);
    if (idx === -1) throw new Error('Session not found.');

    const session = this.sessions[idx];
    // Build updated records array: start from existing records, apply changes
    const nowIso = new Date().toISOString();
    const existingRecordsMap: Record<string, AttendanceRecord> = {};
    (session.records || []).forEach((r) => {
      existingRecordsMap[r.studentId] = r;
    });

    // Apply changed statuses
    for (const [studentId, newStatus] of Object.entries(changedRecords)) {
      if (existingRecordsMap[studentId]) {
        existingRecordsMap[studentId] = {
          ...existingRecordsMap[studentId],
          status: newStatus,
          markedAt: nowIso,
          remarks: `CC edited by ${editedBy}`,
        };
      } else {
        // Record doesn't exist yet (e.g. session has empty records array) — create it
        existingRecordsMap[studentId] = {
          id: `rec-cc-${Date.now()}-${studentId}`,
          sessionId,
          studentId,
          status: newStatus,
          markedAt: nowIso,
          remarks: `CC edited by ${editedBy}`,
        };
      }
    }

    const updatedRecords = Object.values(existingRecordsMap);

    // Recalculate tallies
    let presentCount = 0;
    let absentCount = 0;
    let odCount = 0;
    for (const r of updatedRecords) {
      if (r.status === 'P') presentCount++;
      else if (r.status === 'A') absentCount++;
      else if (r.status === 'OD') odCount++;
    }

    this.sessions[idx] = {
      ...session,
      records: updatedRecords,
      presentCount,
      absentCount,
      odCount,
      updatedAt: nowIso,
    };

    await this.persistSessions();
    return this.sessions[idx];
  }

  /**
   * Retrieves all sessions across all faculty — used by HOD and CC oversight.
   */
  async getAllSessions(): Promise<AttendanceSession[]> {
    await this.initialize();
    return [...this.sessions];
  }
}

export const mockTeachingService = new MockTeachingService();

