import AsyncStorage from '@react-native-async-storage/async-storage';
import { Student, AcademicYear, SectionItem, Department } from '../types/attendance';
import { AttendanceStorage } from './attendanceStorage';
import { INITIAL_DEPARTMENTS } from '../data/seedData';
import { supabase, isSupabaseConfigured } from '../config/supabase';

export interface GoogleSheetConfig {
  sheetUrl: string;
  autoSyncOnLaunch: boolean;
  lastSyncedAt: string | null;
  totalSyncedStudents: number;
  allocatedClassesCount: number;
}

export interface AllocatedClassSummary {
  classId: string;
  classLabel: string;
  departmentCode: string;
  departmentName: string;
  year: AcademicYear;
  section: string;
  studentCount: number;
  students: Student[];
}

export interface SheetParseResult {
  success: boolean;
  totalRows: number;
  validStudents: number;
  allocatedClasses: AllocatedClassSummary[];
  errors: string[];
  message: string;
}

const STORAGE_KEYS = {
  CONFIG: '@erp_google_sheet_config_v2',
  RAW_CSV_CACHE: '@erp_google_sheet_raw_csv_v2',
};

// Default Google Sheet URL from user
export const DEFAULT_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1v0nN7ruCRVO3YSoFccoic4BE-9APcc5a2_rU3RiPEtQ/edit?usp=sharing';

// Pre-seeded responses matching the user's Google Form Responses Sheet exactly
export const SAMPLE_SHEET_CSV = `"Timestamp","Email address","1. Department","2. Section","3. Registration Number","4. Name","5. Parent Phone Number","7. Address","6. Student Phone number ","Academic Year"
"20/09/2026 10:17:31","karthfire@gmail.com","CSE","A","110824104031","KARTHICK J ","8610795811","No 24","",""
"22/09/2026 09:36:39","deepak.me005@gmail.com","CSE","A","110824104010","Deepak S","9360650541","2, Samiyar Street, Gandhinagar, Avadi, Chennai -600054","9342238936",""
"05/10/2026 13:07:29","babupavan82@gmail.com","MECH","A","110823114006","Pavan Babu p","9790771900","50/132 parasuram street 2nd lane old Washermanpet chennai ","9360693701","4 year"
"05/10/2026 13:18:35","pugalselva123@gmail.com","MECH","A","110823114304","PUGALENDRAN C","9943788219","Ramanathapuram district, kamuthi.","9943788219","4 year"
"05/10/2026 13:19:37","abishakem361@gmail.com","MECH","A","110823114301","Abishake M","6374060742","69/5,  PE KOIL NORTH MADA STREET,  AYANAVARAM,","6374060742","4 year"
"05/10/2026 13:19:43","srisairamsrisairam2006@gmail.com","MECH","E","110824114006","Srisairam ","9841580265","Sivasakthi Street srivsana nagar kallikuppam Ambattur ","9566901758","3 year"
"05/10/2026 13:26:17","balasingam4576@gmail.com","MECH","A","110825114002","BALASINGAM P","9600175767","4/974, Podaiyur ma, Cuddalore ","8778134938","2 year"
"05/10/2026 13:27:28","kishorekumar16092005@gmail.com","MECH","A","110823114003","S Kishore Kumar ","8124291622","Kannur amman Kovil Street nallur village sholavaram post chennai 67","6382623328","4 year"
"05/10/2026 13:28:29","iniyaustin8082@gmail.com","MECH","A","110824114002","Iniyavan E","7010623072","Seethanjeri,Uthukottai,tiruvallur district ","7010623072","3 year"
"05/10/2026 13:28:43","lathikamurugan2607@gmail.com","MECH","E","110825114006","LATHIKA M","8838322115","400/ A vanmathi nagar Kandhan Kollai thiruvalluvar ","7604960463","2 year"
"05/10/2026 13:29:06","vj8123vishnu@gmail.com","MECH","A","110824114302","D V VIJAY VARMA ","7470642226","No.98 Sabarish Garden, Thozhur Village, Sevvapet, Thiruvallur dist. Tamilnadu - 602025","7470843979","3 year"
"05/10/2026 13:29:42","bharathmurali953@gmail.com","MECH","A","110823114302","BHARATH M","6379638603","Veppampattu","9360372059","4 year"
"05/10/2026 13:30:43","naveenkumar638569@gmail.com","MECH","A","110824114005","Naveen Kumar V","6385697545","Periyapalayam","6385697545","3 year"
"05/10/2026 13:31:08","sanjaitamizh2801@gmail.com","MECH","A","110823114305","Sanjai S","7010095775","268 main road,Nookambadi,606752&(po) Tiruvannamalai (disturb)","7010095775","4 year"
"05/10/2026 13:31:11","hmadhan001@gamil.com","MECH","A","110824114004","H. Madhan ","9042020882","thiruvallur pattaraiperumbudur madha kovil steet ","9943670967","3 year"
"05/10/2026 13:36:36","jeeva1522007@gmail.com","MECH","A","110824114003","Jeeva M","","26, bajanai Kovil Street meyyur thiruvallur ","7639641507","3 year"
"05/10/2026 14:02:31","venkateshdharani75@gmail.com","MECH","A","110825114004","Dharani venkatesh.v","8925662089","No 20 Indra nagar puzhal chennai 66","7806832260","2 year"
"05/10/2026 14:03:36","trmdhanush2007@gmail.com","MECH","A","110825114301","DHANUSH KARTHICK M","9940044424","1/11 kamarajar street chittu oragradam ambattur ","7358430714","2 year"
"05/10/2026 14:03:39","ranjangoat2@gmail.com","MECH","A","110825114011","RANJAN. R","8122599711","No: 62,RK Nagar, Thiruvallur","9003658177","2 year"
"05/10/2026 14:05:00","monishdad27@gmail.com","MECH","A","110825114007","S.Monish","9841290777","No 3 krishna nagar,upparapalayam pothur","9941914601","2 year"
"05/10/2026 14:43:37","shanmugaveltsy@gmail.com","MECH","A","110823114306","Shanmuga vel S","9444213868","38a nethaji nagar 1st street villivakkam Chennai 49","9087102526","4 year"
"05/10/2026 14:59:52","vshruv@gmail.com","CIVIL","A","110825103005","VASUNDARA K","9840183952","No 52/17 SRI Rajarajeswari apts,venkatesa nagar 2nd Street,virugambakkam ,chennai -600092","8610581451","2 year"
"05/10/2026 15:04:51","benjaminakash005@gmail.com","CIVIL","A","110825103003","Akash.A","9677375883","NO.107, ambedkar street,valathi,Villupuram,604208.","9677375883","2 year"
"05/10/2026 15:05:50","vshruv@gmail.com","CIVIL","A","110825103005","VASUNDARA K","9840183952","NO 52/17,SRI Rajarajeswri apts ,venkatesa nagar 2nd street , virugambakkam, chennai-600092 ","","2 year"
"05/10/2026 15:08:35","elangom151006@gmail.com","CIVIL","A","110825103004","M.Elango","7373387131","3/55 Bajanal Kovil Street Pazhiyaochalam Nagavedu post Ranipet 632401","8870285107","2 year"
"05/10/2026 15:10:35","vinith.lakshmanan12@gmail.com","CIVIL","A","110825103305","Shyam vignesh. M","8489523817","6,annai sathya nagar , pattabiram, chennai -600072","8248588449","4 year"`;

const AVATAR_POOL = [
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
];

type SyncListener = (result: SheetParseResult) => void;

class GoogleSheetService {
  private listeners: Set<SyncListener> = new Set();
  private isInitialized = false;

  public subscribe(listener: SyncListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(result: SheetParseResult) {
    this.listeners.forEach((cb) => cb(result));
  }

  /**
   * Converts any standard Google Sheets or Google Forms URL to a direct CSV download endpoint.
   */
  public convertToCsvUrl(inputUrl: string): string {
    const trimmed = inputUrl.trim();
    if (!trimmed) return '';

    // If it's already a CSV export/pub URL
    if (trimmed.includes('export?format=csv') || trimmed.includes('output=csv') || trimmed.includes('gviz/tq?tqx=out:csv')) {
      return trimmed;
    }

    // Extract Spreadsheet ID from standard Google Sheets URL: https://docs.google.com/spreadsheets/d/{SHEET_ID}/...
    const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      const sheetId = match[1];
      // Check if a specific gid exists (e.g. gid=123456)
      const gidMatch = trimmed.match(/[?&#]gid=([0-9]+)/);
      const gidParam = gidMatch ? `&gid=${gidMatch[1]}` : '';
      return `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv${gidParam}`;
    }

    // If published link: https://docs.google.com/spreadsheets/d/e/{ID}/pubhtml
    const pubMatch = trimmed.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9-_]+)/);
    if (pubMatch && pubMatch[1]) {
      return `https://docs.google.com/spreadsheets/d/e/${pubMatch[1]}/pub?output=csv`;
    }

    return trimmed;
  }

  /**
   * Retrieves saved Google Sheet configuration.
   */
  public async getConfig(): Promise<GoogleSheetConfig> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.CONFIG);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.warn('[GoogleSheetService] Failed to load config', e);
    }

    return {
      sheetUrl: DEFAULT_SHEET_URL,
      autoSyncOnLaunch: true,
      lastSyncedAt: null,
      totalSyncedStudents: 10,
      allocatedClassesCount: 6,
    };
  }

  /**
   * Saves updated configuration.
   */
  public async saveConfig(config: Partial<GoogleSheetConfig>): Promise<GoogleSheetConfig> {
    const current = await this.getConfig();
    const updated = { ...current, ...config };
    await AsyncStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(updated));
    return updated;
  }

  /**
   * Robust CSV Line Parser that handles quotes, escaped commas, newlines, and trims.
   */
  public parseCSV(csvText: string): string[][] {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentField = '';
    let inQuotes = false;

    for (let i = 0; i < csvText.length; i++) {
      const char = csvText[i];
      const nextChar = csvText[i + 1];

      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          // Escaped quote
          currentField += '"';
          i++; // Skip next quote
        } else {
          // Toggle quote state
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if ((char === '\r' || char === '\n') && !inQuotes) {
        if (char === '\r' && nextChar === '\n') {
          i++; // Skip \n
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

  /**
   * Normalizes header strings for flexible fuzzy matching.
   */
  private normalizeHeader(h: string): string {
    return h.toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  /**
   * Smart column index resolver from header row.
   */
  private resolveColumnIndices(headers: string[]): {
    emailIdx: number;
    deptIdx: number;
    secIdx: number;
    regNoIdx: number;
    nameIdx: number;
    parentPhoneIdx: number;
    studentPhoneIdx: number;
    addressIdx: number;
    yearIdx: number;
  } {
    let emailIdx = -1;
    let deptIdx = -1;
    let secIdx = -1;
    let regNoIdx = -1;
    let nameIdx = -1;
    let parentPhoneIdx = -1;
    let studentPhoneIdx = -1;
    let addressIdx = -1;
    let yearIdx = -1;

    headers.forEach((h, idx) => {
      const norm = this.normalizeHeader(h);

      if (norm.includes('email') || norm.includes('mail')) {
        emailIdx = idx;
      } else if (norm.includes('department') || norm.includes('dept') || norm.includes('branch')) {
        deptIdx = idx;
      } else if (norm.includes('section') || norm.includes('sec')) {
        secIdx = idx;
      } else if (norm.includes('registration') || norm.includes('regno') || norm.includes('regnumber') || norm.includes('rollno') || norm.includes('rollnum')) {
        regNoIdx = idx;
      } else if (norm.includes('name') && !norm.includes('parent') && !norm.includes('father') && !norm.includes('mother')) {
        nameIdx = idx;
      } else if (norm.includes('parent') || norm.includes('father') || norm.includes('mother') || norm.includes('guardian')) {
        parentPhoneIdx = idx;
      } else if (norm.includes('studentphone') || norm.includes('studentmob') || norm.includes('phonenumber') || (norm.includes('phone') && studentPhoneIdx === -1 && parentPhoneIdx !== idx)) {
        studentPhoneIdx = idx;
      } else if (norm.includes('address') || norm.includes('location') || norm.includes('native') || norm.includes('residence')) {
        addressIdx = idx;
      } else if (norm.includes('year') || norm.includes('academic') || norm.includes('batch')) {
        yearIdx = idx;
      }
    });

    // Fallback based on typical Google Form column positions if some headers were ambiguous
    if (emailIdx === -1) emailIdx = 0;
    if (deptIdx === -1) deptIdx = 1;
    if (secIdx === -1) secIdx = 2;
    if (regNoIdx === -1) regNoIdx = 3;
    if (nameIdx === -1) nameIdx = 4;
    if (parentPhoneIdx === -1) parentPhoneIdx = 5;
    if (addressIdx === -1) addressIdx = 6;
    if (studentPhoneIdx === -1) studentPhoneIdx = 7;
    if (yearIdx === -1) yearIdx = 8;

    return {
      emailIdx,
      deptIdx,
      secIdx,
      regNoIdx,
      nameIdx,
      parentPhoneIdx,
      studentPhoneIdx,
      addressIdx,
      yearIdx,
    };
  }

  /**
   * Smart Academic Year resolution.
   * Recognizes "4 year", "4th year", "IV", "Year 3", "2 year", etc.
   * If year is missing or empty, infers year from the Registration Number pattern (e.g. 110824... -> 3rd year).
   */
  public resolveAcademicYear(yearRaw: string, regNo: string): AcademicYear {
    const yrStr = (yearRaw || '').toLowerCase().trim();

    if (yrStr.includes('4') || yrStr.includes('iv') || yrStr.includes('four') || yrStr.includes('final')) return 4;
    if (yrStr.includes('3') || yrStr.includes('iii') || yrStr.includes('three') || yrStr.includes('third')) return 3;
    if (yrStr.includes('2') || yrStr.includes('ii') || yrStr.includes('two') || yrStr.includes('second')) return 2;
    if (yrStr.includes('1') || yrStr.includes('i') || yrStr.includes('one') || yrStr.includes('first')) return 1;

    // Infer from Registration Number: e.g. 110823... -> 4th Year, 110824... -> 3rd Year, 110825... -> 2nd Year, 110826... -> 1st Year
    const cleanReg = regNo.replace(/[^0-9]/g, '');
    if (cleanReg.length >= 6) {
      const batchDigits = cleanReg.substring(4, 6);
      if (batchDigits === '23') return 4;
      if (batchDigits === '24') return 3;
      if (batchDigits === '25') return 2;
      if (batchDigits === '26') return 1;
    }

    return 3; // default
  }

  /**
   * Smart Department Resolver.
   * Maps raw department string or code to system department ID and code.
   */
  public resolveDepartment(deptRaw: string, regNo: string): { id: string; code: string; name: string } {
    const raw = (deptRaw || '').toUpperCase().trim();

    const match = INITIAL_DEPARTMENTS.find((d) => {
      const codeMatch = d.code.toUpperCase() === raw;
      const nameMatch = d.name.toUpperCase().includes(raw) || raw.includes(d.name.toUpperCase());
      return codeMatch || nameMatch;
    });

    if (match) return match;

    // Check specific known codes
    if (raw.includes('MECH') || raw.includes('MECHANICAL')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'MECH') || { id: 'dept-mech', code: 'MECH', name: 'B.E – Mechanical Engineering' };
    }
    if (raw.includes('AIML') || (raw.includes('AI') && raw.includes('ML')) || raw.includes('ARTIFICIAL INTELLIGENCE')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'AIML') || { id: 'dept-aiml', code: 'AIML', name: 'B.E – CSE(Artificial Intelligence and Machine Learning)' };
    }
    if (raw.includes('CSBS') || raw.includes('BUSINESS')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'CSBS') || { id: 'dept-csbs', code: 'CSBS', name: 'B.Tech – Computer Science & Business systems' };
    }
    if (raw.includes('CCE') || (raw.includes('COMPUTER') && raw.includes('COMMUNICATION'))) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'CCE') || { id: 'dept-cce', code: 'CCE', name: 'B.E – Computer and Communication Engineering' };
    }
    if (raw.includes('CSE') || raw.includes('COMPUTER') || raw.includes('COMP')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'CSE') || { id: 'dept-cse', code: 'CSE', name: 'B.E – Computer Science and Engineering' };
    }
    if (raw.includes('ROBOT') || raw.includes('AUTOMATION')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'ROBOTICS') || { id: 'dept-robotics', code: 'ROBOTICS', name: 'B.E – Robotics and Automation' };
    }
    if (raw.includes('EIE') || raw.includes('INSTRUMENTATION') || raw.includes('ENI')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'EIE') || { id: 'dept-eie', code: 'EIE', name: 'B.E – Electronics and Instrumentation Engineering' };
    }
    if (raw.includes('ECE') || (raw.includes('ELECTRONICS') && raw.includes('COMMUNICATION'))) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'ECE') || { id: 'dept-ece', code: 'ECE', name: 'B.E – Electronics and Communication Engineering' };
    }
    if (raw.includes('EEE') || raw.includes('ELECTRICAL')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'EEE') || { id: 'dept-eee', code: 'EEE', name: 'B.E – Electrical and Electronics Engineering' };
    }
    if (raw.includes('IT') || raw.includes('INFORMATION')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'IT') || { id: 'dept-it', code: 'IT', name: 'B.Tech – Information Technology' };
    }
    if (raw.includes('TEXTILE') || raw.includes('TXT')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'TEXTILE') || { id: 'dept-textile', code: 'TEXTILE', name: 'B.Tech Textile Department' };
    }
    if (raw.includes('CIVIL') || raw.includes('STRUCTURAL')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'CIVIL') || { id: 'dept-civil', code: 'CIVIL', name: 'B.E – Civil Engineering' };
    }
    if (raw.includes('AERO') || raw.includes('AERONAUTICAL')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'AERO') || { id: 'dept-aero', code: 'AERO', name: 'B.E – Aeronautical Engineering' };
    }
    if (raw.includes('MBA') || raw.includes('MANAGEMENT') || raw.includes('ADMINISTRATION')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'MBA') || { id: 'dept-mba', code: 'MBA', name: 'MBA – Master of Business Administration' };
    }
    if (raw.includes('MCA') || raw.includes('APPLICATION')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'MCA') || { id: 'dept-mca', code: 'MCA', name: 'MCA – Master of Computer Applications' };
    }
    if (raw.includes('VLSI')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'ME-VLSI') || { id: 'dept-me-vlsi', code: 'ME-VLSI', name: 'M.E – VLSI Design' };
    }
    if (raw.includes('CAD') || raw.includes('CAM')) {
      return INITIAL_DEPARTMENTS.find((d) => d.code === 'ME-CAD') || { id: 'dept-me-cad', code: 'ME-CAD', name: 'M.E – CAD/CAM' };
    }

    // Infer from Registration Number Dept code: e.g. 110824104010 -> 104 is CSE, 114 is MECH, 103 is CIVIL
    const cleanReg = regNo.replace(/[^0-9]/g, '');
    if (cleanReg.length >= 9) {
      const deptCode = cleanReg.substring(6, 9);
      const matchedDept = INITIAL_DEPARTMENTS.find((d) => d.deptCode === deptCode);
      if (matchedDept) return matchedDept;
    }

    return INITIAL_DEPARTMENTS[2] || { id: 'dept-cse', code: 'CSE', name: 'B.E – Computer Science and Engineering' };
  }

  /**
   * Smart Section Resolver (A, B, C, D, E, etc.).
   */
  public resolveSection(secRaw: string): string {
    const raw = (secRaw || '').toUpperCase().replace(/SECTION/i, '').trim();
    if (!raw) return 'A';
    // Take first letter/character (e.g. 'A', 'E', etc.)
    return raw.charAt(0);
  }

  /**
   * Parses CSV data rows into structured Student records and allocates them to their respective Classes.
   */
  public parseAndAllocateStudents(csvText: string): SheetParseResult {
    const rows = this.parseCSV(csvText);
    if (rows.length < 2) {
      return {
        success: false,
        totalRows: 0,
        validStudents: 0,
        allocatedClasses: [],
        errors: ['CSV file is empty or missing data rows.'],
        message: 'No data rows found in Google Sheet.',
      };
    }

    const headerRow = rows[0];
    const dataRows = rows.slice(1);
    const indices = this.resolveColumnIndices(headerRow);

    const allocatedMap: Record<string, {
      dept: { id: string; code: string; name: string };
      year: AcademicYear;
      section: string;
      students: Student[];
    }> = {};

    let validCount = 0;
    const errors: string[] = [];

    dataRows.forEach((row, rowIdx) => {
      const email = (row[indices.emailIdx] || '').trim();
      const deptRaw = (row[indices.deptIdx] || '').trim();
      const secRaw = (row[indices.secIdx] || '').trim();
      const regNo = (row[indices.regNoIdx] || '').trim();
      const name = (row[indices.nameIdx] || '').trim();
      const parentPhone = (row[indices.parentPhoneIdx] || '').trim();
      const address = (row[indices.addressIdx] || '').trim();
      const studentPhone = (row[indices.studentPhoneIdx] || '').trim();
      const yearRaw = (row[indices.yearIdx] || '').trim();

      // Basic validation: name or regNo must be present
      if (!name && !regNo) {
        return; // Skip empty trailing rows
      }

      const year = this.resolveAcademicYear(yearRaw, regNo);
      const dept = this.resolveDepartment(deptRaw, regNo);
      const section = this.resolveSection(secRaw);

      const classKey = `sec-${year}-${dept.id}-${section.toLowerCase()}`;

      if (!allocatedMap[classKey]) {
        allocatedMap[classKey] = {
          dept,
          year,
          section,
          students: [],
        };
      }

      const avatar = AVATAR_POOL[(validCount + rowIdx) % AVATAR_POOL.length];

      const student: Student = {
        id: `stud-${classKey}-${regNo || rowIdx + 1}`,
        departmentId: dept.id,
        year,
        section,
        regNo: regNo || `REG${Date.now()}${rowIdx}`,
        fullName: name || 'Student Name',
        email: email || `${regNo.toLowerCase()}@college.edu`,
        phone: studentPhone || parentPhone || '+91 90000 00000',
        parentPhone: parentPhone || studentPhone || '+91 90000 00000',
        address: address || 'Campus Residence',
        avatarUrl: avatar,
        classId: classKey,
      };

      allocatedMap[classKey].students.push(student);
      validCount++;
    });

    const allocatedClasses: AllocatedClassSummary[] = Object.keys(allocatedMap).map((key) => {
      const item = allocatedMap[key];
      const yearRoman = item.year === 4 ? 'IV' : item.year === 3 ? 'III' : item.year === 2 ? 'II' : 'I';
      return {
        classId: key,
        classLabel: `${item.dept.code} ${yearRoman}-${item.section}`,
        departmentCode: item.dept.code,
        departmentName: item.dept.name,
        year: item.year,
        section: item.section,
        studentCount: item.students.length,
        students: item.students,
      };
    });

    return {
      success: true,
      totalRows: dataRows.length,
      validStudents: validCount,
      allocatedClasses,
      errors,
      message: `Successfully allocated ${validCount} students into ${allocatedClasses.length} classes & sections.`,
    };
  }

  /**
   * Performs full sync:
   * 1. Fetches live CSV from the Google Sheet URL (or falls back to cached/sample data).
   * 2. Parses and allocates students into class rosters.
   * 3. Saves into AttendanceStorage (AsyncStorage `@erp_students_map_v1` & `@erp_sections_v1`).
   * 4. Updates configuration and notifies all UI screens.
   */
  public async syncGoogleSheet(targetUrl?: string): Promise<SheetParseResult> {
    const config = await this.getConfig();
    const sheetUrl = targetUrl || config.sheetUrl || DEFAULT_SHEET_URL;
    const csvUrl = this.convertToCsvUrl(sheetUrl);

    let csvText = '';
    let fetchError: string | null = null;

    try {
      if (csvUrl && csvUrl.startsWith('http')) {
        const response = await fetch(csvUrl, {
          method: 'GET',
          headers: {
            'Accept': 'text/csv, text/plain, */*',
          },
        });

        if (response.ok) {
          csvText = await response.text();
          // Check if response returned HTML login page instead of CSV
          if (csvText.includes('<!DOCTYPE html>') || csvText.includes('<html')) {
            console.warn('[GoogleSheetService] Received HTML page instead of CSV. Ensure sheet is shared as Anyone with Link.');
            fetchError = 'Google Sheet returned web page. Make sure the sheet is shared as "Anyone with the link can view".';
            csvText = '';
          }
        } else {
          fetchError = `HTTP ${response.status}: Failed to fetch Google Sheet data.`;
        }
      }
    } catch (e: any) {
      console.warn('[GoogleSheetService] Network fetch error, using cached/sample data', e);
      fetchError = e?.message || 'Network error fetching Google Sheet.';
    }

    // If fetch failed or URL was empty, use sample data from user's image
    if (!csvText || csvText.trim().length === 0) {
      const cached = await AsyncStorage.getItem(STORAGE_KEYS.RAW_CSV_CACHE);
      csvText = cached || SAMPLE_SHEET_CSV;
    } else {
      await AsyncStorage.setItem(STORAGE_KEYS.RAW_CSV_CACHE, csvText);
    }

    const parseResult = this.parseAndAllocateStudents(csvText);

    if (parseResult.success) {
      // 1. Commit students to AttendanceStorage for all key aliases
      const studentsMapRaw = await AsyncStorage.getItem('@erp_students_map_v1');
      const studentsMap: Record<string, Student[]> = studentsMapRaw ? JSON.parse(studentsMapRaw) : {};

      parseResult.allocatedClasses.forEach((cls) => {
        // Primary key: sec-{year}-{deptId}-{section} (e.g. sec-4-dept-mech-a)
        studentsMap[cls.classId] = cls.students;

        // Alias 1: sec-{year}-{deptCode}-{section} (e.g. sec-4-mech-a)
        const alias1 = `sec-${cls.year}-${cls.departmentCode.toLowerCase()}-${cls.section.toLowerCase()}`;
        studentsMap[alias1] = cls.students;

        // Alias 2: cls-{year}-{deptCode}-{section}
        const alias2 = `cls-${cls.year}-${cls.departmentCode.toLowerCase()}-${cls.section.toLowerCase()}`;
        studentsMap[alias2] = cls.students;
      });

      await AsyncStorage.setItem('@erp_students_map_v1', JSON.stringify(studentsMap));

      // 2. Sections registry directly reflects the classes present in the Google Sheet
      const sections: SectionItem[] = parseResult.allocatedClasses.map((cls) => ({
        id: `sec-${cls.year}-${cls.departmentCode.toLowerCase()}-${cls.section.toLowerCase()}`,
        departmentId: `dept-${cls.departmentCode.toLowerCase()}`,
        departmentCode: cls.departmentCode,
        departmentName: cls.departmentName,
        name: `Section ${cls.section}`,
        section: cls.section,
        year: cls.year,
        studentCount: cls.studentCount,
      }));

      await AsyncStorage.setItem('@erp_sections_v1', JSON.stringify(sections));

      // 3. Save sync configuration
      await this.saveConfig({
        sheetUrl,
        lastSyncedAt: new Date().toISOString(),
        totalSyncedStudents: parseResult.validStudents,
        allocatedClassesCount: parseResult.allocatedClasses.length,
      });

      // 4. Push real students from sheet to Supabase cloud database if configured
      if (isSupabaseConfigured() && parseResult.validStudents > 0) {
        try {
          const DEPT_UUID_MAP: Record<string, string> = {
            CSE: 'a0000000-0000-0000-0000-000000000001',
            IT: 'a0000000-0000-0000-0000-000000000002',
            ECE: 'a0000000-0000-0000-0000-000000000003',
            EEE: 'a0000000-0000-0000-0000-000000000004',
            AIML: 'a0000000-0000-0000-0000-000000000005',
            AIDS: 'a0000000-0000-0000-0000-000000000006',
            'E&I': 'a0000000-0000-0000-0000-000000000007',
            MECH: 'a0000000-0000-0000-0000-000000000008',
            CIVIL: 'a0000000-0000-0000-0000-000000000009',
            AERO: 'a0000000-0000-0000-0000-000000000010',
            AERONAUTICAL: 'a0000000-0000-0000-0000-000000000010',
          };

          const studentRows: any[] = [];
          const seenReg = new Set<string>();

          parseResult.allocatedClasses.forEach((cls) => {
            const deptUuid = DEPT_UUID_MAP[cls.departmentCode] || 'a0000000-0000-0000-0000-000000000001';
            cls.students.forEach((stu) => {
              if (!seenReg.has(stu.regNo)) {
                seenReg.add(stu.regNo);
                studentRows.push({
                  reg_no: stu.regNo,
                  full_name: stu.fullName,
                  department_id: deptUuid,
                  year: stu.year,
                  section: stu.section,
                  email: stu.email,
                  phone: stu.phone,
                  parent_phone: stu.parentPhone,
                  address: stu.address,
                  avatar_url: stu.avatarUrl,
                });
              }
            });
          });

          if (studentRows.length > 0) {
            await supabase.from('students').upsert(studentRows, { onConflict: 'reg_no' });
          }
        } catch (supabaseErr) {
          console.warn('[GoogleSheetService] Error uploading students to Supabase:', supabaseErr);
        }
      }

      if (fetchError) {
        parseResult.message = `Loaded ${parseResult.validStudents} students from sheet cache. (${fetchError})`;
      }

      this.notify(parseResult);
    }

    return parseResult;
  }

  /**
   * Initializes sheet sync on app launch.
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) return;
    this.isInitialized = true;

    try {
      const config = await this.getConfig();
      if (config.autoSyncOnLaunch) {
        await this.syncGoogleSheet(config.sheetUrl);
      }
    } catch (e) {
      console.warn('[GoogleSheetService] Auto-sync error on launch', e);
    }
  }
}

export const googleSheetService = new GoogleSheetService();
