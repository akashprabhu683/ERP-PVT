const https = require('https');
const fs = require('fs');
const path = require('path');

const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1v0nN7ruCRVO3YSoFccoic4BE-9APcc5a2_rU3RiPEtQ/gviz/tq?tqx=out:csv';

const DEPT_MAP = {
  CSE: { uuid: 'a0000000-0000-0000-0000-000000000001', code: '104' },
  IT: { uuid: 'a0000000-0000-0000-0000-000000000002', code: '205' },
  ECE: { uuid: 'a0000000-0000-0000-0000-000000000003', code: '106' },
  EEE: { uuid: 'a0000000-0000-0000-0000-000000000004', code: '105' },
  AIML: { uuid: 'a0000000-0000-0000-0000-000000000005', code: '243' },
  AIDS: { uuid: 'a0000000-0000-0000-0000-000000000006', code: '244' },
  'E&I': { uuid: 'a0000000-0000-0000-0000-000000000007', code: '107' },
  MECH: { uuid: 'a0000000-0000-0000-0000-000000000008', code: '114' },
  CIVIL: { uuid: 'a0000000-0000-0000-0000-000000000009', code: '103' },
  AERO: { uuid: 'a0000000-0000-0000-0000-000000000010', code: '101' },
  AERONAUTICAL: { uuid: 'a0000000-0000-0000-0000-000000000010', code: '101' },
};

function parseCSV(text) {
  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentField += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      currentRow.push(currentField.trim());
      if (currentRow.length > 0 && currentRow.some((f) => f.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((f) => f.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function resolveYear(yearRaw, regNo) {
  const yrStr = (yearRaw || '').toLowerCase();
  if (yrStr.includes('4') || yrStr.includes('iv') || yrStr.includes('final')) return 4;
  if (yrStr.includes('3') || yrStr.includes('iii') || yrStr.includes('third')) return 3;
  if (yrStr.includes('2') || yrStr.includes('ii') || yrStr.includes('second')) return 2;
  if (yrStr.includes('1') || yrStr.includes('i') || yrStr.includes('first')) return 1;

  const clean = regNo.replace(/[^0-9]/g, '');
  if (clean.length >= 6) {
    const batch = clean.substring(4, 6);
    if (batch === '23') return 4;
    if (batch === '24') return 3;
    if (batch === '25') return 2;
    if (batch === '26') return 1;
  }
  return 3;
}

function resolveDept(deptRaw, regNo) {
  const raw = (deptRaw || '').toUpperCase();
  if (raw.includes('MECH')) return DEPT_MAP.MECH.uuid;
  if (raw.includes('CIVIL')) return DEPT_MAP.CIVIL.uuid;
  if (raw.includes('AIML')) return DEPT_MAP.AIML.uuid;
  if (raw.includes('AIDS')) return DEPT_MAP.AIDS.uuid;
  if (raw.includes('IT')) return DEPT_MAP.IT.uuid;
  if (raw.includes('ECE')) return DEPT_MAP.ECE.uuid;
  if (raw.includes('EEE')) return DEPT_MAP.EEE.uuid;
  if (raw.includes('AERO')) return DEPT_MAP.AERO.uuid;
  if (raw.includes('CSE') || raw.includes('COMPUTER')) return DEPT_MAP.CSE.uuid;

  const clean = regNo.replace(/[^0-9]/g, '');
  if (clean.length >= 9) {
    const code = clean.substring(6, 9);
    for (const key of Object.keys(DEPT_MAP)) {
      if (DEPT_MAP[key].code === code) return DEPT_MAP[key].uuid;
    }
  }
  return DEPT_MAP.CSE.uuid;
}

function escapeSql(str) {
  if (!str) return "''";
  return `'${str.replace(/'/g, "''")}'`;
}

https.get(SHEET_URL, (res) => {
  let data = '';
  res.on('data', (chunk) => (data += chunk));
  res.on('end', () => {
    const rows = parseCSV(data);
    if (rows.length < 2) {
      console.error('No rows found');
      return;
    }

    const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
    let emailIdx = headers.findIndex((h) => h.includes('email') || h.includes('mail'));
    let deptIdx = headers.findIndex((h) => h.includes('dept') || h.includes('branch'));
    let secIdx = headers.findIndex((h) => h.includes('sec'));
    let regNoIdx = headers.findIndex((h) => h.includes('reg') || h.includes('roll'));
    let nameIdx = headers.findIndex((h) => h.includes('name') && !h.includes('parent'));
    let parentPhoneIdx = headers.findIndex((h) => h.includes('parent'));
    let studentPhoneIdx = headers.findIndex((h) => h.includes('studentphone') || h.includes('studentmob'));
    let addressIdx = headers.findIndex((h) => h.includes('address'));
    let yearIdx = headers.findIndex((h) => h.includes('year') || h.includes('batch'));

    if (emailIdx === -1) emailIdx = 1;
    if (deptIdx === -1) deptIdx = 2;
    if (secIdx === -1) secIdx = 3;
    if (regNoIdx === -1) regNoIdx = 4;
    if (nameIdx === -1) nameIdx = 5;
    if (parentPhoneIdx === -1) parentPhoneIdx = 6;
    if (addressIdx === -1) addressIdx = 7;
    if (studentPhoneIdx === -1) studentPhoneIdx = 8;
    if (yearIdx === -1) yearIdx = 9;

    const seenReg = new Set();
    const insertValues = [];

    rows.slice(1).forEach((row) => {
      const regNo = (row[regNoIdx] || '').trim();
      const name = (row[nameIdx] || '').trim();
      const email = (row[emailIdx] || '').trim();
      const deptRaw = (row[deptIdx] || '').trim();
      const secRaw = (row[secIdx] || 'A').toUpperCase().replace(/SECTION/i, '').trim();
      const sec = secRaw.charAt(0) || 'A';
      const pPhone = (row[parentPhoneIdx] || '').trim();
      const sPhone = (row[studentPhoneIdx] || '').trim();
      const address = (row[addressIdx] || '').trim();
      const yearRaw = (row[yearIdx] || '').trim();

      if (!name || !regNo) return;
      if (seenReg.has(regNo)) return;
      seenReg.add(regNo);

      const year = resolveYear(yearRaw, regNo);
      const deptUuid = resolveDept(deptRaw, regNo);
      const phone = sPhone || pPhone;

      insertValues.push(
        `  (${escapeSql(regNo)}, ${escapeSql(name)}, '${deptUuid}', ${year}, ${escapeSql(sec)}, ${escapeSql(email)}, ${escapeSql(phone)}, ${escapeSql(pPhone)}, ${escapeSql(address)})`
      );
    });

    const sqlContent = `-- Auto-generated from linked Google Sheet: ${seenReg.size} students
INSERT INTO students (reg_no, full_name, department_id, year, section, email, phone, parent_phone, address)
VALUES
${insertValues.join(',\n')}
ON CONFLICT (reg_no) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  department_id = EXCLUDED.department_id,
  year = EXCLUDED.year,
  section = EXCLUDED.section,
  email = EXCLUDED.email,
  phone = EXCLUDED.phone,
  parent_phone = EXCLUDED.parent_phone,
  address = EXCLUDED.address;
`;

    const outPath = path.join(__dirname, '..', 'supabase', 'seed_students_from_sheet.sql');
    fs.writeFileSync(outPath, sqlContent, 'utf-8');
    console.log(`Generated ${seenReg.size} real students in ${outPath}`);
  });
}).on('error', (e) => {
  console.error('Fetch error:', e);
});
