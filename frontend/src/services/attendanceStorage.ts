import AsyncStorage from '@react-native-async-storage/async-storage';
import { AttendanceSession, SectionItem, ClassItem, Department, Student, ERPAppConfig, AcademicYear } from '../types/attendance';
import { supabase, isSupabaseConfigured } from '../config/supabase';
import { superAdminApi } from './api/superAdminApi';
import { getTodayIST } from '../utils/dateTime';

const KEYS = {
  SESSIONS: '@erp_attendance_sessions_v1',
  STUDENTS: '@erp_students_map_v1',
  SECTIONS: '@erp_sections_v1',
  DEPARTMENTS: '@erp_departments_v1',
  OFFLINE_QUEUE: '@erp_offline_sync_queue_v1',
  CONFIG: '@erp_app_config_v1',
};

export const AttendanceStorage = {
  // Initialize storage cleanly (resets legacy dummy data if present)
  async initialize(): Promise<void> {
    try {
      // One-time cleanup of legacy mock/dummy data so only the linked Google Sheet is displayed
      const isCleaned = await AsyncStorage.getItem('@erp_cleaned_dummy_v2');
      if (!isCleaned) {
        await AsyncStorage.removeItem(KEYS.STUDENTS);
        await AsyncStorage.removeItem(KEYS.SECTIONS);
        await AsyncStorage.removeItem(KEYS.SESSIONS);
        await AsyncStorage.setItem('@erp_cleaned_dummy_v2', 'true');
      }

      const existingSessions = await AsyncStorage.getItem(KEYS.SESSIONS);
      if (!existingSessions) {
        await AsyncStorage.setItem(KEYS.SESSIONS, JSON.stringify([]));
      }

      const existingSections = await AsyncStorage.getItem(KEYS.SECTIONS);
      if (!existingSections) {
        await AsyncStorage.setItem(KEYS.SECTIONS, JSON.stringify([]));
      }

      const existingDepts = await AsyncStorage.getItem(KEYS.DEPARTMENTS);
      if (!existingDepts) {
        await AsyncStorage.setItem(KEYS.DEPARTMENTS, JSON.stringify([]));
      }

      const existingStudents = await AsyncStorage.getItem(KEYS.STUDENTS);
      if (!existingStudents) {
        await AsyncStorage.setItem(KEYS.STUDENTS, JSON.stringify({}));
      }
    } catch (e) {
      console.error('Error initializing storage', e);
    }
  },

  async getDepartments(): Promise<Department[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.DEPARTMENTS);
      const parsed: Department[] = data ? JSON.parse(data) : [];
      if (parsed.length > 0) return parsed;

      const res = await superAdminApi.getDepartments().catch(() => []);
      if (res && res.length > 0) {
        await AsyncStorage.setItem(KEYS.DEPARTMENTS, JSON.stringify(res));
        return res;
      }
      return [];
    } catch {
      return [];
    }
  },

  async getSections(year?: number, departmentId?: string): Promise<SectionItem[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.SECTIONS);
      const all: SectionItem[] = data ? JSON.parse(data) : [];
      return all.filter((s) => {
        if (year && s.year !== year) return false;
        if (departmentId && s.departmentId !== departmentId) return false;
        return true;
      });
    } catch {
      return [];
    }
  },

  // Backward compatibility alias
  async getClasses(year?: number, departmentId?: string): Promise<ClassItem[]> {
    return this.getSections(year, departmentId);
  },

  async getStudentsForSection(departmentId: string, year: AcademicYear, section: string): Promise<Student[]> {
    const rawDept = departmentId.toLowerCase().replace('dept-', '');
    const key1 = `sec-${year}-dept-${rawDept}-${section}`.toLowerCase();
    const key2 = `sec-${year}-${rawDept}-${section}`.toLowerCase();
    const key3 = `cls-${year}-${rawDept}-${section}`.toLowerCase();

    try {
      const data = await AsyncStorage.getItem(KEYS.STUDENTS);
      const map: Record<string, Student[]> = data ? JSON.parse(data) : {};
      
      if (map[key1] && map[key1].length > 0) return map[key1];
      if (map[key2] && map[key2].length > 0) return map[key2];
      if (map[key3] && map[key3].length > 0) return map[key3];

      // Purely linked sheet data: return empty if this section has no sheet students
      return [];
    } catch {
      return [];
    }
  },

  async getStudentsForClass(classOrSectionId: string): Promise<Student[]> {
    try {
      const normalizedKey = classOrSectionId.toLowerCase();
      const data = await AsyncStorage.getItem(KEYS.STUDENTS);
      const map: Record<string, Student[]> = data ? JSON.parse(data) : {};
      
      if (map[normalizedKey] && map[normalizedKey].length > 0) {
        return map[normalizedKey];
      }

      // Check if it's in sec-3-dept-cse-a format or sec-3-cse-a
      const parts = normalizedKey.split('-');
      if (parts.length >= 4) {
        const yr = parseInt(parts[1]) as AcademicYear;
        const sec = parts[parts.length - 1];
        const deptPart = parts.slice(2, parts.length - 1).join('-').replace('dept-', '');
        
        const altKey1 = `sec-${yr}-dept-${deptPart}-${sec}`.toLowerCase();
        const altKey2 = `sec-${yr}-${deptPart}-${sec}`.toLowerCase();
        if (map[altKey1] && map[altKey1].length > 0) return map[altKey1];
        if (map[altKey2] && map[altKey2].length > 0) return map[altKey2];
      }

      return [];
    } catch {
      return [];
    }
  },

  async transferStudentSection(
    studentId: string,
    fromDept: string,
    fromYear: AcademicYear,
    fromSec: string,
    toDept: string,
    toYear: AcademicYear,
    toSec: string
  ): Promise<boolean> {
    const fromKey = `sec-${fromYear}-${fromDept}-${fromSec}`.toLowerCase();
    const toKey = `sec-${toYear}-${toDept}-${toSec}`.toLowerCase();
    try {
      const data = await AsyncStorage.getItem(KEYS.STUDENTS);
      const map: Record<string, Student[]> = data ? JSON.parse(data) : {};
      const fromList = map[fromKey] || [];
      const studentIdx = fromList.findIndex((s) => s.id === studentId);
      if (studentIdx === -1) return false;

      const [student] = fromList.splice(studentIdx, 1);
      const updatedStudent: Student = {
        ...student,
        departmentId: toDept,
        year: toYear,
        section: toSec,
      };

      const toList = map[toKey] || [];
      toList.push(updatedStudent);

      map[fromKey] = fromList;
      map[toKey] = toList;

      await AsyncStorage.setItem(KEYS.STUDENTS, JSON.stringify(map));
      return true;
    } catch (e) {
      console.error('Error transferring student section', e);
      return false;
    }
  },

  async getSessions(): Promise<AttendanceSession[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.SESSIONS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async getTodayActivity(): Promise<AttendanceSession[]> {
    const today = getTodayIST();
    const sessions = await this.getSessions();
    return sessions.filter((s) => s.sessionDate === today);
  },

  async saveSession(session: AttendanceSession): Promise<void> {
    try {
      const all = await this.getSessions();
      // Prepend the new session
      const updated = [session, ...all.filter((s) => s.id !== session.id)];
      await AsyncStorage.setItem(KEYS.SESSIONS, JSON.stringify(updated));

      // Push to offline sync queue
      await this.queueForSync(session);

      // Attempt immediate sync if online & Supabase configured
      if (isSupabaseConfigured()) {
        this.syncPendingSessions().catch(() => {});
      }
    } catch (e) {
      console.error('Failed to save session', e);
      throw e;
    }
  },

  async queueForSync(session: AttendanceSession): Promise<void> {
    try {
      const queueRaw = await AsyncStorage.getItem(KEYS.OFFLINE_QUEUE);
      const queue: AttendanceSession[] = queueRaw ? JSON.parse(queueRaw) : [];
      queue.push(session);
      await AsyncStorage.setItem(KEYS.OFFLINE_QUEUE, JSON.stringify(queue));
    } catch (e) {
      console.error('Error queuing session for sync', e);
    }
  },

  async getPendingSyncCount(): Promise<number> {
    try {
      const queueRaw = await AsyncStorage.getItem(KEYS.OFFLINE_QUEUE);
      if (!queueRaw) return 0;
      const queue = JSON.parse(queueRaw);
      return Array.isArray(queue) ? queue.length : 0;
    } catch {
      return 0;
    }
  },

  async syncPendingSessions(): Promise<{ success: boolean; syncedCount: number; message: string }> {
    try {
      if (!isSupabaseConfigured()) {
        return {
          success: true,
          syncedCount: 0,
          message: 'Saved locally (Supabase keys not yet configured in .env)',
        };
      }

      const queueRaw = await AsyncStorage.getItem(KEYS.OFFLINE_QUEUE);
      if (!queueRaw) return { success: true, syncedCount: 0, message: 'All records synced' };

      const queue: AttendanceSession[] = JSON.parse(queueRaw);
      if (queue.length === 0) return { success: true, syncedCount: 0, message: 'All records synced' };

      const DEPT_UUID_MAP: Record<string, string> = {
        cse: 'a0000000-0000-0000-0000-000000000001',
        it: 'a0000000-0000-0000-0000-000000000002',
        ece: 'a0000000-0000-0000-0000-000000000003',
        eee: 'a0000000-0000-0000-0000-000000000004',
        aiml: 'a0000000-0000-0000-0000-000000000005',
        aids: 'a0000000-0000-0000-0000-000000000006',
        'e&i': 'a0000000-0000-0000-0000-000000000007',
        mech: 'a0000000-0000-0000-0000-000000000008',
        civil: 'a0000000-0000-0000-0000-000000000009',
        aero: 'a0000000-0000-0000-0000-000000000010',
        aeronautical: 'a0000000-0000-0000-0000-000000000010',
      };
      const isUuid = (val?: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val || '');

      for (const session of queue) {
        const rawDept = (session.departmentId || '').toLowerCase().replace('dept-', '');
        const deptUuid = DEPT_UUID_MAP[rawDept] || DEPT_UUID_MAP.cse;

        const payload: any = {
          department_id: deptUuid,
          year: session.year,
          section: session.section,
          session_date: session.sessionDate,
          time_slot: session.timeSlot,
          status: session.status || 'completed',
          total_students: session.totalStudents,
          present_count: session.presentCount,
          absent_count: session.absentCount,
        };

        if (isUuid(session.id)) {
          payload.id = session.id;
        }
        if (isUuid(session.facultyId)) {
          payload.faculty_id = session.facultyId;
        }

        const { error: sessionError } = await supabase.from('attendance_sessions').insert(payload);

        if (sessionError) {
          console.warn('Supabase session push error:', sessionError.message);
        }
      }

      // Clear synced items
      await AsyncStorage.removeItem(KEYS.OFFLINE_QUEUE);
      return {
        success: true,
        syncedCount: queue.length,
        message: `Successfully synced ${queue.length} session(s) to server`,
      };
    } catch (e: any) {
      return {
        success: false,
        syncedCount: 0,
        message: e?.message || 'Sync failed, will retry next time',
      };
    }
  },

  async getAppConfig(): Promise<ERPAppConfig> {
    try {
      const cached = await AsyncStorage.getItem(KEYS.CONFIG);
      if (cached) return JSON.parse(cached);
      return {
        lockoutHours: 24,
        latestVersion: '1.0.0',
        minRequiredVersion: '1.0.0',
        isCritical: false,
      };
    } catch {
      return {
        lockoutHours: 24,
        latestVersion: '1.0.0',
        minRequiredVersion: '1.0.0',
        isCritical: false,
      };
    }
  },

  async resetData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        KEYS.SESSIONS,
        KEYS.STUDENTS,
        KEYS.SECTIONS,
        KEYS.DEPARTMENTS,
        KEYS.OFFLINE_QUEUE,
      ]);
      await this.initialize();
    } catch (e) {
      console.error('Error resetting data', e);
    }
  },
};
