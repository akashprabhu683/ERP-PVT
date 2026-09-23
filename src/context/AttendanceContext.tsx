import React, { createContext, useContext, useEffect, useState } from 'react';
import { AttendanceSession, ClassItem, Department, FacultyProfile, Student } from '../types/attendance';
import { AttendanceStorage } from '../services/attendanceStorage';
import { INITIAL_FACULTY } from '../data/seedData';
import { otaUpdateManager, OTAUpdateStatus } from '../services/otaUpdateService';

interface AttendanceContextType {
  faculty: FacultyProfile;
  departments: Department[];
  classes: ClassItem[];
  todaySessions: AttendanceSession[];
  allSessions: AttendanceSession[];
  pendingSyncCount: number;
  isSyncing: boolean;
  otaStatus: OTAUpdateStatus;
  refreshData: () => Promise<void>;
  getStudentsForClass: (classId: string) => Promise<Student[]>;
  saveSession: (session: AttendanceSession) => Promise<void>;
  syncNow: () => Promise<{ success: boolean; message: string }>;
  checkForUpdates: () => Promise<void>;
  triggerMockUpdate: (isCritical?: boolean) => void;
  restartApp: () => void;
  dismissUpdate: () => void;
}

const AttendanceContext = createContext<AttendanceContextType | undefined>(undefined);

export const AttendanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [faculty] = useState<FacultyProfile>(INITIAL_FACULTY);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [todaySessions, setTodaySessions] = useState<AttendanceSession[]>([]);
  const [allSessions, setAllSessions] = useState<AttendanceSession[]>([]);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [otaStatus, setOtaStatus] = useState<OTAUpdateStatus>({
    isChecking: false,
    updateAvailable: false,
    isCritical: false,
    version: '1.0.0',
    downloadProgress: 0,
    isReadyToRestart: false,
  });

  const loadData = async () => {
    await AttendanceStorage.initialize();
    const [depts, clss, today, all, count] = await Promise.all([
      AttendanceStorage.getDepartments(),
      AttendanceStorage.getClasses(),
      AttendanceStorage.getTodayActivity(),
      AttendanceStorage.getSessions(),
      AttendanceStorage.getPendingSyncCount(),
    ]);

    setDepartments(depts);
    setClasses(clss);
    setTodaySessions(today);
    setAllSessions(all);
    setPendingSyncCount(count);
  };

  useEffect(() => {
    loadData();

    // Subscribe to OTA update manager
    const unsub = otaUpdateManager.subscribe((status) => {
      setOtaStatus(status);
    });

    return () => unsub();
  }, []);

  const saveSession = async (session: AttendanceSession) => {
    await AttendanceStorage.saveSession(session);
    await loadData();
  };

  const syncNow = async () => {
    setIsSyncing(true);
    try {
      const res = await AttendanceStorage.syncPendingSessions();
      await loadData();
      return { success: res.success, message: res.message };
    } finally {
      setIsSyncing(false);
    }
  };

  const checkForUpdates = async () => {
    await otaUpdateManager.checkForUpdates();
  };

  const triggerMockUpdate = (isCritical: boolean = false) => {
    otaUpdateManager.triggerMockUpdate(isCritical);
  };

  const restartApp = () => {
    otaUpdateManager.restartApp();
  };

  const dismissUpdate = () => {
    otaUpdateManager.dismissUpdate();
  };

  return (
    <AttendanceContext.Provider
      value={{
        faculty,
        departments,
        classes,
        todaySessions,
        allSessions,
        pendingSyncCount,
        isSyncing,
        otaStatus,
        refreshData: loadData,
        getStudentsForClass: (classId) => AttendanceStorage.getStudentsForClass(classId),
        saveSession,
        syncNow,
        checkForUpdates,
        triggerMockUpdate,
        restartApp,
        dismissUpdate,
      }}
    >
      {children}
    </AttendanceContext.Provider>
  );
};

export const useAttendance = () => {
  const ctx = useContext(AttendanceContext);
  if (!ctx) throw new Error('useAttendance must be used within an AttendanceProvider');
  return ctx;
};
