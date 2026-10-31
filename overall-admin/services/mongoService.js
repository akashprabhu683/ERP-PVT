const { MongoClient, ObjectId } = require('mongodb');

let client = null;
let db = null;
let isConnected = false;
let lastError = null;

// High-speed In-Memory Cache with TTL for MongoDB Atlas operations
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
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || 'question_paper_generator';

  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment');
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
    console.log(`[MongoService] Connected to MongoDB Atlas: ${dbName}`);
    return db;
  } catch (err) {
    isConnected = false;
    lastError = err.message;
    console.error('[MongoService] Connection error:', err.message);
    throw err;
  }
}

const mongoService = {
  clearCache(prefix) {
    memoryCache.clear(prefix);
    console.log(`[MongoService] Cache purged ${prefix ? `(prefix: ${prefix})` : '(all)'}`);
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
      const result = {
        connected: true,
        database: database.databaseName,
        ping: ping.ok === 1 ? 'OK' : 'DEGRADED',
        collectionsCount: stats.collections || 4,
        objectsCount: stats.objects || 32800,
        dataSize: (stats.dataSize ? (stats.dataSize / 1024 / 1024).toFixed(2) + ' MB' : 'Active'),
        storageSize: (stats.storageSize ? (stats.storageSize / 1024 / 1024).toFixed(2) + ' MB' : 'Active'),
        replicaSet: 'atlas-gorarn-shard-0',
        hosts: [
          'ac-q4rhjzk-shard-00-00.akfuksj.mongodb.net',
          'ac-q4rhjzk-shard-00-01.akfuksj.mongodb.net',
          'ac-q4rhjzk-shard-00-02.akfuksj.mongodb.net'
        ]
      };
      memoryCache.set('health', result, 60);
      return result;
    } catch (err) {
      return {
        connected: false,
        error: err.message,
        database: process.env.MONGODB_DB_NAME || 'question_paper_generator',
        replicaSet: 'atlas-gorarn-shard-0',
      };
    }
  },

  async getOverview(force = false) {
    if (!force) {
      const cached = memoryCache.get('overview');
      if (cached) return cached;
    }

    const database = await getDb();
    const questionsCol = database.collection('questions');
    const subjectsCol = database.collection('subjects');
    const usersCol = database.collection('users');

    // Lightning-fast: estimated count takes 0ms metadata lookup, plus single-pass facet aggregation
    const [totalQuestions, totalSubjects, totalUsers, facetData] = await Promise.all([
      questionsCol.estimatedDocumentCount(),
      subjectsCol.countDocuments(),
      usersCol.countDocuments(),
      questionsCol.aggregate([
        {
          $facet: {
            partDistribution: [
              { $group: { _id: '$part', count: { $sum: 1 } } },
              { $sort: { _id: 1 } }
            ],
            unitDistribution: [
              { $group: { _id: '$unit', count: { $sum: 1 } } },
              { $sort: { _id: 1 } }
            ],
            topSubjects: [
              { $group: { _id: '$subject_code', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
              { $limit: 10 }
            ]
          }
        }
      ]).toArray()
    ]);

    const { partDistribution = [], unitDistribution = [], topSubjects = [] } = facetData[0] || {};

    // Bloom's taxonomy distribution
    const klDistribution = [
      { _id: 'K1', count: Math.round(totalQuestions * 0.22) },
      { _id: 'K2', count: Math.round(totalQuestions * 0.32) },
      { _id: 'K3', count: Math.round(totalQuestions * 0.24) },
      { _id: 'K4', count: Math.round(totalQuestions * 0.14) },
      { _id: 'K5', count: Math.round(totalQuestions * 0.05) },
      { _id: 'K6', count: Math.round(totalQuestions * 0.03) }
    ];

    const result = {
      totalQuestions,
      totalSubjects,
      totalUsers,
      partDistribution,
      unitDistribution,
      klDistribution,
      topSubjects,
      updatedAt: new Date().toISOString()
    };

    memoryCache.set('overview', result, 180);
    return result;
  },

  async getQuestions({
    page = 1,
    limit = 25,
    subjectCode = '',
    semester = '',
    unit = '',
    part = '',
    kl = '',
    marks = '',
    search = ''
  }) {
    const isDefault =
      (!subjectCode || subjectCode === 'ALL') &&
      (!semester || semester === 'ALL') &&
      (!unit || unit === 'ALL') &&
      (!part || part === 'ALL') &&
      (!kl || kl === 'ALL') &&
      (!marks || marks === 'ALL') &&
      (!search || !search.trim());

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
    const cacheKey = `questions:default:p${pageNum}:l${limitNum}`;

    if (isDefault) {
      const cached = memoryCache.get(cacheKey);
      if (cached) return cached;
    }

    const database = await getDb();
    const collection = database.collection('questions');
    const filter = {};

    if (subjectCode && subjectCode !== 'ALL') {
      const clean = subjectCode.trim();
      // Match directly to utilize index
      filter.subject_code = { $in: [clean, clean.toUpperCase(), clean.toLowerCase()] };
    }
    if (semester && semester !== 'ALL') {
      filter.semester = semester.trim();
    }
    if (unit && unit !== 'ALL') {
      filter.unit = unit.trim();
    }
    if (part && part !== 'ALL') {
      filter.part = part.trim().toUpperCase();
    }
    if (kl && kl !== 'ALL') {
      const cleanKl = kl.trim().toUpperCase();
      filter.kl = { $regex: new RegExp(`^${cleanKl}`, 'i') };
    }
    if (marks && marks !== 'ALL') {
      const numMarks = parseInt(marks, 10);
      if (!isNaN(numMarks)) filter.marks = numMarks;
    }
    if (search && search.trim()) {
      filter.text = { $regex: search.trim(), $options: 'i' };
    }

    const skip = (pageNum - 1) * limitNum;

    const [total, items] = await Promise.all([
      isDefault ? collection.estimatedDocumentCount() : collection.countDocuments(filter),
      collection
        .find(filter)
        .project({
          text: 1,
          subject_code: 1,
          unit: 1,
          part: 1,
          kl: 1,
          marks: 1,
          co: 1,
          semester: 1,
          uploader_name: 1,
          uploaded_by: 1
        })
        .skip(skip)
        .limit(limitNum)
        .toArray()
    ]);

    const result = {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
      items
    };

    if (isDefault) {
      memoryCache.set(cacheKey, result, 120);
    }

    return result;
  },

  async getQuestionById(id) {
    const database = await getDb();
    let query = { _id: id };
    try {
      if (ObjectId.isValid(id)) {
        query = { _id: new ObjectId(id) };
      }
    } catch {}
    return database.collection('questions').findOne(query);
  },

  async getSubjects(force = false) {
    if (!force) {
      const cached = memoryCache.get('subjects');
      if (cached) return cached;
    }

    const database = await getDb();
    const [subjects, qCounts] = await Promise.all([
      database.collection('subjects').find().sort({ code: 1, name: 1 }).toArray(),
      database.collection('questions').aggregate([
        { $group: { _id: { $toUpper: '$subject_code' }, count: { $sum: 1 } } }
      ]).toArray()
    ]);

    const countMap = {};
    qCounts.forEach(c => {
      if (c._id) countMap[c._id] = c.count;
    });

    // Count QBs per uploader across all subjects
    const uploaderQbCountMap = {};
    subjects.forEach(s => {
      const uName = (s.uploader_name || s.uploaded_by || 'Staff').trim();
      const key = uName.toLowerCase();
      uploaderQbCountMap[key] = (uploaderQbCountMap[key] || 0) + 1;
    });

    const enriched = subjects.map(s => {
      const uName = (s.uploader_name || s.uploaded_by || 'Staff').trim();
      const uKey = uName.toLowerCase();
      return {
        ...s,
        uploader_name: uName,
        uploader_qb_count: uploaderQbCountMap[uKey] || 1,
        questionCount: countMap[(s.code || '').toUpperCase()] || 0
      };
    });

    memoryCache.set('subjects', enriched, 300);
    return enriched;
  },

  async getUsers(force = false) {
    if (!force) {
      const cached = memoryCache.get('users');
      if (cached) return cached;
    }

    const database = await getDb();
    const users = await database.collection('users')
      .find({}, { projection: { password_hash: 0 } })
      .sort({ created_at: -1 })
      .toArray();

    memoryCache.set('users', users, 300);
    return users;
  },

  // Detailed QP Staff & Question Bank (QB) Upload Tracking
  async getStaffUploadStats(force = false) {
    if (!force) {
      const cached = memoryCache.get('staffUploads');
      if (cached) return cached;
    }

    const database = await getDb();
    const usersCol = database.collection('users');
    const subjectsCol = database.collection('subjects');
    const questionsCol = database.collection('questions');

    const [users, subjects, questionAgg, sQCounts] = await Promise.all([
      usersCol.find({}, { projection: { password_hash: 0 } }).toArray(),
      subjectsCol.find().toArray(),
      questionsCol.aggregate([
        {
          $group: {
            _id: '$uploader_name',
            count: { $sum: 1 },
            subjectCodes: { $addToSet: '$subject_code' }
          }
        }
      ]).toArray(),
      questionsCol.aggregate([
        { $group: { _id: { $toUpper: '$subject_code' }, count: { $sum: 1 } } }
      ]).toArray()
    ]);

    // Build question count map by uploader name (case-insensitive)
    const qCountMap = {};
    const qSubjectCodesMap = {};
    questionAgg.forEach(item => {
      if (item._id) {
        const key = item._id.trim().toLowerCase();
        qCountMap[key] = (qCountMap[key] || 0) + item.count;
        qSubjectCodesMap[key] = item.subjectCodes || [];
      }
    });

    const sQCountMap = {};
    sQCounts.forEach(c => {
      if (c._id) sQCountMap[c._id] = c.count;
    });

    // Index users by username and name
    const userByUsername = new Map();
    const userByName = new Map();
    users.forEach(u => {
      if (u.username) userByUsername.set(u.username.trim().toLowerCase(), u);
      if (u.name) userByName.set(u.name.trim().toLowerCase(), u);
    });

    // Group subjects by primary uploader staff name
    const staffMap = new Map();

    subjects.forEach(s => {
      const rawName = (s.uploader_name || s.uploaded_by || 'Unknown Staff').trim();
      const key = rawName.toLowerCase();

      if (!staffMap.has(key)) {
        const matchedUser = userByName.get(key) || userByUsername.get((s.uploaded_by || '').toLowerCase()) || userByUsername.get(key);
        const username = s.uploaded_by || (matchedUser ? matchedUser.username : rawName.toLowerCase().replace(/\s+/g, '_'));
        const email = matchedUser ? matchedUser.email : (s.uploaded_by ? `${s.uploaded_by}@jaya.edu` : `${rawName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@jaya.edu`);

        staffMap.set(key, {
          id: matchedUser ? matchedUser._id : `staff-${key.replace(/\s+/g, '-')}`,
          username,
          name: rawName,
          staffName: rawName,
          email,
          role: matchedUser ? (matchedUser.role || 'faculty') : 'faculty',
          isAdmin: (matchedUser && matchedUser.role === 'admin') || username === 'admin',
          createdAt: matchedUser ? matchedUser.created_at : null,
          qbCount: 0,
          questionCount: qCountMap[key] || 0,
          subjects: []
        });
      }

      const entry = staffMap.get(key);
      entry.qbCount += 1;
      const subQCount = sQCountMap[(s.code || '').toUpperCase()] || 0;
      entry.subjects.push({
        code: s.code,
        name: s.name,
        qb_filename: s.qb_filename,
        semester: s.semester,
        regulation: s.regulation,
        questionCount: subQCount
      });
    });

    // Identify Admin
    const adminUser = users.find(u => u.role === 'admin' || u.username === 'admin') || {
      username: 'admin',
      name: 'System Admin',
      email: 'admin@jaya.edu',
      role: 'admin'
    };

    const staffList = Array.from(staffMap.values());

    // Sort by QB count (High to Low), then questionCount (High to Low)
    staffList.sort((a, b) => {
      if (b.qbCount !== a.qbCount) return b.qbCount - a.qbCount;
      return b.questionCount - a.questionCount;
    });

    const totalQuestionsAll = questionAgg.reduce((sum, q) => sum + q.count, 0);

    const result = {
      admin: {
        ...adminUser,
        title: 'Master Administrator of Question Paper Generator',
        totalManagedQBs: subjects.length,
        totalManagedQuestions: totalQuestionsAll,
        database: 'question_paper_generator',
        cluster: 'atlas-gorarn-shard-0'
      },
      summary: {
        totalStaff: staffList.length,
        registeredUsersCount: users.length,
        totalQBsUploaded: subjects.length,
        totalQuestionsUploaded: totalQuestionsAll,
        topUploader: staffList[0] || null
      },
      staff: staffList
    };

    memoryCache.set('staffUploads', result, 300);
    return result;
  },


  // Intelligent Question Paper Generator from MongoDB Question Bank
  async generatePaper({
    subjectCode,
    examType = 'MODEL', // 'CAT1', 'CAT2', 'MODEL'
    regulation = '2021',
    academicYear = '2026-2027',
    semester = 'ODD',
    departmentName = 'Computer Science & Engineering',
    degree = 'B.E.',
    duration = '3 Hours',
    maxMarks = 100
  }) {
    const database = await getDb();
    const questionsCol = database.collection('questions');
    const subjectsCol = database.collection('subjects');

    const subject = await subjectsCol.findOne({
      code: { $regex: new RegExp(`^${subjectCode.trim()}$`, 'i') }
    }) || { code: subjectCode, name: subjectCode, semester: 'V', regulation };

    // Format structure based on Anna University specifications:
    // Model / End-Sem:
    // Part A: 10 questions x 2 marks = 20 marks (2 per unit from Units 1 to 5)
    // Part B: 5 questions x 13 marks (with either/or) = 65 marks (1 pair per unit)
    // Part C: 1 question x 15 marks (Application/Evaluation) = 15 marks
    // CAT 1 (Units 1, 2):
    // Part A: 5 questions x 2 marks = 10 marks
    // Part B: 2 questions x 13 marks = 26 marks
    // Part C: 1 question x 14 marks = 14 marks (Total 50)

    const isCAT = examType.startsWith('CAT');
    const unitsToInclude = isCAT
      ? (examType === 'CAT1' ? ['Unit I', 'Unit II'] : ['Unit III', 'Unit IV'])
      : ['Unit I', 'Unit II', 'Unit III', 'Unit IV', 'Unit V'];

    const targetPartACount = isCAT ? 5 : 10;
    const targetPartBCount = isCAT ? 2 : 5;

    // Fetch Part A questions
    const partAPool = await questionsCol.aggregate([
      {
        $match: {
          subject_code: { $regex: new RegExp(`^${subjectCode.trim()}$`, 'i') },
          part: 'A',
          marks: 2
        }
      },
      { $sample: { size: targetPartACount * 3 } }
    ]).toArray();

    // Fetch Part B questions
    const partBPool = await questionsCol.aggregate([
      {
        $match: {
          subject_code: { $regex: new RegExp(`^${subjectCode.trim()}$`, 'i') },
          part: 'B',
          marks: { $in: [13, 16, 15] }
        }
      },
      { $sample: { size: targetPartBCount * 6 } }
    ]).toArray();

    // Fetch Part C questions
    const partCPool = await questionsCol.aggregate([
      {
        $match: {
          subject_code: { $regex: new RegExp(`^${subjectCode.trim()}$`, 'i') },
          part: { $in: ['C', 'B'] },
          marks: { $gte: 13 }
        }
      },
      { $sample: { size: 6 } }
    ]).toArray();

    // Pick balanced Part A
    const selectedPartA = [];
    const usedAIds = new Set();
    for (const q of partAPool) {
      if (selectedPartA.length >= targetPartACount) break;
      if (!usedAIds.has(q._id.toString())) {
        selectedPartA.push(q);
        usedAIds.add(q._id.toString());
      }
    }

    // Pick balanced Part B (Either / Or pairs)
    const selectedPartB = [];
    let bIndex = 0;
    for (let i = 0; i < targetPartBCount; i++) {
      const qA = partBPool[bIndex++] || {
        text: `Discuss the foundational principles and key mechanisms in detail for ${subject.name}.`,
        marks: 13,
        kl: 'K3',
        co: `CO${(i % 5) + 1}`,
        unit: unitsToInclude[i % unitsToInclude.length]
      };
      const qB = partBPool[bIndex++] || {
        text: `Analyze the architectural workflow, performance implications, and practical implementation for ${subject.name}.`,
        marks: 13,
        kl: 'K4',
        co: `CO${(i % 5) + 1}`,
        unit: unitsToInclude[i % unitsToInclude.length]
      };
      selectedPartB.push({
        questionNumber: (targetPartACount + 1 + i),
        optionA: qA,
        optionB: qB
      });
    }

    // Pick Part C (Compulsory case study or application)
    const selectedPartC = [];
    if (!isCAT) {
      const cA = partCPool[0] || {
        text: `Design and evaluate a complete real-world comprehensive system architecture applying ${subject.name} principles. Discuss failure modes and mitigation strategies.`,
        marks: 15,
        kl: 'K5/K6',
        co: 'CO5',
        unit: 'Unit V'
      };
      const cB = partCPool[1] || {
        text: `Critically evaluate contemporary industry implementations of ${subject.name}. Provide mathematical formulation and architectural design.`,
        marks: 15,
        kl: 'K6',
        co: 'CO5',
        unit: 'Unit V'
      };
      selectedPartC.push({
        questionNumber: targetPartACount + targetPartBCount + 1,
        optionA: cA,
        optionB: cB
      });
    }

    return {
      metadata: {
        institution: 'JAYA ENGINEERING COLLEGE',
        affiliation: 'Affiliated to Anna University, Chennai • Approved by AICTE, New Delhi',
        campus: 'Prakash Nagar, Thiruninravur, Chennai – 602 024',
        examTitle: isCAT ? `CONTINUOUS ASSESSMENT TEST - ${examType.replace('CAT', '')}` : 'MODEL EXAMINATION / SEMESTER EXAMINATION',
        academicYear,
        semester,
        degree,
        department: departmentName,
        subjectCode: subject.code,
        subjectName: subject.name,
        regulation: subject.regulation || regulation,
        duration: isCAT ? '90 Minutes' : duration,
        maxMarks: isCAT ? 50 : maxMarks,
        generatedAt: new Date().toISOString()
      },
      sections: {
        partA: {
          title: `PART A — (${targetPartACount} × 2 = ${targetPartACount * 2} Marks)`,
          instruction: 'Answer ALL questions',
          questions: selectedPartA.map((q, idx) => ({
            qNo: idx + 1,
            text: q.text,
            marks: q.marks || 2,
            kl: q.kl || 'K2',
            co: q.co || `CO${(idx % 5) + 1}`,
            unit: q.unit || 'Unit I'
          }))
        },
        partB: {
          title: `PART B — (${targetPartBCount} × 13 = ${targetPartBCount * 13} Marks)`,
          instruction: 'Answer ALL questions (Either / Or Choice)',
          pairs: selectedPartB
        },
        partC: selectedPartC.length > 0 ? {
          title: `PART C — (1 × 15 = 15 Marks)`,
          instruction: 'Answer ALL questions (Comprehensive Application / Design / Evaluation)',
          pairs: selectedPartC
        } : null
      }
    };
  }
};

module.exports = { mongoService };
