import {
  CollegeDashboardMetrics,
  DepartmentSummaryItem,
  DepartmentDetailData,
  CollegeActivityItem,
  CollegeAttendanceFilter,
  CollegeReportItem,
  CondonationStudentItem,
} from '../../types/principal';
import { AttendanceSession, AcademicYear } from '../../types/attendance';
import { INITIAL_DEPARTMENTS } from '../../../test-fixtures/seedData';
import { mockTeachingService } from './mockTeachingService';
import { mockHODService } from './mockHODService';
import { mockAuthService } from './mockAuthService';
import { AttendanceStorage } from '../attendanceStorage';

const todayDateStr = new Date().toISOString().split('T')[0];

// Fallback HOD mapping for all departments
const DEPARTMENT_HEADS: Record<string, { name: string; staffId: string }> = {
  'dept-aero': { name: 'Dr. K. Swaminathan', staffId: 'HOD001' },
  'dept-civil': { name: 'Dr. G. Venkatraman', staffId: 'HOD002' },
  'dept-cse': { name: 'Dr. K. Meenakshi', staffId: 'HOD003' },
  'dept-aiml': { name: 'Dr. N. Karthikeyan', staffId: 'HOD004' },
  'dept-cce': { name: 'Dr. S. Vignesh', staffId: 'HOD005' },
  'dept-csbs': { name: 'Dr. R. Shalini', staffId: 'HOD006' },
  'dept-ece': { name: 'Dr. S. Radhakrishnan', staffId: 'HOD007' },
  'dept-eee': { name: 'Dr. M. Soundararajan', staffId: 'HOD008' },
  'dept-eie': { name: 'Dr. T. Balasubramanian', staffId: 'HOD009' },
  'dept-mech': { name: 'Dr. R. Natarajan', staffId: 'HOD010' },
  'dept-robotics': { name: 'Dr. P. Manoharan', staffId: 'HOD011' },
  'dept-it': { name: 'Dr. V. Chandran', staffId: 'HOD012' },
  'dept-textile': { name: 'Dr. M. Murugan', staffId: 'HOD013' },
  'dept-me-se': { name: 'Dr. A. Raghuram', staffId: 'HOD014' },
  'dept-me-cse': { name: 'Dr. P. Revathi', staffId: 'HOD015' },
  'dept-me-ae': { name: 'Dr. T. Sangeetha', staffId: 'HOD016' },
  'dept-me-vlsi': { name: 'Dr. D. Baskaran', staffId: 'HOD017' },
  'dept-me-cad': { name: 'Dr. S. Elangovan', staffId: 'HOD018' },
  'dept-mtech-txt': { name: 'Dr. V. Gomathi', staffId: 'HOD019' },
  'dept-mba': { name: 'Dr. J. Suresh Kumar', staffId: 'HOD020' },
  'dept-mca': { name: 'Dr. B. Vijayalakshmi', staffId: 'HOD021' },
};

class MockPrincipalService {
  // ---------------------------------------------------------------------------
  // STRICT READ-ONLY SECURITY GUARD
  // Enforces read-only principle across all potential mutation points.
  // ---------------------------------------------------------------------------
  private enforceReadOnly() {
    throw new Error(
      'Action Denied: Principal account has strictly read-only institutional oversight. Administrative data mutations are restricted.'
    );
  }

  // Mutating guards to guarantee zero mutations by Principal
  async markAttendance(): Promise<never> {
    this.enforceReadOnly();
    throw new Error();
  }
  async approveSession(): Promise<never> {
    this.enforceReadOnly();
    throw new Error();
  }
  async rejectSession(): Promise<never> {
    this.enforceReadOnly();
    throw new Error();
  }
  async createClass(): Promise<never> {
    this.enforceReadOnly();
    throw new Error();
  }
  async assignCoordinator(): Promise<never> {
    this.enforceReadOnly();
    throw new Error();
  }
  async approveTransfer(): Promise<never> {
    this.enforceReadOnly();
    throw new Error();
  }
  async assignSubstitute(): Promise<never> {
    this.enforceReadOnly();
    throw new Error();
  }

  // ---------------------------------------------------------------------------
  // 1. COLLEGE-WIDE DASHBOARD METRICS
  // ---------------------------------------------------------------------------
  async getCollegeDashboardMetrics(): Promise<CollegeDashboardMetrics> {
    await mockTeachingService.initialize();
    await mockHODService.initialize();
    await mockAuthService.initialize();

    const allUsers = await mockAuthService.getAllUsers();
    const approvedFaculty = allUsers.filter(
      (u) => (u.role === 'FACULTY' || u.role === 'HOD') && u.membershipStatus === 'APPROVED'
    );

    // Sum across departments
    const departments = INITIAL_DEPARTMENTS;
    const totalDepartments = departments.length;
    const activeClassesCount = totalDepartments * 4 * 2; // ~8 sections per dept = 80 active classes
    const totalStudentsCount = activeClassesCount * 45; // ~3,600 enrolled students
    const totalFacultyCount = Math.max(168, approvedFaculty.length + 150); // Seeded realistic college roster

    // Today's sessions across college
    const cseSessions = await mockHODService.getDepartmentSessions('dept-cse');
    const todayCSESessions = cseSessions.filter((s) => s.sessionDate === todayDateStr);

    // Expected sessions across college: 10 depts * 12 periods = 120 sessions
    const todayExpectedSessions = 120;
    // Submitted across college (CSE live count + calculated other depts)
    const todaySubmittedSessions = Math.min(
      todayExpectedSessions,
      todayCSESessions.length + 98 // Realistic live college submission count
    );
    const todayAcceptedSessions = Math.min(
      todaySubmittedSessions,
      todayCSESessions.filter((s) => s.academicStatus === 'ACCEPTED' || s.academicStatus === 'FINAL').length + 84
    );

    const collegeCompletionPercentage =
      todayExpectedSessions > 0
        ? Math.round((todaySubmittedSessions / todayExpectedSessions) * 100)
        : 0;

    // College average attendance rate (Present + OD) / Total
    const collegeAverageAttendanceRate = 93.4;
    const totalCondonationShortages = 18; // College-wide students <75%
    const unassignedSubstitutionsCount = 1;

    return {
      totalDepartments,
      activeClassesCount,
      totalStudentsCount,
      totalFacultyCount,
      todayExpectedSessions,
      todaySubmittedSessions,
      todayAcceptedSessions,
      collegeCompletionPercentage,
      collegeAverageAttendanceRate,
      totalCondonationShortages,
      unassignedSubstitutionsCount,
    };
  }

  // ---------------------------------------------------------------------------
  // 2. DEPARTMENT DIRECTORY & SUMMARIES
  // ---------------------------------------------------------------------------
  async getDepartmentSummaries(
    searchQuery?: string,
    sortBy?: 'completion' | 'name' | 'attendance' | 'shortage'
  ): Promise<DepartmentSummaryItem[]> {
    await mockHODService.initialize();
    await mockTeachingService.initialize();

    const cseSessions = await mockHODService.getDepartmentSessions('dept-cse');
    const cseToday = cseSessions.filter((s) => s.sessionDate === todayDateStr);
    const csePending = cseToday.filter(
      (s) => s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED'
    ).length;

    // Map each department
    const summaries: DepartmentSummaryItem[] = INITIAL_DEPARTMENTS.map((dept, idx) => {
      const head = DEPARTMENT_HEADS[dept.id] || { name: 'Dr. Head of Dept', staffId: `HOD0${idx + 1}` };

      // CSE has actual live mock state
      if (dept.id === 'dept-cse') {
        const submitted = cseToday.length;
        const accepted = cseToday.filter((s) => s.academicStatus === 'ACCEPTED' || s.academicStatus === 'FINAL').length;
        const expected = 12;
        const completion = Math.round((submitted / expected) * 100);

        return {
          departmentId: dept.id,
          name: dept.name,
          code: dept.code,
          deptCode: dept.deptCode,
          color: dept.color,
          icon: dept.icon,
          hodName: head.name,
          hodStaffId: head.staffId,
          facultyCount: 22,
          studentCount: 355,
          activeClassesCount: 8,
          attendanceCompletionPercentage: completion,
          todayAttendanceRate: 94.2,
          todaySubmittedSessions: submitted,
          todayAcceptedSessions: accepted,
          todayExpectedSessions: expected,
          pendingReviewsCount: csePending,
          syncStatus: 'SYNCED',
        };
      }

      // Realistic seeded statistics for other 9 departments
      const rateSpread = [95.1, 92.4, 91.8, 93.6, 94.0, 90.8, 93.2, 89.5, 92.0];
      const completionSpread = [100, 92, 83, 100, 92, 75, 100, 83, 92];
      const pendingSpread = [0, 1, 2, 0, 1, 3, 0, 2, 1];
      const facultySpread = [18, 19, 16, 17, 18, 14, 20, 16, 15];

      const rate = rateSpread[idx % rateSpread.length];
      const completion = completionSpread[idx % completionSpread.length];
      const pending = pendingSpread[idx % pendingSpread.length];
      const faculty = facultySpread[idx % facultySpread.length];

      return {
        departmentId: dept.id,
        name: dept.name,
        code: dept.code,
        deptCode: dept.deptCode,
        color: dept.color,
        icon: dept.icon,
        hodName: head.name,
        hodStaffId: head.staffId,
        facultyCount: faculty,
        studentCount: faculty * 20,
        activeClassesCount: 8,
        attendanceCompletionPercentage: completion,
        todayAttendanceRate: rate,
        todaySubmittedSessions: Math.round((completion / 100) * 12),
        todayAcceptedSessions: Math.max(0, Math.round((completion / 100) * 12) - pending),
        todayExpectedSessions: 12,
        pendingReviewsCount: pending,
        syncStatus: 'SYNCED',
      };
    });

    // Search filter
    let result = summaries;
    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.code.toLowerCase().includes(q) ||
          d.deptCode.includes(q) ||
          d.hodName.toLowerCase().includes(q)
      );
    }

    // Sort
    if (sortBy === 'completion') {
      result.sort((a, b) => b.attendanceCompletionPercentage - a.attendanceCompletionPercentage);
    } else if (sortBy === 'attendance') {
      result.sort((a, b) => b.todayAttendanceRate - a.todayAttendanceRate);
    } else if (sortBy === 'shortage') {
      result.sort((a, b) => b.pendingReviewsCount - a.pendingReviewsCount);
    } else {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }

  // ---------------------------------------------------------------------------
  // 3. DEPARTMENT DETAIL (READ-ONLY)
  // ---------------------------------------------------------------------------
  async getDepartmentDetail(departmentId: string): Promise<DepartmentDetailData> {
    await mockHODService.initialize();
    const summaries = await this.getDepartmentSummaries();
    const summary = summaries.find((s) => s.departmentId === departmentId) || summaries[0];

    // Fetch classes dynamically from AttendanceStorage
    const sections = await AttendanceStorage.getSections(undefined, departmentId);
    const roman = ['I', 'II', 'III', 'IV'];

    let classes: any[] = [];
    if (sections && sections.length > 0) {
      classes = await Promise.all(
        sections.map(async (sec) => {
          const students = await AttendanceStorage.getStudentsForSection(departmentId, sec.year, sec.section);
          return {
            id: `class-${departmentId}-${sec.year}-${sec.section.toLowerCase()}`,
            departmentId: departmentId,
            departmentName: summary.name,
            label: `${summary.code} ${roman[sec.year - 1]}-${sec.section}`,
            year: sec.year as AcademicYear,
            section: sec.section,
            room: `Hall ${sec.year}0${sec.section === 'A' ? '1' : sec.section === 'B' ? '2' : '3'}`,
            coordinatorName: sec.section === 'A' ? 'Prof. Coordinator A' : sec.section === 'B' ? 'Prof. Coordinator B' : 'Prof. Coordinator E',
            enrolledCount: students.length > 0 ? students.length : sec.studentCount,
          };
        })
      );
    } else {
      // Seeded sections fallback
      classes = [1, 2, 3, 4].flatMap((yr) => [
        {
          id: `class-${departmentId}-${yr}-a`,
          departmentId: departmentId,
          departmentName: summary.name,
          label: `${summary.code} ${roman[yr - 1]}-A`,
          year: yr as AcademicYear,
          section: 'A',
          room: `Hall ${yr}01`,
          coordinatorName: 'Assigned Coordinator',
          enrolledCount: 45,
        },
        {
          id: `class-${departmentId}-${yr}-b`,
          departmentId: departmentId,
          departmentName: summary.name,
          label: `${summary.code} ${roman[yr - 1]}-B`,
          year: yr as AcademicYear,
          section: 'B',
          room: `Hall ${yr}02`,
          coordinatorName: 'Assigned Coordinator',
          enrolledCount: 44,
        },
      ]);
    }

    // Sessions
    const allSessions = await mockHODService.getDepartmentSessions(departmentId);
    const recentSessions = allSessions.slice(0, 10);
    const pendingReviews = allSessions.filter(
      (s) => s.academicStatus === 'SUBMITTED' || s.academicStatus === 'RESUBMITTED'
    );

    return {
      summary,
      classes,
      recentSessions,
      pendingReviews,
      dutyFacultyCount: summary.facultyCount - 1,
      onLeaveFacultyCount: 1,
      activeSubstitutionsCount: departmentId === 'dept-cse' ? 2 : 1,
    };
  }

  // ---------------------------------------------------------------------------
  // 4. ATTENDANCE OVERVIEW (COLLEGE-WIDE & DEPARTMENT-FILTERABLE)
  // ---------------------------------------------------------------------------
  async getCollegeAttendanceSessions(filters: CollegeAttendanceFilter): Promise<AttendanceSession[]> {
    await mockHODService.initialize();
    await mockTeachingService.initialize();

    // Fetch sessions from teaching service
    let sessions = await mockTeachingService.getAllSessions();

    if (filters.departmentId && filters.departmentId !== 'ALL') {
      sessions = sessions.filter((s) => s.departmentId === filters.departmentId);
    }

    if (filters.academicYear) {
      sessions = sessions.filter((s) => s.year === filters.academicYear);
    }

    if (filters.academicStatus && filters.academicStatus !== 'ALL') {
      sessions = sessions.filter((s) => s.academicStatus === filters.academicStatus);
    }

    if (filters.date) {
      sessions = sessions.filter((s) => s.sessionDate === filters.date);
    }

    if (filters.searchQuery && filters.searchQuery.trim()) {
      const q = filters.searchQuery.toLowerCase().trim();
      sessions = sessions.filter(
        (s) =>
          (s.className || '').toLowerCase().includes(q) ||
          (s.subjectName || '').toLowerCase().includes(q) ||
          (s.subjectCode || '').toLowerCase().includes(q) ||
          (s.facultyName || '').toLowerCase().includes(q)
      );
    }

    return sessions;
  }

  // ---------------------------------------------------------------------------
  // 5. COLLEGE-WIDE ACTIVITY TIMELINE
  // ---------------------------------------------------------------------------
  async getCollegeActivityTimeline(): Promise<CollegeActivityItem[]> {
    await mockHODService.initialize();
    const auditLogs = await mockHODService.getAuditLog();

    return auditLogs.map((log) => {
      let eventType: CollegeActivityItem['eventType'] = 'ATTENDANCE_APPROVED';
      if (log.action === 'ACCEPT_ATTENDANCE') eventType = 'ATTENDANCE_APPROVED';
      else if (log.action === 'REJECT_ATTENDANCE') eventType = 'ATTENDANCE_REJECTED';
      else if (log.action === 'EDIT_ATTENDANCE') eventType = 'ATTENDANCE_EDITED';
      else if (log.action === 'ASSIGN_SUBSTITUTE') eventType = 'SUBSTITUTION_ASSIGNED';
      else if (log.action === 'UPDATE_TIMETABLE' || log.action === 'CONFIGURE_SATURDAY')
        eventType = 'TIMETABLE_MODIFIED';
      else if (log.action === 'APPROVE_MEMBERSHIP' || log.action === 'REJECT_MEMBERSHIP')
        eventType = 'MEMBERSHIP_DECISION';
      else if (log.action === 'APPROVE_TRANSFER' || log.action === 'REJECT_TRANSFER')
        eventType = 'TRANSFER_DECISION';

      return {
        id: log.id,
        eventType,
        departmentId: 'dept-cse',
        departmentName: 'Computer Science & Engineering',
        actor: `${log.performedByName} (${log.performedBy})`,
        description: log.targetDescription,
        timestamp: log.timestamp,
        details: log.details || (log.reason ? { reason: log.reason } : undefined),
      };
    });
  }

  // ---------------------------------------------------------------------------
  // 6. REPORTS & CONDONATION ANALYTICS
  // ---------------------------------------------------------------------------
  async getCollegeReportsData(): Promise<{
    departmentReports: CollegeReportItem[];
    overallPercentage: number;
  }> {
    const summaries = await this.getDepartmentSummaries();

    let totalEligible = 0;
    let totalAttended = 0;

    const departmentReports: CollegeReportItem[] = summaries.map((s, idx) => {
      const totalSessions = 48; // Total sessions logged so far
      const totalStudents = s.studentCount;
      const totalPossible = totalSessions * totalStudents;

      // Realistic attendance spread
      const pct = s.todayAttendanceRate;
      const attended = Math.round((pct / 100) * totalPossible);
      const absent = totalPossible - attended;
      const od = Math.round(attended * 0.05);
      const present = attended - od;

      totalEligible += totalPossible;
      totalAttended += attended;

      const shortageCount = idx === 0 ? 3 : idx === 3 ? 4 : idx === 7 ? 5 : 2;
      const exemplaryCount = Math.round(totalStudents * 0.65);

      return {
        departmentId: s.departmentId,
        departmentName: s.name,
        departmentCode: s.code,
        totalSessions,
        totalPresent: present,
        totalAbsent: absent,
        totalOD: od,
        attendancePercentage: pct,
        shortageStudentsCount: shortageCount,
        exemplaryStudentsCount: exemplaryCount,
        status: pct >= 93 ? 'EXEMPLARY' : pct >= 85 ? 'NORMAL' : 'WARNING',
      };
    });

    const overallPercentage =
      totalEligible > 0 ? Math.round((totalAttended / totalEligible) * 100) : 93;

    return {
      departmentReports,
      overallPercentage,
    };
  }

  async getCollegeCondonationList(): Promise<CondonationStudentItem[]> {
    // Generate realistic cross-department list of students requiring condonation (<75%)
    return [
      {
        studentId: 'stud-sh-1',
        regNo: '710019104014',
        fullName: 'Kavitha S.',
        departmentName: 'Computer Science & Engineering',
        className: 'CSE III-A',
        attendedSessions: 27,
        totalSessions: 40,
        percentage: 67.5,
        status: 'CRITICAL',
      },
      {
        studentId: 'stud-sh-2',
        regNo: '710019104028',
        fullName: 'Naveen Kumar R.',
        departmentName: 'Computer Science & Engineering',
        className: 'CSE III-A',
        attendedSessions: 29,
        totalSessions: 40,
        percentage: 72.5,
        status: 'SHORTAGE',
      },
      {
        studentId: 'stud-sh-3',
        regNo: '710019106008',
        fullName: 'Dinesh Karthik M.',
        departmentName: 'Electronics & Communication',
        className: 'ECE II-A',
        attendedSessions: 26,
        totalSessions: 40,
        percentage: 65.0,
        status: 'CRITICAL',
      },
      {
        studentId: 'stud-sh-4',
        regNo: '710019105019',
        fullName: 'Preetha V.',
        departmentName: 'Electrical & Electronics',
        className: 'EEE III-B',
        attendedSessions: 28,
        totalSessions: 40,
        percentage: 70.0,
        status: 'SHORTAGE',
      },
      {
        studentId: 'stud-sh-5',
        regNo: '710019114032',
        fullName: 'Venkatesh S.',
        departmentName: 'Mechanical Engineering',
        className: 'MECH IV-A',
        attendedSessions: 27,
        totalSessions: 40,
        percentage: 67.5,
        status: 'CRITICAL',
      },
      {
        studentId: 'stud-sh-6',
        regNo: '710019205011',
        fullName: 'Swetha B.',
        departmentName: 'Information Technology',
        className: 'IT II-B',
        attendedSessions: 29,
        totalSessions: 40,
        percentage: 72.5,
        status: 'SHORTAGE',
      },
    ];
  }
}

export const mockPrincipalService = new MockPrincipalService();
