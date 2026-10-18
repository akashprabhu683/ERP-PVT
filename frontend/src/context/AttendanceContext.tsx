import React, { createContext, useContext, useEffect, useState } from 'react';
import { AttendanceSession, SectionItem, ClassItem, Department, FacultyProfile, Student, AcademicYear } from '../types/attendance';
import { AttendanceStorage } from '../services/attendanceStorage';
import { useAuth } from './AuthContext';
import { otaUpdateManager, OTAUpdateStatus } from '../services/otaUpdateService';
import { googleSheetService, GoogleSheetConfig, SheetParseResult } from '../services/googleSheetService';

interface AttendanceContextType {
  faculty: FacultyProfile;
  departments: Department[];
  sections: SectionItem[];
  classes: ClassItem[];
  todaySessions: AttendanceSession[];
  allSessions: AttendanceSession[];
  pendingSyncCount: number;
  isSyncing: boolean;
  otaStatus: OTAUpdateStatus;
  googleSheetConfig: GoogleSheetConfig | null;
  isSheetSyncing: boolean;
  lastSheetSyncResult: SheetParseResult | null;
  refreshData: () => Promise<void>;
  getStudentsForSection: (departmentId: string, year: AcademicYear, section: string) => Promise<Student[]>;
  getStudentsForClass: (classOrSectionId: string) => Promise<Student[]>;
  saveSession: (session: AttendanceSession) => Promise<void>;
  syncNow: () => Promise<{ success: boolean; message: string }>;
  syncGoogleSheet: (url?: string) => Promise<SheetParseResult>;
  checkForUpdates: () => Promise<void>;
  triggerMockUpdate: (isCritical?: boolean) => void;
  restartApp: () => void;
  dismissUpdate: () => void;
}

const AttendanceContext = createContext<AttendanceContextType | undefined>(undefined);

export const AttendanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const faculty: FacultyProfile = {
    id: currentUser?.id || '',
    fullName: currentUser?.fullName || '',
    title: currentUser?.role || 'FACULTY',
    employeeId: currentUser?.staffId || currentUser?.id || '',
    email: currentUser?.email || '',
    department: currentUser?.departmentName || currentUser?.departmentId || '',
    phone: currentUser?.phone || '',
    avatarUrl: currentUser?.avatarUrl || '',
  };
  const [departments, setDepartments] = useState<Department[]>([]);
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [todaySessions, setTodaySessions] = useState<AttendanceSession[]>([]);
  const [allSessions, setAllSessions] = useState<AttendanceSession[]>([]);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [googleSheetConfig, setGoogleSheetConfig] = useState<GoogleSheetConfig | null>(null);
  const [isSheetSyncing, setIsSheetSyncing] = useState<boolean>(false);
  const [lastSheetSyncResult, setLastSheetSyncResult] = useState<SheetParseResult | null>(null);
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
    const [depts, secs, today, all, count, sheetCfg] = await Promise.all([
      AttendanceStorage.getDepartments(),
      AttendanceStorage.getSections(),
      AttendanceStorage.getTodayActivity(),
      AttendanceStorage.getSessions(),
      AttendanceStorage.getPendingSyncCount(),
      googleSheetService.getConfig(),
    ]);

    setDepartments(depts);
    setSections(secs);
    setTodaySessions(today);
    setAllSessions(all);
    setPendingSyncCount(count);
    setGoogleSheetConfig(sheetCfg);
  };

  useEffect(() => {
    const init = async () => {
      await AttendanceStorage.initialize();
      await googleSheetService.initialize();
      await loadData();
    };
    init();

    // Subscribe to Google Sheets sync events
    const unsubSheet = googleSheetService.subscribe((res) => {
      setLastSheetSyncResult(res);
      loadData();
    });

    // Subscribe to OTA update manager
    const unsub = otaUpdateManager.subscribe((status) => {
      setOtaStatus(status);
    });

    return () => {
      unsub();
      unsubSheet();
    };
  }, []);

  const saveSession = async (session: AttendanceSession) => {
    await AttendanceStorage.saveSession(session);
    await loadData();
  };

  const syncGoogleSheet = async (url?: string): Promise<SheetParseResult> => {
    setIsSheetSyncing(true);
    try {
      const res = await googleSheetService.syncGoogleSheet(url);
      setLastSheetSyncResult(res);
      await loadData();
      return res;
    } finally {
      setIsSheetSyncing(false);
    }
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
        sections,
        classes: sections, // Backward compatibility
        todaySessions,
        allSessions,
        pendingSyncCount,
        isSyncing,
        otaStatus,
        googleSheetConfig,
        isSheetSyncing,
        lastSheetSyncResult,
        refreshData: loadData,
        getStudentsForSection: (deptId, year, sec) => AttendanceStorage.getStudentsForSection(deptId, year, sec),
        getStudentsForClass: (id) => AttendanceStorage.getStudentsForClass(id),
        saveSession,
        syncNow,
        syncGoogleSheet,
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
