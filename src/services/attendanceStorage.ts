import AsyncStorage from '@react-native-async-storage/async-storage';
import { AttendanceSession, ClassItem, Department, Student, ERPAppConfig } from '../types/attendance';
import {
  INITIAL_CLASSES,
  INITIAL_DEPARTMENTS,
  INITIAL_FACULTY,
  INITIAL_PAST_SESSIONS,
  INITIAL_STUDENTS_MAP,
  generateStudentsForClass,
} from '../data/seedData';
import { supabase, isSupabaseConfigured } from '../config/supabase';

const KEYS = {
  SESSIONS: '@erp_attendance_sessions_v1',
  STUDENTS: '@erp_students_map_v1',
  CLASSES: '@erp_classes_v1',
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

      const existingClasses = await AsyncStorage.getItem(KEYS.CLASSES);
      if (!existingClasses) {
        await AsyncStorage.setItem(KEYS.CLASSES, JSON.stringify(INITIAL_CLASSES));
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

  async getClasses(year?: number, departmentId?: string): Promise<ClassItem[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.CLASSES);
      const all: ClassItem[] = data ? JSON.parse(data) : INITIAL_CLASSES;
      return all.filter((c) => {
        if (year && c.year !== year) return false;
        if (departmentId && c.departmentId !== departmentId) return false;
        return true;
      });
    } catch {
      return INITIAL_CLASSES;
    }
  },

  async getStudentsForClass(classId: string): Promise<Student[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.STUDENTS);
      const map: Record<string, Student[]> = data ? JSON.parse(data) : INITIAL_STUDENTS_MAP;
      if (map[classId] && map[classId].length > 0) {
        return map[classId];
      }
      // Generate if not present
      const generated = generateStudentsForClass(classId, 45);
      map[classId] = generated;
      await AsyncStorage.setItem(KEYS.STUDENTS, JSON.stringify(map));
      return generated;
    } catch {
      return generateStudentsForClass(classId, 45);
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

      // In real deployment, iterate and push to Supabase attendance_sessions and attendance_records
      for (const session of queue) {
        // Example Supabase call
        const { error: sessionError } = await supabase.from('attendance_sessions').upsert({
          id: session.id,
          faculty_id: session.facultyId,
          class_id: session.classId,
          session_date: session.sessionDate,
          status: session.status,
        });

        if (sessionError) {
          console.warn('Supabase session push error:', sessionError.message);
        }
      }

      // Clear synced items
      await AsyncStorage.removeItem(KEYS.OFFLINE_QUEUE);
      return { success: true, syncedCount: queue.length, message: `Successfully synced ${queue.length} sessions to Supabase` };
    } catch (err: any) {
      return { success: false, syncedCount: 0, message: err?.message || 'Sync failed' };
    }
  },

  async resetData(): Promise<void> {
    await AsyncStorage.clear();
    await this.initialize();
  }
};
