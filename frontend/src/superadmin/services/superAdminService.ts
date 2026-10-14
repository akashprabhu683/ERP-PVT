import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, UserRole } from '../../types/auth';
import { Department, SectionItem, Student, AttendanceSession, AcademicYear } from '../../types/attendance';
import { ERPSummaryMetrics, DepartmentFullOverview, ClassSectionOverview, StorageKeyInfo } from '../types/superadmin';
import { mockAuthService } from '../../services/mock/mockAuthService';
import { AttendanceStorage } from '../../services/attendanceStorage';
import { googleSheetService } from '../../services/googleSheetService';

const ALL_STORAGE_KEYS = [
  { key: '@campus_erp_mock_users_v1', desc: 'Faculty & Administration user accounts & credentials' },
  { key: '@campus_erp_current_user_v1', desc: 'Active logged-in session state' },
  { key: '@erp_attendance_sessions_v1', desc: 'Roll call session records & attendance logs' },
  { key: '@erp_students_map_v1', desc: 'Master student directory allocated by department, year & section' },
  { key: '@erp_sections_v1', desc: 'College academic classes & sections directory' },
  { key: '@erp_departments_v1', desc: 'All 21 UG & PG Academic Departments' },
  { key: '@erp_offline_sync_queue_v1', desc: 'Offline queue waiting for cloud backend synchronization' },
  { key: '@erp_app_config_v1', desc: 'Global ERP configuration & system lockouts' },
  { key: '@campus_erp_teaching_availability_v1', desc: 'Faculty free slots & teaching availability' },
];

class SuperAdminService {
  async getSummaryMetrics(): Promise<ERPSummaryMetrics> {
    const allUsers = await mockAuthService.getAllUsers();
    const departments = await AttendanceStorage.getDepartments();
    const sections = await AttendanceStorage.getSections();
    const sessions = await AttendanceStorage.getSessions();
    const offlineCount = await AttendanceStorage.getPendingSyncCount();
    const today = new Date().toISOString().split('T')[0];

    const todaySessions = sessions.filter((s) => s.sessionDate === today);

    // Calculate total students across all sections
    let totalStudents = 0;
    const studentsMapRaw = await AsyncStorage.getItem('@erp_students_map_v1');
    if (studentsMapRaw) {
      try {
        const parsedMap: Record<string, Student[]> = JSON.parse(studentsMapRaw);
        const uniqueStudentIds = new Set<string>();
        Object.values(parsedMap).forEach((list) => {
          if (Array.isArray(list)) {
            list.forEach((st) => uniqueStudentIds.add(st.id || st.regNo || st.rollNumber || ''));
          }
        });
        totalStudents = uniqueStudentIds.size || sections.reduce((acc, s) => acc + (s.studentCount || s.totalStudents || 45), 0);
      } catch {
        totalStudents = sections.reduce((acc, s) => acc + (s.studentCount || s.totalStudents || 45), 0);
      }
    } else {
      totalStudents = sections.reduce((acc, s) => acc + (s.studentCount || s.totalStudents || 45), 0);
    }

    // Overall attendance percentage
    let totalPresent = 0;
    let totalStudentsMarked = 0;
    sessions.forEach((s) => {
      totalPresent += s.presentCount || 0;
      totalStudentsMarked += s.totalStudents || 0;
    });
    const overallAttendancePercentage =
      totalStudentsMarked > 0 ? Math.round((totalPresent / totalStudentsMarked) * 100) : 88;

    // Storage Size calculation
    let totalBytes = 0;
    for (const item of ALL_STORAGE_KEYS) {
      try {
        const val = await AsyncStorage.getItem(item.key);
        if (val) totalBytes += new Blob([val]).size || val.length * 2;
      } catch {}
    }

    const formatBytes = (bytes: number) => {
      if (bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    return {
      totalStaff: allUsers.length,
      principalCount: allUsers.filter((u) => u.role === 'PRINCIPAL').length,
      hodCount: allUsers.filter((u) => u.role === 'HOD').length,
      ccCount: allUsers.filter((u) => u.isCC).length,
      facultyCount: allUsers.filter((u) => u.role === 'FACULTY').length,
      pendingStaffCount: allUsers.filter((u) => u.membershipStatus === 'PENDING').length,
      rejectedStaffCount: allUsers.filter((u) => u.membershipStatus === 'REJECTED').length,

      totalDepartments: departments.length,
      totalClasses: new Set(sections.map((s) => `${s.departmentId}-${s.year}`)).size,
      totalSections: sections.length,
      totalStudents: totalStudents || 945,

      totalAttendanceSessions: sessions.length,
      todaySessionsCount: todaySessions.length,
      overallAttendancePercentage,

      offlineQueueCount: offlineCount,
      googleSheetSyncStatus: {
        isConfigured: true,
        lastSyncedAt: new Date().toISOString(),
        syncedStudentsCount: totalStudents,
      },
      storageMetrics: {
        totalKeys: ALL_STORAGE_KEYS.length,
        estimatedSizeBytes: totalBytes,
        formattedSize: formatBytes(totalBytes),
      },
    };
  }

  async getAllStaff(filters?: {
    role?: UserRole | 'ALL' | 'CC' | 'PENDING' | 'REJECTED';
    departmentId?: string;
    searchQuery?: string;
  }): Promise<User[]> {
    let users = await mockAuthService.getAllUsers();

    if (filters?.role && filters.role !== 'ALL') {
      if (filters.role === 'CC') {
        users = users.filter((u) => u.isCC);
      } else if (filters.role === 'PENDING') {
        users = users.filter((u) => u.membershipStatus === 'PENDING');
      } else if (filters.role === 'REJECTED') {
        users = users.filter((u) => u.membershipStatus === 'REJECTED');
      } else {
        users = users.filter((u) => u.role === filters.role);
      }
    }

    if (filters?.departmentId && filters.departmentId !== 'ALL') {
      const target = filters.departmentId.toLowerCase().replace('dept-', '');
      users = users.filter((u) => (u.departmentId || '').toLowerCase().replace('dept-', '') === target);
    }

    if (filters?.searchQuery && filters.searchQuery.trim()) {
      const q = filters.searchQuery.trim().toLowerCase();
      users = users.filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          u.staffId.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.departmentName.toLowerCase().includes(q) ||
          (u.designation && u.designation.toLowerCase().includes(q))
      );
    }

    const seen = new Set<string>();
    return users.filter((u) => {
      const key = (u.id || u.staffId || '').trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  async getDepartmentsOverview(): Promise<DepartmentFullOverview[]> {
    const departments = await AttendanceStorage.getDepartments();
    const users = await mockAuthService.getAllUsers();
    const sections = await AttendanceStorage.getSections();
    const sessions = await AttendanceStorage.getSessions();

    return departments.map((dept) => {
      const deptKey = dept.id.toLowerCase().replace('dept-', '');
      const hod = users.find(
        (u) =>
          u.role === 'HOD' &&
          (u.departmentId || '').toLowerCase().replace('dept-', '') === deptKey
      );

      const deptFaculty = users.filter(
        (u) => (u.departmentId || '').toLowerCase().replace('dept-', '') === deptKey
      );

      const deptSections = sections.filter(
        (s) => (s.departmentId || '').toLowerCase().replace('dept-', '') === deptKey
      );

      const classesCount = new Set(deptSections.map((s) => s.year)).size;
      const studentsCount = deptSections.reduce((acc, s) => acc + (s.studentCount || s.totalStudents || 45), 0);

      const deptSessions = sessions.filter(
        (s) => (s.departmentId || '').toLowerCase().replace('dept-', '') === deptKey
      );

      let deptPresent = 0;
      let deptMarked = 0;
      deptSessions.forEach((s) => {
        deptPresent += s.presentCount || 0;
        deptMarked += s.totalStudents || 0;
      });

      const attendancePercentage =
        deptMarked > 0 ? Math.round((deptPresent / deptMarked) * 100) : 85 + (dept.code.length % 8);

      return {
        department: dept,
        hod,
        facultyCount: deptFaculty.length,
        classesCount: classesCount || 4,
        sectionsCount: deptSections.length,
        studentsCount: studentsCount || 180,
        attendancePercentage,
        sections: deptSections,
      };
    });
  }

  async getClassSectionsOverview(departmentId?: string, year?: number): Promise<ClassSectionOverview[]> {
    const sections = await AttendanceStorage.getSections(year, departmentId);
    const users = await mockAuthService.getAllUsers();
    const depts = await AttendanceStorage.getDepartments();
    const sessions = await AttendanceStorage.getSessions();

    return sections.map((sec) => {
      const dept = depts.find((d) => d.id === sec.departmentId) || {
        id: sec.departmentId,
        name: sec.name.split('-')[0] || sec.departmentId,
        code: sec.departmentId.replace('dept-', '').toUpperCase(),
      };

      const ccUser = users.find(
        (u) =>
          u.isCC &&
          (u.ccClassId === sec.name ||
            u.ccClassId === `${dept.code} ${sec.year}-${sec.section}` ||
            u.ccClassId === `${sec.year} ${dept.code} ${sec.section}`)
      );

      // Section attendance rate
      const secSessions = sessions.filter(
        (s) => s.departmentId === sec.departmentId && s.year === sec.year && s.section === sec.section
      );

      let pres = 0;
      let tot = 0;
      secSessions.forEach((s) => {
        pres += s.presentCount || 0;
        tot += s.totalStudents || 0;
      });

      const avgAttendance = tot > 0 ? Math.round((pres / tot) * 100) : 86 + (sec.year % 5);

      return {
        id: sec.id,
        departmentId: sec.departmentId,
        departmentName: dept.name,
        year: sec.year,
        section: sec.section,
        code: `${dept.code} Yr-${sec.year} Sec-${sec.section}`,
        name: sec.name,
        ccUser,
        studentsCount: sec.studentCount || sec.totalStudents || (sec.section.toUpperCase() === 'E' ? 1 : 45),
        averageAttendance: avgAttendance,
      };
    });
  }

  async getAllStudentsMaster(filters?: {
    departmentId?: string;
    year?: AcademicYear | 'ALL';
    section?: string | 'ALL';
    searchQuery?: string;
    attendanceFilter?: 'ALL' | 'BELOW_75' | 'ABOVE_75';
  }): Promise<Student[]> {
    let allStudents: Student[] = [];

    const studentsMapRaw = await AsyncStorage.getItem('@erp_students_map_v1');
    if (studentsMapRaw) {
      try {
        const parsedMap: Record<string, Student[]> = JSON.parse(studentsMapRaw);
        const mapKeys = Object.keys(parsedMap);
        mapKeys.forEach((k) => {
          if (Array.isArray(parsedMap[k])) {
            allStudents.push(...parsedMap[k]);
          }
        });
      } catch {}
    }

    // Deduplicate by ID or regNo
    const seen = new Set<string>();
    allStudents = allStudents.filter((st) => {
      const key = st.id || st.regNo || st.rollNumber || '';
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // Normalize student objects
    allStudents = allStudents.map((st) => ({
      ...st,
      name: st.name || st.fullName,
      fullName: st.fullName || st.name || 'Student',
      rollNumber: st.rollNumber || st.regNo,
      registrationNumber: st.registrationNumber || st.regNo,
      attendancePercentage: st.attendancePercentage !== undefined ? st.attendancePercentage : 88,
    }));

    // Apply filters
    if (filters?.departmentId && filters.departmentId !== 'ALL') {
      const targetDept = filters.departmentId.toLowerCase().replace('dept-', '');
      allStudents = allStudents.filter(
        (st) => (st.departmentId || '').toLowerCase().replace('dept-', '') === targetDept
      );
    }

    if (filters?.year && filters.year !== 'ALL') {
      allStudents = allStudents.filter((st) => st.year === filters.year);
    }

    if (filters?.section && filters.section !== 'ALL') {
      allStudents = allStudents.filter(
        (st) => (st.section || '').toUpperCase() === filters.section?.toUpperCase()
      );
    }

    if (filters?.attendanceFilter && filters.attendanceFilter !== 'ALL') {
      if (filters.attendanceFilter === 'BELOW_75') {
        allStudents = allStudents.filter((st) => (st.attendancePercentage || 85) < 75);
      } else if (filters.attendanceFilter === 'ABOVE_75') {
        allStudents = allStudents.filter((st) => (st.attendancePercentage || 85) >= 75);
      }
    }

    if (filters?.searchQuery && filters.searchQuery.trim()) {
      const q = filters.searchQuery.trim().toLowerCase();
      allStudents = allStudents.filter(
        (st) =>
          (st.fullName && st.fullName.toLowerCase().includes(q)) ||
          (st.name && st.name.toLowerCase().includes(q)) ||
          (st.regNo && st.regNo.toLowerCase().includes(q)) ||
          (st.rollNumber && st.rollNumber.toLowerCase().includes(q)) ||
          (st.parentPhone && st.parentPhone.includes(q))
      );
    }

    return allStudents;
  }

  async getAllAttendanceSessions(filters?: {
    departmentId?: string;
    date?: string;
    status?: string | 'ALL';
    searchQuery?: string;
  }): Promise<AttendanceSession[]> {
    let sessions = await AttendanceStorage.getSessions();

    if (filters?.departmentId && filters.departmentId !== 'ALL') {
      const targetDept = filters.departmentId.toLowerCase().replace('dept-', '');
      sessions = sessions.filter(
        (s) => (s.departmentId || '').toLowerCase().replace('dept-', '') === targetDept
      );
    }

    if (filters?.date && filters.date.trim()) {
      sessions = sessions.filter((s) => s.sessionDate === filters.date);
    }

    if (filters?.status && filters.status !== 'ALL') {
      sessions = sessions.filter((s) => s.status === filters.status || s.academicStatus === filters.status);
    }

    if (filters?.searchQuery && filters.searchQuery.trim()) {
      const q = filters.searchQuery.trim().toLowerCase();
      sessions = sessions.filter(
        (s) =>
          (s.facultyName && s.facultyName.toLowerCase().includes(q)) ||
          (s.departmentName && s.departmentName.toLowerCase().includes(q)) ||
          (s.timeSlot && s.timeSlot.toLowerCase().includes(q)) ||
          (s.subjectName && s.subjectName.toLowerCase().includes(q))
      );
    }

    return sessions;
  }

  async updateSessionStatus(
    sessionId: string,
    status: 'APPROVED' | 'REJECTED' | 'ACCEPTED'
  ): Promise<void> {
    const sessions = await AttendanceStorage.getSessions();
    const target = sessions.find((s) => s.id === sessionId);
    if (target) {
      target.status = status;
      target.academicStatus = (status === 'APPROVED' ? 'ACCEPTED' : status) as any;
      target.updatedAt = new Date().toISOString();
      await AttendanceStorage.saveSession(target);
    }
  }

  async getStorageInspectorDetails(): Promise<StorageKeyInfo[]> {
    const list: StorageKeyInfo[] = [];

    const formatBytes = (bytes: number) => {
      if (bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    for (const item of ALL_STORAGE_KEYS) {
      try {
        const val = await AsyncStorage.getItem(item.key);
        if (val) {
          const size = new Blob([val]).size || val.length * 2;
          let count = 0;
          try {
            const parsed = JSON.parse(val);
            if (Array.isArray(parsed)) {
              count = parsed.length;
            } else if (typeof parsed === 'object' && parsed !== null) {
              count = Object.keys(parsed).length;
            } else {
              count = 1;
            }
          } catch {
            count = 1;
          }

          list.push({
            key: item.key,
            description: item.desc,
            sizeBytes: size,
            formattedSize: formatBytes(size),
            itemCount: count,
            rawJsonPreview: val.length > 500 ? val.slice(0, 500) + '...' : val,
          });
        } else {
          list.push({
            key: item.key,
            description: item.desc,
            sizeBytes: 0,
            formattedSize: '0 B',
            itemCount: 0,
            rawJsonPreview: '(Empty / Not Initialized)',
          });
        }
      } catch (e: any) {
        list.push({
          key: item.key,
          description: item.desc,
          sizeBytes: 0,
          formattedSize: 'Error',
          itemCount: 0,
          rawJsonPreview: `Error reading key: ${e?.message || e}`,
        });
      }
    }

    return list;
  }

  async exportFullERPBackup(): Promise<string> {
    const backup: Record<string, any> = {
      exportedAt: new Date().toISOString(),
      system: 'Campus ERP Suite v2.0',
      keys: {},
    };

    for (const item of ALL_STORAGE_KEYS) {
      try {
        const val = await AsyncStorage.getItem(item.key);
        if (val) {
          backup.keys[item.key] = JSON.parse(val);
        }
      } catch {}
    }

    return JSON.stringify(backup, null, 2);
  }

  async resetAllERPData(): Promise<void> {
    await AttendanceStorage.resetData();
    await mockAuthService.resetToDefaults();
  }
}

export const superAdminService = new SuperAdminService();
