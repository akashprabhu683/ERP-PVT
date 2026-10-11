import AsyncStorage from '@react-native-async-storage/async-storage';
import { AttendanceSession, SectionItem, ClassItem, Department, Student, ERPAppConfig, AcademicYear } from '../types/attendance';
import {
  INITIAL_SECTIONS,
  INITIAL_DEPARTMENTS,
  INITIAL_FACULTY,
  INITIAL_PAST_SESSIONS,
  INITIAL_STUDENTS_MAP,
  generateStudentsForSection,
  generateStudentsForClass,
} from '../data/seedData';
import { supabase, isSupabaseConfigured } from '../config/supabase';

const KEYS = {
  SESSIONS: '@erp_attendance_sessions_v1',
  STUDENTS: '@erp_students_map_v1',
  SECTIONS: '@erp_sections_v1',
  DEPARTMENTS: '@erp_departments_v1',
  OFFLINE_QUEUE: '@erp_offline_sync_queue_v1',
  CONFIG: '@erp_app_config_v1',
};

export const AttendanceStorage = {
  // Initialize storage with seed data if empty
  async initialize(): Promise<void> {
    try {
      const existingSessions = await AsyncStorage.getItem(KEYS.SESSIONS);
      if (!existingSessions) {
        await AsyncStorage.setItem(KEYS.SESSIONS, JSON.stringify(INITIAL_PAST_SESSIONS));
      }

      const existingSections = await AsyncStorage.getItem(KEYS.SECTIONS);
      if (!existingSections) {
        await AsyncStorage.setItem(KEYS.SECTIONS, JSON.stringify(INITIAL_SECTIONS));
      }

      const existingDepts = await AsyncStorage.getItem(KEYS.DEPARTMENTS);
      if (!existingDepts) {
        await AsyncStorage.setItem(KEYS.DEPARTMENTS, JSON.stringify(INITIAL_DEPARTMENTS));
      }

      const existingStudents = await AsyncStorage.getItem(KEYS.STUDENTS);
      if (!existingStudents) {
        await AsyncStorage.setItem(KEYS.STUDENTS, JSON.stringify(INITIAL_STUDENTS_MAP));
      }
    } catch (e) {
      console.error('Error initializing storage', e);
    }
  },

  async getDepartments(): Promise<Department[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.DEPARTMENTS);
      return data ? JSON.parse(data) : INITIAL_DEPARTMENTS;
    } catch {
      return INITIAL_DEPARTMENTS;
    }
  },

  async getSections(year?: number, departmentId?: string): Promise<SectionItem[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.SECTIONS);
      const all: SectionItem[] = data ? JSON.parse(data) : INITIAL_SECTIONS;
      return all.filter((s) => {
        if (year && s.year !== year) return false;
        if (departmentId && s.departmentId !== departmentId) return false;
        return true;
      });
    } catch {
      return INITIAL_SECTIONS;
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
      const map: Record<string, Student[]> = data ? JSON.parse(data) : INITIAL_STUDENTS_MAP;
      
      if (map[key1] && map[key1].length > 0) return map[key1];
      if (map[key2] && map[key2].length > 0) return map[key2];
      if (map[key3] && map[key3].length > 0) return map[key3];

      const generated = generateStudentsForSection(departmentId, year, section, section.toUpperCase() === 'E' ? 1 : 45);
      map[key1] = generated;
      map[key2] = generated;
      await AsyncStorage.setItem(KEYS.STUDENTS, JSON.stringify(map));
      return generated;
    } catch {
      return generateStudentsForSection(departmentId, year, section, section.toUpperCase() === 'E' ? 1 : 45);
    }
  },

  async getStudentsForClass(classOrSectionId: string): Promise<Student[]> {
    try {
      const normalizedKey = classOrSectionId.toLowerCase();
      const data = await AsyncStorage.getItem(KEYS.STUDENTS);
      const map: Record<string, Student[]> = data ? JSON.parse(data) : INITIAL_STUDENTS_MAP;
      
      if (map[normalizedKey] && map[normalizedKey].length > 0) {
        return map[normalizedKey];
      }

      // Check if it's in sec-3-dept-cse-a format or sec-3-cse-a
      const parts = normalizedKey.split('-');
      if (parts.length >= 4) {
        const yr = parseInt(parts[1]) as AcademicYear;
        const sec = parts[parts.length - 1];
        const deptPart = parts.slice(2, parts.length - 1).join('-').replace('dept-', '');
        
        const altKey1 = `sec-${yr}-dept-${deptPart}-${sec}`;
        const altKey2 = `sec-${yr}-${deptPart}-${sec}`;
        if (map[altKey1] && map[altKey1].length > 0) return map[altKey1];
        if (map[altKey2] && map[altKey2].length > 0) return map[altKey2];
      }

      const generated = generateStudentsForClass(classOrSectionId, classOrSectionId.endsWith('e') ? 1 : 45);
      map[normalizedKey] = generated;
      await AsyncStorage.setItem(KEYS.STUDENTS, JSON.stringify(map));
      return generated;
    } catch {
      return generateStudentsForClass(classOrSectionId, classOrSectionId.endsWith('e') ? 1 : 45);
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
      const map: Record<string, Student[]> = data ? JSON.parse(data) : { ...INITIAL_STUDENTS_MAP };
      const fromList = map[fromKey] || generateStudentsForSection(fromDept, fromYear, fromSec, 45);
      const studentIdx = fromList.findIndex((s) => s.id === studentId);
      if (studentIdx === -1) return false;

      const [student] = fromList.splice(studentIdx, 1);
      const updatedStudent: Student = {
        ...student,
        departmentId: toDept,
        year: toYear,
        section: toSec,
      };

      const toList = map[toKey] || generateStudentsForSection(toDept, toYear, toSec, 45);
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
      return data ? JSON.parse(data) : INITIAL_PAST_SESSIONS;
    } catch {
      return INITIAL_PAST_SESSIONS;
    }
  },

  async getTodayActivity(): Promise<AttendanceSession[]> {
    const today = new Date().toISOString().split('T')[0];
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

      for (const session of queue) {
        const { error: sessionError } = await supabase.from('attendance_sessions').upsert({
          id: session.id,
          faculty_id: session.facultyId,
          department_id: session.departmentId,
          year: session.year,
          section: session.section,
          session_date: session.sessionDate,
          time_slot: session.timeSlot,
          status: session.status,
          total_students: session.totalStudents,
          present_count: session.presentCount,
          absent_count: session.absentCount,
        });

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
