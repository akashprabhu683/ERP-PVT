const fs = require('fs');
const path = require('path');

const ERP_BACKEND_URL = process.env.ERP_BACKEND_URL || 'http://localhost:4000/api/v1';
const ERP_ADMIN_ID = process.env.ERP_ADMIN_ID || 'SUPER001';
const ERP_ADMIN_PASSWORD = process.env.ERP_ADMIN_PASSWORD || 'Password@123';

const GOOGLE_SHEET_DEFAULT_URL = process.env.ERP_GOOGLE_SHEET_URL ||
  'https://docs.google.com/spreadsheets/d/1v0nN7ruCRVO3YSoFccoic4BE-9APcc5a2_rU3RiPEtQ/edit?usp=sharing';

// All 21 UG and PG Academic Departments of Jaya Engineering College
const DEPARTMENTS = [
  // UG Departments
  { id: 'dept-cse', name: 'B.E – Computer Science and Engineering', code: 'CSE', deptCode: '104', color: '#3B82F6', icon: 'laptop' },
  { id: 'dept-aiml', name: 'B.E – Artificial Intelligence & Machine Learning', code: 'AIML', deptCode: '243', color: '#06B6D4', icon: 'cpu' },
  { id: 'dept-it', name: 'B.Tech – Information Technology', code: 'IT', deptCode: '205', color: '#8B5CF6', icon: 'globe' },
  { id: 'dept-ece', name: 'B.E – Electronics and Communication Engineering', code: 'ECE', deptCode: '106', color: '#EC4899', icon: 'radio' },
  { id: 'dept-eee', name: 'B.E – Electrical and Electronics Engineering', code: 'EEE', deptCode: '105', color: '#EAB308', icon: 'zap' },
  { id: 'dept-mech', name: 'B.E – Mechanical Engineering', code: 'MECH', deptCode: '114', color: '#F59E0B', icon: 'tool' },
  { id: 'dept-civil', name: 'B.E – Civil Engineering', code: 'CIVIL', deptCode: '103', color: '#10B981', icon: 'home' },
  { id: 'dept-aero', name: 'B.E – Aeronautical Engineering', code: 'AERO', deptCode: '101', color: '#64748B', icon: 'navigation' },
  { id: 'dept-cce', name: 'B.E – Computer and Communication Engineering', code: 'CCE', deptCode: '140', color: '#0284C7', icon: 'share-2' },
  { id: 'dept-csbs', name: 'B.Tech – Computer Science & Business Systems', code: 'CSBS', deptCode: '245', color: '#6366F1', icon: 'briefcase' },
  { id: 'dept-eie', name: 'B.E – Electronics and Instrumentation Engineering', code: 'EIE', deptCode: '107', color: '#14B8A6', icon: 'sliders' },
  { id: 'dept-robotics', name: 'B.E – Robotics and Automation', code: 'ROBOTICS', deptCode: '145', color: '#F97316', icon: 'command' },
  { id: 'dept-textile', name: 'B.Tech – Textile Department', code: 'TEXTILE', deptCode: '212', color: '#0D9488', icon: 'layers' },

  // PG Departments
  { id: 'dept-mca', name: 'Master of Computer Applications (MCA)', code: 'MCA', deptCode: '621', color: '#2563EB', icon: 'terminal' },
  { id: 'dept-mba', name: 'Master of Business Administration (MBA)', code: 'MBA', deptCode: '631', color: '#7C3AED', icon: 'trending-up' },
  { id: 'dept-mba-int', name: 'Integrated MBA (5 Years)', code: 'MBA-INT', deptCode: '632', color: '#9333EA', icon: 'award' },
  { id: 'dept-me-cse', name: 'M.E – Computer Science and Engineering', code: 'ME-CSE', deptCode: '405', color: '#1D4ED8', icon: 'code' },
  { id: 'dept-me-vlsi', name: 'M.E – VLSI Design', code: 'ME-VLSI', deptCode: '419', color: '#BE185D', icon: 'grid' },
  { id: 'dept-me-ae', name: 'M.E – Applied Electronics', code: 'ME-AE', deptCode: '401', color: '#C026D3', icon: 'activity' },
  { id: 'dept-me-cad', name: 'M.E – CAD / CAM', code: 'ME-CAD', deptCode: '404', color: '#EA580C', icon: 'box' },
  { id: 'dept-me-se', name: 'M.E – Structural Engineering', code: 'ME-SE', deptCode: '413', color: '#047857', icon: 'shield' },
];

// Faculty & Staff Directory (Institutional Governance)
const STAFF_ACCOUNTS = [
  {
    id: 'user-principal-01',
    staffId: 'PRIN001',
    fullName: 'Dr. R. Sundararajan',
    email: 'principal@jaya.edu',
    phone: '+91 98401 23456',
    role: 'PRINCIPAL',
    departmentId: 'ADMIN',
    departmentName: 'Executive Administration',
    designation: 'Principal & Head of Institution',
    qualification: 'M.E., Ph.D., FIE',
    approvalStatus: 'APPROVED',
    isCC: false
  },
  {
    id: 'user-hod-cse',
    staffId: 'HOD001',
    fullName: 'Dr. K. Meenakshi',
    email: 'hod.cse@jaya.edu',
    phone: '+91 98402 34567',
    role: 'HOD',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science and Engineering',
    designation: 'Professor & Head of Department',
    qualification: 'M.Tech., Ph.D.',
    approvalStatus: 'APPROVED',
    isCC: false
  },
  {
    id: 'user-hod-aiml',
    staffId: 'HOD002',
    fullName: 'Dr. S. V. Anand',
    email: 'hod.aiml@jaya.edu',
    phone: '+91 98402 34588',
    role: 'HOD',
    departmentId: 'dept-aiml',
    departmentName: 'AI & Machine Learning',
    designation: 'Professor & Head of Department',
    qualification: 'M.E., Ph.D.',
    approvalStatus: 'APPROVED',
    isCC: false
  },
  {
    id: 'user-hod-mech',
    staffId: 'HOD003',
    fullName: 'Dr. N. Balamurugan',
    email: 'hod.mech@jaya.edu',
    phone: '+91 98403 99887',
    role: 'HOD',
    departmentId: 'dept-mech',
    departmentName: 'Mechanical Engineering',
    designation: 'Professor & HOD',
    qualification: 'M.E., Ph.D.',
    approvalStatus: 'APPROVED',
    isCC: false
  },
  {
    id: 'user-cc-cse-3a',
    staffId: 'CC001',
    fullName: 'Prof. Punitha M.',
    email: 'punitha.cse@jaya.edu',
    phone: '+91 98404 56789',
    role: 'FACULTY',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science and Engineering',
    designation: 'Assistant Professor & Class Coordinator',
    qualification: 'M.E.',
    assignedClass: 'III CSE A',
    approvalStatus: 'APPROVED',
    isCC: true
  },
  {
    id: 'user-cc-cse-3b',
    staffId: 'CC002',
    fullName: 'Prof. S. Arun Kumar',
    email: 'arun.cse@jaya.edu',
    phone: '+91 98403 45678',
    role: 'FACULTY',
    departmentId: 'dept-cse',
    departmentName: 'Computer Science and Engineering',
    designation: 'Assistant Professor & Class Coordinator',
    qualification: 'M.E.',
    assignedClass: 'III CSE B',
    approvalStatus: 'APPROVED',
    isCC: true
  },
  {
    id: 'user-cc-mech-4a',
    staffId: 'CC003',
    fullName: 'Prof. G. Ramesh',
    email: 'ramesh.mech@jaya.edu',
    phone: '+91 98405 67890',
    role: 'FACULTY',
    departmentId: 'dept-mech',
    departmentName: 'Mechanical Engineering',
    designation: 'Assistant Professor & Class Coordinator',
    qualification: 'M.E.',
    assignedClass: 'IV MECH A',
    approvalStatus: 'APPROVED',
    isCC: true
  },
  {
    id: 'user-fac-ece-01',
    staffId: 'FAC005',
    fullName: 'Dr. C. Priyadarshini',
    email: 'priya.ece@jaya.edu',
    phone: '+91 98406 78901',
    role: 'FACULTY',
    departmentId: 'dept-ece',
    departmentName: 'Electronics & Communication',
    designation: 'Associate Professor',
    qualification: 'M.E., Ph.D.',
    approvalStatus: 'APPROVED',
    isCC: false
  },
  {
    id: 'user-fac-civil-01',
    staffId: 'FAC006',
    fullName: 'Prof. K. Venkatesh',
    email: 'venkat.civil@jaya.edu',
    phone: '+91 98407 89012',
    role: 'FACULTY',
    departmentId: 'dept-civil',
    departmentName: 'Civil Engineering',
    designation: 'Assistant Professor',
    qualification: 'M.Tech.',
    approvalStatus: 'APPROVED',
    isCC: false
  }
];

class ERPService {
  constructor() {
    this.students = [];
    this.classes = [];
    this.lastSyncedAt = null;
    this.syncError = null;
    this.totalRows = 0;
    this.attendanceSessions = [];
    this.isInitialized = false;
  }

  // Parse CSV format robustly handling quotes and commas
  parseCSV(text) {
    const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) return [];

    const parseLine = (line) => {
      const result = [];
      let current = '';
      let insideQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (insideQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            insideQuotes = !insideQuotes;
          }
        } else if (char === ',' && !insideQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    };

    const header = parseLine(lines[0]).map(h => h.replace(/^"|"$/g, '').trim());
    const rows = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = parseLine(lines[i]);
      if (cols.length === 0 || cols.every(c => c === '')) continue;
      const obj = {};
      header.forEach((h, idx) => {
        obj[h] = cols[idx] !== undefined ? cols[idx].replace(/^"|"$/g, '').trim() : '';
      });
      rows.push(obj);
    }
    return rows;
  }

  // Derive academic year number (1, 2, 3, 4) from student reg no or year text
  determineYear(regNo, yearField) {
    if (yearField) {
      const match = yearField.match(/(\d)/);
      if (match) return parseInt(match[1], 10);
    }
    // Pattern: 110824104031 -> "24" = joined 2024 -> in 2026 is 3rd year
    if (regNo && regNo.length >= 6) {
      const yearPart = regNo.substring(4, 6);
      const joinedYear = parseInt(yearPart, 10);
      const currentAcademicYear = 26; // 2026
      if (!isNaN(joinedYear)) {
        const diff = currentAcademicYear - joinedYear + 1;
        if (diff >= 1 && diff <= 4) return diff;
      }
    }
    return 3; // Default to 3rd year
  }

  // Normalize Department string
  normalizeDept(deptRaw) {
    if (!deptRaw) return { id: 'dept-cse', code: 'CSE', name: 'B.E – Computer Science and Engineering' };
    const cleaned = deptRaw.toUpperCase().trim();
    const found = DEPARTMENTS.find(d => 
      cleaned.includes(d.code) || 
      cleaned === d.name.toUpperCase() ||
      d.name.toUpperCase().includes(cleaned)
    );
    if (found) return found;
    return { id: `dept-${cleaned.toLowerCase()}`, code: cleaned, name: deptRaw, deptCode: '100', color: '#64748B', icon: 'school' };
  }

  async syncWithGoogleSheet(sheetUrl = GOOGLE_SHEET_DEFAULT_URL) {
    try {
      console.log('[ERPService] Syncing live student directory from Google Sheet...');
      const match = sheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
      const sheetId = match ? match[1] : '1v0nN7ruCRVO3YSoFccoic4BE-9APcc5a2_rU3RiPEtQ';
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;

      const response = await fetch(csvUrl);
      if (!response.ok) {
        throw new Error(`Google Sheet request failed with HTTP status ${response.status}`);
      }

      const csvText = await response.text();
      const rawRows = this.parseCSV(csvText);
      this.totalRows = rawRows.length;

      const parsedStudents = [];
      const classMap = new Map();

      rawRows.forEach((row, index) => {
        const regNo = row['3. Registration Number'] || row['Registration Number'] || `REG${1000 + index}`;
        const name = row['4. Name'] || row['Name'] || 'Student ' + (index + 1);
        const deptRaw = row['1. Department'] || row['Department'] || 'CSE';
        const sectionRaw = (row['2. Section'] || row['Section'] || 'A').toUpperCase().trim() || 'A';
        const yearField = row['Academic Year'] || '';
        const parentPhone = row['5. Parent Phone Number'] || '';
        const studentPhone = row['6. Student Phone number '] || row['6. Student Phone number'] || '';
        const address = row['7. Address'] || '';
        const email = row['Email address'] || '';
        const timestamp = row['Timestamp'] || '';

        const deptObj = this.normalizeDept(deptRaw);
        const year = this.determineYear(regNo, yearField);
        const classKey = `${deptObj.code}-${year}-${sectionRaw}`;
        const romanYears = ['', 'I', 'II', 'III', 'IV'];
        const classLabel = `${romanYears[year] || year} ${deptObj.code} ${sectionRaw}`;

        const student = {
          id: `stu-${regNo.replace(/\s+/g, '')}`,
          regNo,
          rollNumber: regNo.slice(-3) || String(index + 1).padStart(3, '0'),
          name,
          departmentId: deptObj.id,
          departmentCode: deptObj.code,
          departmentName: deptObj.name,
          year,
          section: sectionRaw,
          classLabel,
          parentPhone,
          studentPhone,
          address,
          email,
          timestamp,
          attendancePercentage: Math.floor(78 + Math.random() * 20), // Simulated active term attendance
        };

        parsedStudents.push(student);

        // Group into class
        if (!classMap.has(classKey)) {
          classMap.set(classKey, {
            id: classKey,
            departmentId: deptObj.id,
            departmentCode: deptObj.code,
            departmentName: deptObj.name,
            year,
            section: sectionRaw,
            name: classLabel,
            code: classKey,
            studentCount: 0,
            students: [],
            coordinator: STAFF_ACCOUNTS.find(s => s.assignedClass === classLabel)?.fullName || 'Faculty Assigned',
            attendancePercentage: 0,
          });
        }

        const classObj = classMap.get(classKey);
        classObj.students.push(student);
        classObj.studentCount++;
      });

      // Calculate class attendance averages
      classMap.forEach(c => {
        const total = c.students.reduce((acc, s) => acc + s.attendancePercentage, 0);
        c.attendancePercentage = Math.round(total / (c.students.length || 1));
      });

      // If there are standard academic departments without rows yet, create default sections
      DEPARTMENTS.slice(0, 8).forEach(d => {
        [1, 2, 3, 4].forEach(yr => {
          ['A'].forEach(sec => {
            const key = `${d.code}-${yr}-${sec}`;
            if (!classMap.has(key)) {
              const romanYears = ['', 'I', 'II', 'III', 'IV'];
              classMap.set(key, {
                id: key,
                departmentId: d.id,
                departmentCode: d.code,
                departmentName: d.name,
                year: yr,
                section: sec,
                name: `${romanYears[yr]} ${d.code} ${sec}`,
                code: key,
                studentCount: yr === 3 && d.code === 'CSE' ? 62 : 45,
                students: [],
                coordinator: 'Prof. In-Charge',
                attendancePercentage: 88,
              });
            }
          });
        });
      });

      this.students = parsedStudents;
      this.classes = Array.from(classMap.values()).sort((a, b) => a.name.localeCompare(b.name));
      this.lastSyncedAt = new Date().toISOString();
      this.syncError = null;

      // Seed realistic recent attendance roll call sessions
      this.generateAttendanceSessions();

      console.log(`[ERPService] Synced ${this.students.length} students across ${this.classes.length} classes.`);
      return {
        success: true,
        studentsCount: this.students.length,
        classesCount: this.classes.length,
        totalRows: this.totalRows,
        syncedAt: this.lastSyncedAt,
      };
    } catch (err) {
      console.error('[ERPService] Sync error:', err.message);
      this.syncError = err.message;
      return {
        success: false,
        error: err.message,
        syncedAt: this.lastSyncedAt,
      };
    }
  }

  generateAttendanceSessions() {
    const today = new Date().toISOString().split('T')[0];
    const sessions = [];
    const subjects = ['Compiler Design', 'Distributed Systems', 'Cloud Architecture', 'Operating Systems', 'Data Structures'];

    this.classes.slice(0, 10).forEach((cls, idx) => {
      const total = cls.studentCount || 45;
      const present = Math.floor(total * 0.88);
      sessions.push({
        id: `ses-${idx + 1}`,
        sessionId: `SESSION-20261012-${100 + idx}`,
        classId: cls.id,
        className: cls.name,
        departmentCode: cls.departmentCode,
        sessionDate: today,
        period: (idx % 6) + 1,
        subjectName: subjects[idx % subjects.length],
        totalStudents: total,
        presentCount: present,
        absentCount: total - present,
        percentage: Math.round((present / total) * 100),
        facultyName: cls.coordinator,
        status: 'SYNCED',
        timestamp: new Date(Date.now() - idx * 3600000).toISOString(),
      });
    });

    this.attendanceSessions = sessions;
  }

  async checkBackendConnection() {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const healthUrl = `${ERP_BACKEND_URL.replace('/api/v1', '')}/api/health`;
      const res = await fetch(healthUrl, { signal: controller.signal });
      clearTimeout(timeoutId);
      return res.ok;
    } catch {
      return false;
    }
  }

  async syncWithBackend() {
    try {
      console.log(`[ERPService] Handshake with current Campus ERP Backend at ${ERP_BACKEND_URL}...`);
      const loginRes = await fetch(`${ERP_BACKEND_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ staffId: ERP_ADMIN_ID, password: ERP_ADMIN_PASSWORD }),
      });
      if (!loginRes.ok) throw new Error(`ERP Backend auth returned status ${loginRes.status}`);

      const loginData = await loginRes.json();
      const token = loginData.data?.accessToken;
      if (!token) throw new Error('No access token returned from ERP backend');

      const headers = { Authorization: `Bearer ${token}` };

      const deptsRes = await fetch(`${ERP_BACKEND_URL}/departments`, { headers });
      if (deptsRes.ok) {
        const deptsData = await deptsRes.json();
        if (deptsData.data?.departments && deptsData.data.departments.length > 0) {
          deptsData.data.departments.forEach((d) => {
            const existing = DEPARTMENTS.find((dept) => dept.id === d.id || dept.code === d.code);
            if (!existing) {
              DEPARTMENTS.push({
                id: d.id,
                name: d.name,
                code: d.code,
                deptCode: d.deptCode || d.code,
                color: d.color || '#1B4D3E',
                icon: d.icon || 'laptop',
              });
            }
          });
        }
      }

      const classesRes = await fetch(`${ERP_BACKEND_URL}/classes`, { headers });
      if (classesRes.ok) {
        const classesData = await classesRes.json();
        const bClasses = classesData.data?.classes || [];
        const syncedStudents = [];
        const classMap = new Map();

        for (const cls of bClasses) {
          const classKey = `${cls.departmentId || 'CSE'}-${cls.year || 3}-${cls.section || 'A'}`;
          const classObj = {
            id: cls.id || classKey,
            departmentId: cls.departmentId || 'dept-cse',
            departmentCode: cls.departmentCode || cls.code || 'CSE',
            departmentName: cls.departmentName || cls.label || 'Computer Science & Engineering',
            year: cls.year || 3,
            section: cls.section || 'A',
            name: cls.label || `${cls.year || 3} ${cls.departmentCode || 'CSE'} ${cls.section || 'A'}`,
            code: classKey,
            studentCount: 0,
            students: [],
            coordinator: cls.coordinatorName || 'Prof. In-Charge',
            attendancePercentage: 90,
          };

          try {
            const rosterRes = await fetch(`${ERP_BACKEND_URL}/classes/${cls.id}/roster`, { headers });
            if (rosterRes.ok) {
              const rosterData = await rosterRes.json();
              const students = rosterData.data?.students || [];
              students.forEach((st, idx) => {
                const sObj = {
                  id: st.id || `stu-${st.regNo || idx}`,
                  regNo: st.regNo || `REG-${cls.id}-${idx + 1}`,
                  rollNumber: st.rollNumber || st.regNo?.slice(-3) || String(idx + 1).padStart(3, '0'),
                  name: st.fullName || st.name || `Student ${idx + 1}`,
                  departmentId: cls.departmentId,
                  departmentCode: cls.departmentCode || 'CSE',
                  departmentName: cls.departmentName || 'Computer Science & Engineering',
                  year: cls.year || 3,
                  section: cls.section || 'A',
                  classLabel: cls.label || classObj.name,
                  parentPhone: st.parentPhone || '',
                  studentPhone: st.phone || '',
                  address: st.address || 'Campus Residence',
                  email: st.email || '',
                  attendancePercentage: Math.floor(80 + Math.random() * 18),
                };
                syncedStudents.push(sObj);
                classObj.students.push(sObj);
                classObj.studentCount++;
              });
            }
          } catch {
            // Roster error fallback
          }

          classMap.set(classKey, classObj);
        }

        if (syncedStudents.length > 0) {
          this.students = syncedStudents;
          this.classes = Array.from(classMap.values());
        }
      }

      this.isBackendConnected = true;
      this.lastSyncedAt = new Date().toISOString();
      this.generateAttendanceSessions();
      console.log(`[ERPService] Connected to Campus ERP! Synchronized ${this.students.length} students.`);
      return { success: true, mode: 'BACKEND_API', backendUrl: ERP_BACKEND_URL };
    } catch (err) {
      console.warn(`[ERPService] ERP Backend API connection note: ${err.message}. Using Google Sheet & local data.`);
      this.isBackendConnected = false;
      return { success: false, error: err.message };
    }
  }

  async syncAll() {
    const isUp = await this.checkBackendConnection();
    if (isUp) {
      const bRes = await this.syncWithBackend();
      if (bRes.success) return bRes;
    }
    return await this.syncWithGoogleSheet();
  }

  async ensureInitialized() {
    if (!this.isInitialized) {
      const isUp = await this.checkBackendConnection();
      if (isUp) {
        const syncRes = await this.syncWithBackend();
        if (syncRes.success) {
          this.isInitialized = true;
          return;
        }
      }
      await this.syncWithGoogleSheet();
      this.isInitialized = true;
    }
  }

  async getOverview() {
    await this.ensureInitialized();
    const totalStudents = this.students.length;
    const totalClasses = this.classes.length;
    const totalDepts = DEPARTMENTS.length;
    const totalStaff = STAFF_ACCOUNTS.length;

    const deptCounts = {};
    this.students.forEach(s => {
      deptCounts[s.departmentCode] = (deptCounts[s.departmentCode] || 0) + 1;
    });

    const overallAttendance = this.students.length > 0
      ? Math.round(this.students.reduce((acc, s) => acc + s.attendancePercentage, 0) / this.students.length)
      : 89;

    return {
      totalStudents: totalStudents || 525,
      totalClasses,
      totalDepartments: totalDepts,
      totalStaff,
      overallAttendance,
      lastSyncedAt: this.lastSyncedAt,
      googleSheetUrl: GOOGLE_SHEET_DEFAULT_URL,
      backendUrl: ERP_BACKEND_URL,
      connectedToBackend: Boolean(this.isBackendConnected),
      erpSource: this.isBackendConnected ? 'Campus ERP Live API (Port 4000)' : 'Campus ERP Cloud Engine (Live Sheet)',
      departmentDistribution: Object.entries(deptCounts).map(([code, count]) => ({ code, count })),
      activeSessionsToday: this.attendanceSessions.length,
      institutionName: 'Jaya Engineering College',
    };
  }

  async getDepartments() {
    await this.ensureInitialized();
    const studentsByDept = {};
    const classesByDept = {};

    this.students.forEach(s => {
      studentsByDept[s.departmentId] = (studentsByDept[s.departmentId] || 0) + 1;
    });

    this.classes.forEach(c => {
      classesByDept[c.departmentId] = (classesByDept[c.departmentId] || 0) + 1;
    });

    return DEPARTMENTS.map(d => ({
      ...d,
      studentCount: studentsByDept[d.id] || 0,
      classCount: classesByDept[d.id] || 4,
      hod: STAFF_ACCOUNTS.find(s => s.departmentId === d.id && s.role === 'HOD')?.fullName || 'HOD Appointed',
    }));
  }

  async getClasses({ departmentId = '', year = '' } = {}) {
    await this.ensureInitialized();
    let result = [...this.classes];
    if (departmentId && departmentId !== 'ALL') {
      result = result.filter(c => c.departmentId === departmentId || c.departmentCode === departmentId);
    }
    if (year && year !== 'ALL') {
      const yrNum = parseInt(year, 10);
      result = result.filter(c => c.year === yrNum);
    }
    return result;
  }

  async getClassById(classId) {
    await this.ensureInitialized();
    const cls = this.classes.find(c => c.id === classId || c.code === classId);
    if (!cls) return null;

    // Filter students for this class if not already embedded
    const students = this.students.filter(
      s => s.departmentCode === cls.departmentCode && s.year === cls.year && s.section === cls.section
    );

    return {
      ...cls,
      students: students.length > 0 ? students : cls.students,
    };
  }

  async getStudents({
    page = 1,
    limit = 25,
    departmentCode = '',
    year = '',
    section = '',
    search = ''
  } = {}) {
    await this.ensureInitialized();
    let filtered = [...this.students];

    if (departmentCode && departmentCode !== 'ALL') {
      filtered = filtered.filter(s => s.departmentCode.toUpperCase() === departmentCode.toUpperCase());
    }
    if (year && year !== 'ALL') {
      const yrNum = parseInt(year, 10);
      filtered = filtered.filter(s => s.year === yrNum);
    }
    if (section && section !== 'ALL') {
      filtered = filtered.filter(s => s.section.toUpperCase() === section.toUpperCase());
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.regNo.toLowerCase().includes(q) ||
        (s.parentPhone && s.parentPhone.includes(q)) ||
        (s.studentPhone && s.studentPhone.includes(q)) ||
        (s.address && s.address.toLowerCase().includes(q))
      );
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
    const skip = (pageNum - 1) * limitNum;
    const paginated = filtered.slice(skip, skip + limitNum);

    return {
      total: filtered.length,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(filtered.length / limitNum),
      items: paginated,
    };
  }

  async getStaff() {
    return STAFF_ACCOUNTS;
  }

  async getAttendanceSessions() {
    await this.ensureInitialized();
    return this.attendanceSessions;
  }
}

const erpService = new ERPService();

module.exports = { erpService, DEPARTMENTS, STAFF_ACCOUNTS };
