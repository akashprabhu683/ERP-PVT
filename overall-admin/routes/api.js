const express = require('express');
const router = express.Router();
const { mongoService } = require('../services/mongoService');
const { erpService, DEPARTMENTS } = require('../services/erpService');
const { ccrService } = require('../services/ccrService');

// -----------------------------------------------------------------------------
// SYSTEM HEALTH & TRI-DATABASE STATUS (ERP + QP MONGODB + CCR MONGODB)
// -----------------------------------------------------------------------------
router.get('/health', async (req, res) => {
  try {
    const [mongoHealth, erpOverview, ccrHealth] = await Promise.all([
      mongoService.checkHealth(),
      erpService.getOverview(),
      ccrService.checkHealth()
    ]);

    res.json({
      status: 'ONLINE',
      serverTime: new Date().toISOString(),
      institution: 'Jaya Engineering College',
      databases: {
        erp: {
          name: 'Campus ERP System',
          status: 'CONNECTED',
          type: erpOverview.erpSource || 'Campus ERP Engine',
          backendConnected: Boolean(erpOverview.connectedToBackend),
          backendUrl: erpOverview.backendUrl,
          totalStudents: erpOverview.totalStudents,
          totalClasses: erpOverview.totalClasses,
          totalDepartments: erpOverview.totalDepartments,
          lastSyncedAt: erpOverview.lastSyncedAt
        },
        mongo: {
          name: 'Question Paper Generator (QP Gen)',
          status: mongoHealth.connected ? 'CONNECTED' : 'DISCONNECTED',
          type: 'MongoDB Atlas Replica Set',
          database: mongoHealth.database,
          replicaSet: mongoHealth.replicaSet,
          collectionsCount: mongoHealth.collectionsCount,
          objectsCount: mongoHealth.objectsCount,
          storageSize: mongoHealth.storageSize,
          ping: mongoHealth.ping,
          hosts: mongoHealth.hosts,
          error: mongoHealth.error
        },
        ccr: {
          name: 'Course Coverage & Review (CCR / CCMS)',
          status: ccrHealth.connected ? 'CONNECTED' : 'DISCONNECTED',
          type: 'MongoDB Atlas Replica Set',
          database: ccrHealth.database,
          replicaSet: ccrHealth.replicaSet,
          collectionsCount: ccrHealth.collectionsCount,
          objectsCount: ccrHealth.objectsCount,
          storageSize: ccrHealth.storageSize,
          ping: ccrHealth.ping,
          hosts: ccrHealth.hosts,
          error: ccrHealth.error
        }
      }
    });
  } catch (err) {
    res.status(500).json({ status: 'ERROR', error: err.message });
  }
});

// -----------------------------------------------------------------------------
// SECTION 1: INSTITUTIONAL ERP DATABASE APIS
// -----------------------------------------------------------------------------
router.get('/erp/overview', async (req, res) => {
  try {
    const data = await erpService.getOverview();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/erp/departments', async (req, res) => {
  try {
    const data = await erpService.getDepartments();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/erp/classes', async (req, res) => {
  try {
    const { departmentId, year } = req.query;
    const data = await erpService.getClasses({ departmentId, year });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/erp/classes/:id', async (req, res) => {
  try {
    const data = await erpService.getClassById(req.params.id);
    if (!data) return res.status(404).json({ error: 'Class not found' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/erp/students', async (req, res) => {
  try {
    const { page, limit, departmentCode, year, section, search } = req.query;
    const data = await erpService.getStudents({
      page,
      limit,
      departmentCode,
      year,
      section,
      search
    });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/erp/staff', async (req, res) => {
  try {
    const data = await erpService.getStaff();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/erp/attendance', async (req, res) => {
  try {
    const data = await erpService.getAttendanceSessions();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/erp/sync', async (req, res) => {
  try {
    const result = await erpService.syncAll();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// SECTION 2: QUESTION PAPER GENERATOR (QP GEN) MONGODB APIS
// -----------------------------------------------------------------------------
router.get('/qp/overview', async (req, res) => {
  try {
    const force = req.query.force === 'true';
    const data = await mongoService.getOverview(force);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/qp/subjects', async (req, res) => {
  try {
    const force = req.query.force === 'true';
    const data = await mongoService.getSubjects(force);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/qp/questions', async (req, res) => {
  try {
    const { page, limit, subjectCode, semester, unit, part, kl, marks, search } = req.query;
    const data = await mongoService.getQuestions({
      page,
      limit,
      subjectCode,
      semester,
      unit,
      part,
      kl,
      marks,
      search
    });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/qp/questions/:id', async (req, res) => {
  try {
    const data = await mongoService.getQuestionById(req.params.id);
    if (!data) return res.status(404).json({ error: 'Question not found' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/qp/users', async (req, res) => {
  try {
    const force = req.query.force === 'true';
    const data = await mongoService.getUsers(force);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/qp/staff-uploads', async (req, res) => {
  try {
    const force = req.query.force === 'true';
    const data = await mongoService.getStaffUploadStats(force);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/qp/refresh', (req, res) => {
  mongoService.clearCache();
  res.json({ success: true, message: 'Question Gen DB cache purged successfully' });
});

router.post('/qp/generate-paper', async (req, res) => {
  try {
    const paper = await mongoService.generatePaper(req.body);
    res.json(paper);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// SECTION 3: CCR (COURSE COVERAGE & TIMETABLE - CCMS) MONGODB APIS
// -----------------------------------------------------------------------------
router.get('/ccr/overview', async (req, res) => {
  try {
    const force = req.query.force === 'true';
    const data = await ccrService.getOverview(force);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/ccr/progress', async (req, res) => {
  try {
    const { page, limit, subjectCode, classId, facultyId, weekNumber, search } = req.query;
    const data = await ccrService.getProgressLogs({
      page,
      limit,
      subjectCode,
      classId,
      facultyId,
      weekNumber,
      search
    });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/ccr/timetable', async (req, res) => {
  try {
    const { classSection, dayOfWeek, facultyId, subjectCode } = req.query;
    const data = await ccrService.getTimetable({
      classSection,
      dayOfWeek,
      facultyId,
      subjectCode
    });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/ccr/timetable-grid/:classSection', async (req, res) => {
  try {
    const data = await ccrService.getTimetableGrid(req.params.classSection);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/ccr/syllabus', async (req, res) => {
  try {
    const { subjectCode, unit, search } = req.query;
    const data = await ccrService.getSyllabus({
      subjectCode,
      unit,
      search
    });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/ccr/faculty', async (req, res) => {
  try {
    const data = await ccrService.getFaculty();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/ccr/refresh', (req, res) => {
  ccrService.clearCache();
  res.json({ success: true, message: 'CCR Course Coverage DB cache purged successfully' });
});

// -----------------------------------------------------------------------------
// UNIFIED CENTRAL INTELLIGENCE: CROSS-SYSTEM ANALYTICS
// -----------------------------------------------------------------------------
router.get('/cross-system/summary', async (req, res) => {
  try {
    const [erpOverview, qpOverview, ccrOverview, subjects, depts] = await Promise.all([
      erpService.getOverview(),
      mongoService.getOverview(),
      ccrService.getOverview(),
      mongoService.getSubjects(),
      erpService.getDepartments()
    ]);

    // Match departments with subjects & CCR timetable
    const deptReadiness = depts.map(dept => {
      const matchingSubjects = subjects.filter(s => {
        const code = (s.code || '').toUpperCase();
        if (dept.code === 'CSE' && (code.startsWith('CS') || code.startsWith('CP'))) return true;
        if (dept.code === 'IT' && (code.startsWith('IT') || code.startsWith('CS'))) return true;
        if (dept.code === 'AIML' && (code.startsWith('AI') || code.startsWith('AD') || code.startsWith('AL'))) return true;
        if (dept.code === 'ECE' && (code.startsWith('EC') || code.startsWith('CU'))) return true;
        if (dept.code === 'EEE' && (code.startsWith('EE') || code.startsWith('PW'))) return true;
        if (dept.code === 'MECH' && (code.startsWith('ME') || code.startsWith('PR'))) return true;
        if (dept.code === 'CIVIL' && (code.startsWith('CE') || code.startsWith('CN'))) return true;
        if (dept.code === 'AERO' && (code.startsWith('AE') || code.startsWith('AO'))) return true;
        return false;
      });

      const totalDeptQuestions = matchingSubjects.reduce((sum, s) => sum + (s.questionCount || 0), 0);

      return {
        departmentCode: dept.code,
        departmentName: dept.name,
        color: dept.color,
        studentsCount: dept.studentCount,
        classesCount: dept.classCount,
        subjectsCount: matchingSubjects.length,
        questionsCount: totalDeptQuestions,
        readinessStatus: totalDeptQuestions > 500 ? 'OPTIMAL' : totalDeptQuestions > 100 ? 'PARTIAL' : 'NEEDS_UPLOAD',
      };
    });

    res.json({
      erp: {
        totalStudents: erpOverview.totalStudents,
        totalDepartments: erpOverview.totalDepartments,
        totalClasses: erpOverview.totalClasses,
        attendanceRate: erpOverview.overallAttendance,
      },
      qp: {
        totalQuestions: qpOverview.totalQuestions,
        totalSubjects: qpOverview.totalSubjects,
        totalUsers: qpOverview.totalUsers,
      },
      ccr: {
        totalFaculty: ccrOverview.totalFaculty,
        totalTimetableSlots: ccrOverview.totalTimetableSlots,
        totalSyllabusNodes: ccrOverview.totalSyllabusNodes,
        totalProgressLogs: ccrOverview.totalProgressLogs,
        completionRate: ccrOverview.completionRate,
        timetableClasses: ccrOverview.timetableClasses
      },
      departmentReadiness: deptReadiness,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
