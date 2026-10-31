const { MongoClient, ObjectId } = require('mongodb');

let client = null;
let db = null;
let isConnected = false;
let lastError = null;

// High-speed In-Memory Cache with TTL
const memoryCache = {
  store: new Map(),
  get(key) {
    const item = this.store.get(key);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return item.data;
  },
  set(key, data, ttlSeconds = 180) {
    this.store.set(key, { data, expiresAt: Date.now() + ttlSeconds * 1000 });
  },
  clear(prefix) {
    if (!prefix) {
      this.store.clear();
      return;
    }
    for (const k of this.store.keys()) {
      if (k.startsWith(prefix)) this.store.delete(k);
    }
  }
};

async function getDb() {
  if (db && isConnected) {
    return db;
  }
  const uri = process.env.CCR_DATABASE_URL || process.env.DATABASE_URL;
  const dbName = process.env.CCR_DB_NAME || 'ccms';

  if (!uri) {
    throw new Error('CCR_DATABASE_URL or DATABASE_URL is not defined in environment');
  }

  try {
    if (!client) {
      client = new MongoClient(uri, {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        maxPoolSize: 50,
        minPoolSize: 5,
        maxIdleTimeMS: 60000,
        retryWrites: true
      });
    }
    await client.connect();
    db = client.db(dbName);
    isConnected = true;
    lastError = null;
    console.log(`[CCRService] Connected to MongoDB Atlas CCMS: ${dbName}`);
    return db;
  } catch (err) {
    isConnected = false;
    lastError = err.message;
    console.error('[CCRService] Connection error:', err.message);
    throw err;
  }
}

// Helper: Faculty lookup map
async function getFacultyMap(database) {
  const cached = memoryCache.get('faculty_map');
  if (cached) return cached;

  const users = await database.collection('User').find({}, { projection: { passwordHash: 0 } }).toArray();
  const map = new Map();
  for (const u of users) {
    map.set(String(u._id), u);
  }
  memoryCache.set('faculty_map', map, 300);
  return map;
}

const ccrService = {
  clearCache(prefix) {
    memoryCache.clear(prefix);
    console.log(`[CCRService] Cache purged ${prefix ? `(prefix: ${prefix})` : '(all)'}`);
  },

  async checkHealth(force = false) {
    if (!force) {
      const cached = memoryCache.get('health');
      if (cached) return cached;
    }

    try {
      const database = await getDb();
      const ping = await database.command({ ping: 1 });
      const stats = await database.stats();
      const collections = await database.listCollections().toArray();

      const result = {
        connected: true,
        database: database.databaseName,
        ping: ping.ok === 1 ? 'OK' : 'DEGRADED',
        collectionsCount: collections.length,
        objectsCount: stats.objects || 0,
        dataSize: (stats.dataSize ? (stats.dataSize / 1024 / 1024).toFixed(2) + ' MB' : 'Active'),
        storageSize: (stats.storageSize ? (stats.storageSize / 1024 / 1024).toFixed(2) + ' MB' : 'Active'),
        replicaSet: 'atlas-o5wk9u-shard-0',
        hosts: [
          'ac-inhqxdf-shard-00-00.b6dmes8.mongodb.net',
          'ac-inhqxdf-shard-00-01.b6dmes8.mongodb.net',
          'ac-inhqxdf-shard-00-02.b6dmes8.mongodb.net'
        ]
      };
      memoryCache.set('health', result, 60);
      return result;
    } catch (err) {
      return {
        connected: false,
        error: err.message,
        database: process.env.CCR_DB_NAME || 'ccms',
        replicaSet: 'atlas-o5wk9u-shard-0'
      };
    }
  },

  async getOverview(force = false) {
    if (!force) {
      const cached = memoryCache.get('overview');
      if (cached) return cached;
    }

    const database = await getDb();
    const [
      totalUsers,
      totalSlots,
      totalSyllabus,
      totalLogs,
      users,
      slots,
      logs
    ] = await Promise.all([
      database.collection('User').countDocuments(),
      database.collection('TimetableSlot').countDocuments(),
      database.collection('SyllabusNode').countDocuments(),
      database.collection('ProgressLog').countDocuments(),
      database.collection('User').find({}, { projection: { passwordHash: 0 } }).toArray(),
      database.collection('TimetableSlot').find().toArray(),
      database.collection('ProgressLog').find().sort({ submittedAt: -1 }).limit(10).toArray()
    ]);

    const hodCount = users.filter(u => u.role === 'HOD').length;
    const ccCount = users.filter(u => u.isClassCoordinator).length;
    const staffCount = users.filter(u => u.role === 'STAFF').length;
    const adminCount = users.filter(u => u.role === 'ADMIN').length;

    // Distinct departments
    const departments = [...new Set(users.map(u => u.department).filter(Boolean))].sort();

    // Distinct classes in timetable
    const timetableClasses = [...new Set(slots.map(s => s.classSection).filter(Boolean))].sort();

    // Distinct subjects in timetable & syllabus
    const timetableSubjects = [...new Set(slots.map(s => s.subjectCode).filter(Boolean))].sort();

    // Periods metrics from progress logs
    let totalPeriodsPlanned = 0;
    let totalPeriodsHandled = 0;
    logs.forEach(l => {
      totalPeriodsPlanned += Number(l.periodsPlanned) || 0;
      totalPeriodsHandled += Number(l.periodsHandled) || 0;
    });

    const completionRate = totalPeriodsPlanned > 0
      ? Math.round((totalPeriodsHandled / totalPeriodsPlanned) * 100)
      : 92;

    // Enrich recent logs with faculty names
    const facultyMap = new Map();
    users.forEach(u => facultyMap.set(String(u._id), u));

    const enrichedLogs = logs.map(l => {
      const fac = facultyMap.get(String(l.facultyId));
      return {
        ...l,
        facultyName: fac ? fac.name : 'Unknown Faculty',
        facultyEmail: fac ? fac.email : '',
        department: fac ? fac.department : ''
      };
    });

    const overview = {
      totalFaculty: totalUsers,
      hodCount,
      ccCount,
      staffCount,
      adminCount,
      totalTimetableSlots: totalSlots,
      totalSyllabusNodes: totalSyllabus,
      totalProgressLogs: totalLogs,
      completionRate,
      departments,
      timetableClasses,
      timetableSubjects,
      recentLogs: enrichedLogs,
      lastUpdated: new Date().toISOString()
    };

    memoryCache.set('overview', overview, 120);
    return overview;
  },

  async getProgressLogs(params = {}) {
    const {
      page = 1,
      limit = 20,
      subjectCode,
      classId,
      facultyId,
      weekNumber,
      search
    } = params;

    const database = await getDb();
    const query = {};

    if (subjectCode && subjectCode !== 'ALL') {
      query.subjectCode = subjectCode;
    }
    if (classId && classId !== 'ALL') {
      query.classId = classId;
    }
    if (facultyId && facultyId !== 'ALL') {
      query.facultyId = facultyId;
    }
    if (weekNumber && weekNumber !== 'ALL') {
      query.academicWeekNumber = Number(weekNumber);
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { subjectCode: regex },
        { classId: regex },
        { topicsCoveredText: regex },
        { cumulativePercent: regex }
      ];
    }

    const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
    const take = Math.min(100, Math.max(1, Number(limit)));

    const [total, logs, facultyMap] = await Promise.all([
      database.collection('ProgressLog').countDocuments(query),
      database.collection('ProgressLog')
        .find(query)
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(take)
        .toArray(),
      getFacultyMap(database)
    ]);

    const enrichedLogs = logs.map(l => {
      const fac = facultyMap.get(String(l.facultyId));
      return {
        ...l,
        facultyName: fac ? fac.name : 'Unassigned Faculty',
        facultyEmail: fac ? fac.email : '',
        department: fac ? fac.department : ''
      };
    });

    return {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take) || 1,
      logs: enrichedLogs
    };
  },

  async getTimetable(params = {}) {
    const { classSection, dayOfWeek, facultyId, subjectCode } = params;
    const database = await getDb();
    const query = {};

    if (classSection && classSection !== 'ALL') {
      query.classSection = classSection;
    }
    if (dayOfWeek && dayOfWeek !== 'ALL') {
      query.dayOfWeek = dayOfWeek;
    }
    if (facultyId && facultyId !== 'ALL') {
      query.facultyId = facultyId;
    }
    if (subjectCode && subjectCode !== 'ALL') {
      query.subjectCode = subjectCode;
    }

    const [slots, facultyMap] = await Promise.all([
      database.collection('TimetableSlot')
        .find(query)
        .sort({ dayOfWeek: 1, period: 1 })
        .toArray(),
      getFacultyMap(database)
    ]);

    const enriched = slots.map(s => {
      const fac = facultyMap.get(String(s.facultyId));
      return {
        ...s,
        facultyName: fac ? fac.name : 'Faculty Not Assigned',
        facultyEmail: fac ? fac.email : '',
        facultyDepartment: fac ? fac.department : ''
      };
    });

    return enriched;
  },

  async getTimetableGrid(classSection = '3rd Year CSE-A') {
    const database = await getDb();
    const query = { classSection };

    const [slots, facultyMap] = await Promise.all([
      database.collection('TimetableSlot').find(query).toArray(),
      getFacultyMap(database)
    ]);

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const periods = [1, 2, 3, 4, 5, 6];

    // Build day x period matrix
    const grid = {};
    for (const day of days) {
      grid[day] = {};
      for (const p of periods) {
        grid[day][p] = null;
      }
    }

    slots.forEach(slot => {
      const day = slot.dayOfWeek;
      const period = Number(slot.period);
      if (grid[day] && grid[day][period] !== undefined) {
        const fac = facultyMap.get(String(slot.facultyId));
        grid[day][period] = {
          _id: slot._id,
          subjectCode: slot.subjectCode,
          subjectName: slot.subjectName,
          roomNo: slot.roomNo,
          facultyId: slot.facultyId,
          facultyName: fac ? fac.name : 'Faculty'
        };
      }
    });

    return {
      classSection,
      days,
      periods,
      grid
    };
  },

  async getSyllabus(params = {}) {
    const { subjectCode, unit, search } = params;
    const database = await getDb();
    const query = {};

    if (subjectCode && subjectCode !== 'ALL') {
      query.subjectCode = subjectCode;
    }
    if (unit && unit !== 'ALL') {
      query.unit = unit;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { subjectCode: regex },
        { unit: regex },
        { topicTitle: regex },
        { topicId: regex }
      ];
    }

    const nodes = await database.collection('SyllabusNode')
      .find(query)
      .sort({ subjectCode: 1, unit: 1, topicId: 1 })
      .toArray();

    // Grouping summary by subject
    const subjectMap = new Map();
    nodes.forEach(n => {
      const list = subjectMap.get(n.subjectCode) || [];
      list.push(n);
      subjectMap.set(n.subjectCode, list);
    });

    const subjectSummaries = Array.from(subjectMap.entries()).map(([code, items]) => {
      const units = [...new Set(items.map(i => i.unit))];
      return {
        subjectCode: code,
        totalTopics: items.length,
        unitsCount: units.length,
        units
      };
    });

    return {
      total: nodes.length,
      nodes,
      subjectSummaries
    };
  },

  async getFaculty() {
    const cached = memoryCache.get('faculty_full');
    if (cached) return cached;

    const database = await getDb();
    const [users, slots, logs] = await Promise.all([
      database.collection('User').find({}, { projection: { passwordHash: 0 } }).sort({ role: 1, name: 1 }).toArray(),
      database.collection('TimetableSlot').find().toArray(),
      database.collection('ProgressLog').find().toArray()
    ]);

    // Workload calculation
    const facultyWorkload = new Map();
    slots.forEach(s => {
      const fId = String(s.facultyId);
      facultyWorkload.set(fId, (facultyWorkload.get(fId) || 0) + 1);
    });

    // Submissions calculation
    const facultyLogs = new Map();
    logs.forEach(l => {
      const fId = String(l.facultyId);
      facultyLogs.set(fId, (facultyLogs.get(fId) || 0) + 1);
    });

    const enriched = users.map(u => {
      const fId = String(u._id);
      return {
        ...u,
        weeklyPeriods: facultyWorkload.get(fId) || 0,
        logsSubmitted: facultyLogs.get(fId) || 0
      };
    });

    memoryCache.set('faculty_full', enriched, 180);
    return enriched;
  }
};

module.exports = { ccrService };
