import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Badge } from '../common/Badge';
import { DayOfWeek, TimetableSlot } from '../../types/hod';
import { AcademicYear, PeriodId } from '../../types/attendance';
import { COLLEGE_PERIODS } from '../../utils/periodSchedule';
import { getTodayIST } from '../../utils/dateTime';

export interface TimetableUploadPayload {
  versionNumber: string;
  notes?: string;
  effectiveFrom: string;
  academicYear: AcademicYear;
  semester: number;
  slots: TimetableSlot[];
  makeActive: boolean;
}

interface TimetableUploadModalProps {
  visible: boolean;
  onClose: () => void;
  onUploadSuccess: (payload: TimetableUploadPayload) => Promise<void>;
  departmentId: string;
}

const SAMPLE_CSV_TEMPLATE = `Day,Period,Class,SubjectCode,SubjectName,FacultyId,FacultyName,Room,IsLab
Monday,P1,CSE III-A,CS8492,Database Management Systems,FAC001,Prof. S. Arun Kumar,Hall 301,false
Monday,P2,CSE III-A,CS8451,Operating Systems,CC001,Prof. T. Priya,Hall 301,false
Monday,P3,CSE III-A,CS8461,Operating Systems Laboratory,CC001,Prof. T. Priya,Lab CSE-1,true
Monday,P4,CSE III-A,CS8461,Operating Systems Laboratory,CC001,Prof. T. Priya,Lab CSE-1,true
Monday,P5,CSE III-A,CS8493,Compiler Design,FAC_DIVYA,Prof. V. Divya,Hall 301,false
Monday,P6,CSE III-A,CS8494,Web Technology,FAC_KARTHI,Prof. N. Karthi,Hall 301,false
Tuesday,P1,CSE III-A,CS8451,Operating Systems,CC001,Prof. T. Priya,Hall 301,false
Tuesday,P2,CSE III-A,CS8492,Database Management Systems,FAC001,Prof. S. Arun Kumar,Hall 301,false
Tuesday,P3,CSE III-A,CS8493,Compiler Design,FAC_DIVYA,Prof. V. Divya,Hall 301,false
Tuesday,P4,CSE III-A,CS8494,Web Technology,FAC_KARTHI,Prof. N. Karthi,Hall 301,false
Wednesday,P1,CSE III-A,CS8492,Database Management Systems,FAC001,Prof. S. Arun Kumar,Hall 301,false
Wednesday,P2,CSE III-A,CS8462,DBMS Laboratory,FAC001,Prof. S. Arun Kumar,Lab CSE-2,true
Wednesday,P3,CSE III-A,CS8462,DBMS Laboratory,FAC001,Prof. S. Arun Kumar,Lab CSE-2,true
Wednesday,P4,CSE III-A,CS8493,Compiler Design,FAC_DIVYA,Prof. V. Divya,Hall 301,false
Thursday,P1,CSE III-A,CS8494,Web Technology,FAC_KARTHI,Prof. N. Karthi,Hall 301,false
Thursday,P2,CSE III-A,CS8451,Operating Systems,CC001,Prof. T. Priya,Hall 301,false
Thursday,P3,CSE III-A,CS8492,Database Management Systems,FAC001,Prof. S. Arun Kumar,Hall 301,false
Thursday,P4,CSE III-A,CS8493,Compiler Design,FAC_DIVYA,Prof. V. Divya,Hall 301,false
Friday,P1,CSE III-A,CS8493,Compiler Design,FAC_DIVYA,Prof. V. Divya,Hall 301,false
Friday,P2,CSE III-A,CS8494,Web Technology,FAC_KARTHI,Prof. N. Karthi,Hall 301,false
Friday,P3,CSE III-A,CS8451,Operating Systems,CC001,Prof. T. Priya,Hall 301,false
Friday,P4,CSE III-A,CS8498,Mini Project & Seminar,FAC001,Prof. S. Arun Kumar,Hall 301,true`;

// Preset 1: Full 5-Day Department Master Schedule (Both CSE III-A & CSE II-A)
const PRESET_DEPARTMENT_WEEKLY_CSV = `Day,Period,Class,SubjectCode,SubjectName,FacultyId,FacultyName,Room,IsLab
Monday,P1,CSE III-A,CS8492,Database Management Systems,FAC001,Prof. S. Arun Kumar,Hall 301,false
Monday,P2,CSE III-A,CS8451,Operating Systems,CC001,Prof. T. Priya,Hall 301,false
Monday,P3,CSE III-A,CS8461,Operating Systems Laboratory,CC001,Prof. T. Priya,Lab CSE-1,true
Monday,P4,CSE III-A,CS8461,Operating Systems Laboratory,CC001,Prof. T. Priya,Lab CSE-1,true
Monday,P5,CSE III-A,CS8493,Compiler Design,FAC_DIVYA,Prof. V. Divya,Hall 301,false
Monday,P6,CSE III-A,CS8494,Web Technology,FAC_KARTHI,Prof. N. Karthi,Hall 301,false
Monday,P7,CSE III-A,CS8495,Library & Seminar,FAC001,Prof. S. Arun Kumar,Central Library,false
Monday,P8,CSE III-A,CS8496,Sports & Mentorship,CC001,Prof. T. Priya,Sports Arena,false
Monday,P1,CSE II-A,CS8391,Data Structures,FAC_ANITHA,Prof. R. Anitha,Hall 201,false
Monday,P2,CSE II-A,CS8392,Computer Architecture,FAC_DIVYA,Prof. V. Divya,Hall 201,false
Monday,P3,CSE II-A,CS8393,Discrete Mathematics,FAC001,Prof. S. Arun Kumar,Hall 201,false
Monday,P4,CSE II-A,CS8394,Object Oriented Programming,FAC_KARTHI,Prof. N. Karthi,Hall 201,false
Monday,P5,CSE II-A,CS8381,Data Structures Lab,FAC_ANITHA,Prof. R. Anitha,Lab CSE-2,true
Monday,P6,CSE II-A,CS8381,Data Structures Lab,FAC_ANITHA,Prof. R. Anitha,Lab CSE-2,true
Tuesday,P1,CSE III-A,CS8451,Operating Systems,CC001,Prof. T. Priya,Hall 301,false
Tuesday,P2,CSE III-A,CS8492,Database Management Systems,FAC001,Prof. S. Arun Kumar,Hall 301,false
Tuesday,P3,CSE III-A,CS8493,Compiler Design,FAC_DIVYA,Prof. V. Divya,Hall 301,false
Tuesday,P4,CSE III-A,CS8494,Web Technology,FAC_KARTHI,Prof. N. Karthi,Hall 301,false
Tuesday,P5,CSE III-A,CS8462,DBMS Laboratory,FAC001,Prof. S. Arun Kumar,Lab CSE-1,true
Tuesday,P6,CSE III-A,CS8462,DBMS Laboratory,FAC001,Prof. S. Arun Kumar,Lab CSE-1,true
Tuesday,P1,CSE II-A,CS8392,Computer Architecture,FAC_DIVYA,Prof. V. Divya,Hall 201,false
Tuesday,P2,CSE II-A,CS8391,Data Structures,FAC_ANITHA,Prof. R. Anitha,Hall 201,false
Tuesday,P3,CSE II-A,CS8394,Object Oriented Programming,FAC_KARTHI,Prof. N. Karthi,Hall 201,false
Tuesday,P4,CSE II-A,CS8393,Discrete Mathematics,FAC001,Prof. S. Arun Kumar,Hall 201,false
Wednesday,P1,CSE III-A,CS8492,Database Management Systems,FAC001,Prof. S. Arun Kumar,Hall 301,false
Wednesday,P2,CSE III-A,CS8494,Web Technology,FAC_KARTHI,Prof. N. Karthi,Hall 301,false
Wednesday,P3,CSE III-A,CS8451,Operating Systems,CC001,Prof. T. Priya,Hall 301,false
Wednesday,P4,CSE III-A,CS8493,Compiler Design,FAC_DIVYA,Prof. V. Divya,Hall 301,false
Wednesday,P5,CSE III-A,CS8497,Aptitude & Placement Training,FAC001,Prof. S. Arun Kumar,Hall 301,false
Wednesday,P1,CSE II-A,CS8382,OOP Laboratory,FAC_KARTHI,Prof. N. Karthi,Lab CSE-2,true
Wednesday,P2,CSE II-A,CS8382,OOP Laboratory,FAC_KARTHI,Prof. N. Karthi,Lab CSE-2,true
Wednesday,P3,CSE II-A,CS8391,Data Structures,FAC_ANITHA,Prof. R. Anitha,Hall 201,false
Wednesday,P4,CSE II-A,CS8392,Computer Architecture,FAC_DIVYA,Prof. V. Divya,Hall 201,false
Thursday,P1,CSE III-A,CS8494,Web Technology,FAC_KARTHI,Prof. N. Karthi,Hall 301,false
Thursday,P2,CSE III-A,CS8451,Operating Systems,CC001,Prof. T. Priya,Hall 301,false
Thursday,P3,CSE III-A,CS8492,Database Management Systems,FAC001,Prof. S. Arun Kumar,Hall 301,false
Thursday,P4,CSE III-A,CS8493,Compiler Design,FAC_DIVYA,Prof. V. Divya,Hall 301,false
Thursday,P5,CSE III-A,CS8463,Web Design Laboratory,FAC_KARTHI,Prof. N. Karthi,Lab CSE-1,true
Thursday,P6,CSE III-A,CS8463,Web Design Laboratory,FAC_KARTHI,Prof. N. Karthi,Lab CSE-1,true
Thursday,P1,CSE II-A,CS8393,Discrete Mathematics,FAC001,Prof. S. Arun Kumar,Hall 201,false
Thursday,P2,CSE II-A,CS8394,Object Oriented Programming,FAC_KARTHI,Prof. N. Karthi,Hall 201,false
Thursday,P3,CSE II-A,CS8391,Data Structures,FAC_ANITHA,Prof. R. Anitha,Hall 201,false
Thursday,P4,CSE II-A,CS8392,Computer Architecture,FAC_DIVYA,Prof. V. Divya,Hall 201,false
Friday,P1,CSE III-A,CS8493,Compiler Design,FAC_DIVYA,Prof. V. Divya,Hall 301,false
Friday,P2,CSE III-A,CS8494,Web Technology,FAC_KARTHI,Prof. N. Karthi,Hall 301,false
Friday,P3,CSE III-A,CS8451,Operating Systems,CC001,Prof. T. Priya,Hall 301,false
Friday,P4,CSE III-A,CS8498,Mini Project & Seminar,FAC001,Prof. S. Arun Kumar,Hall 301,true
Friday,P5,CSE III-A,CS8498,Mini Project & Seminar,FAC001,Prof. S. Arun Kumar,Hall 301,true
Friday,P1,CSE II-A,CS8391,Data Structures,FAC_ANITHA,Prof. R. Anitha,Hall 201,false
Friday,P2,CSE II-A,CS8392,Computer Architecture,FAC_DIVYA,Prof. V. Divya,Hall 201,false
Friday,P3,CSE II-A,CS8393,Discrete Mathematics,FAC001,Prof. S. Arun Kumar,Hall 201,false
Friday,P4,CSE II-A,CS8394,Object Oriented Programming,FAC_KARTHI,Prof. N. Karthi,Hall 201,false`;

const VALID_DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const VALID_PERIODS: PeriodId[] = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8'];

interface ParsedSlotResult {
  slot: TimetableSlot;
  isValid: boolean;
  error?: string;
  warning?: string;
}

export const TimetableUploadModal: React.FC<TimetableUploadModalProps> = ({
  visible,
  onClose,
  onUploadSuccess,
  departmentId,
}) => {
  const [activeTab, setActiveTab] = useState<'PRESET' | 'PASTE' | 'FILE'>('PRESET');
  const [csvContent, setCsvContent] = useState<string>(SAMPLE_CSV_TEMPLATE);
  const [fileName, setFileName] = useState<string>('timetable_template.csv');

  // Form Metadata
  const [versionNumber, setVersionNumber] = useState<string>('v2.0 (Weekly Master Schedule)');
  const [notes, setNotes] = useState<string>('Weekly Department Teaching & Laboratory Master Timetable');
  const [effectiveFrom, setEffectiveFrom] = useState<string>(getTodayIST());
  const [academicYear, setAcademicYear] = useState<AcademicYear>(3);
  const [semester, setSemester] = useState<number>(5);
  const [makeActive, setMakeActive] = useState<boolean>(true);

  // Parsing & Validation State
  const [parsedSlots, setParsedSlots] = useState<ParsedSlotResult[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [step, setStep] = useState<'INPUT' | 'PREVIEW'>('INPUT');

  const parseCsvText = (rawText: string): { slots: ParsedSlotResult[]; errors: string[] } => {
    const lines = rawText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'));

    if (lines.length < 2) {
      return { slots: [], errors: ['File or CSV text must contain a header and at least one schedule row.'] };
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const dayIdx = headers.findIndex((h) => h.includes('day'));
    const periodIdx = headers.findIndex((h) => h.includes('period'));
    const classIdx = headers.findIndex((h) => h.includes('class'));
    const codeIdx = headers.findIndex((h) => h.includes('code'));
    const nameIdx = headers.findIndex((h) => h.includes('name') && !h.includes('fac'));
    const facultyIdIdx = headers.findIndex((h) => h.includes('facultyid') || h.includes('staffid'));
    const facultyNameIdx = headers.findIndex((h) => h.includes('facultyname') || (h.includes('faculty') && !h.includes('id')));
    const roomIdx = headers.findIndex((h) => h.includes('room'));
    const labIdx = headers.findIndex((h) => h.includes('lab'));

    if (dayIdx === -1 || periodIdx === -1 || classIdx === -1) {
      return {
        slots: [],
        errors: ['Missing mandatory columns in header: Day, Period, Class are required.'],
      };
    }

    const results: ParsedSlotResult[] = [];
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',').map((p) => p.trim());
      if (parts.length < 3) continue;

      const rawDay = parts[dayIdx] || '';
      // Capitalize day correctly
      const matchedDay = VALID_DAYS.find(
        (d) => d.toLowerCase() === rawDay.toLowerCase() || d.toLowerCase().startsWith(rawDay.toLowerCase().slice(0, 3))
      );

      const rawPeriod = (parts[periodIdx] || '').toUpperCase() as PeriodId;
      const isPeriodValid = VALID_PERIODS.includes(rawPeriod);

      const className = parts[classIdx] || 'CSE III-A';
      const subjectCode = (codeIdx !== -1 ? parts[codeIdx] : parts[3]) || 'SUB101';
      const subjectName = (nameIdx !== -1 ? parts[nameIdx] : parts[4]) || 'Lecture Subject';
      const facultyId = (facultyIdIdx !== -1 ? parts[facultyIdIdx] : '') || 'FAC001';
      const facultyName = (facultyNameIdx !== -1 ? parts[facultyNameIdx] : '') || 'Prof. Faculty';
      const room = (roomIdx !== -1 ? parts[roomIdx] : 'Hall 301') || 'Hall 301';
      const isLab = labIdx !== -1 ? parts[labIdx]?.toLowerCase() === 'true' || parts[labIdx]?.toLowerCase() === 'yes' : false;

      let rowError: string | undefined;
      if (!matchedDay) {
        rowError = `Invalid Day "${rawDay}" (must be Monday–Saturday).`;
      } else if (!isPeriodValid) {
        rowError = `Invalid Period "${rawPeriod}" (must be P1–P8).`;
      }

      if (rowError) {
        errors.push(`Row ${i + 1}: ${rowError}`);
      }

      // Infer year and section from class name e.g. "CSE III-A" -> year 3, sec A
      let inferredYear: AcademicYear = 3;
      if (className.includes('I-') || className.includes('1st')) inferredYear = 1;
      else if (className.includes('II-') || className.includes('2nd')) inferredYear = 2;
      else if (className.includes('III-') || className.includes('3rd')) inferredYear = 3;
      else if (className.includes('IV-') || className.includes('4th')) inferredYear = 4;

      const inferredSection = className.split('-')[1]?.trim() || 'A';

      results.push({
        slot: {
          id: `slot-up-${i}-${Date.now()}`,
          dayOfWeek: matchedDay || 'Monday',
          periodId: isPeriodValid ? rawPeriod : 'P1',
          className,
          subjectCode,
          subjectName,
          facultyId,
          facultyName,
          room,
          year: inferredYear,
          section: inferredSection,
          isLab,
        },
        isValid: !rowError,
        error: rowError,
      });
    }

    return { slots: results, errors };
  };

  const handleProcessPreview = () => {
    const { slots, errors } = parseCsvText(csvContent);
    setParsedSlots(slots);
    setValidationErrors(errors);

    if (slots.length === 0) {
      Alert.alert('Validation Error', 'No valid slots could be parsed from the provided input.');
      return;
    }

    setStep('PREVIEW');
  };

  const handlePickFileOnWeb = () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.csv,.txt';
      input.onchange = (e: any) => {
        const file = e.target.files?.[0];
        if (file) {
          setFileName(file.name);
          const reader = new FileReader();
          reader.onload = (event) => {
            const content = event.target?.result as string;
            setCsvContent(content);
            const { slots, errors } = parseCsvText(content);
            setParsedSlots(slots);
            setValidationErrors(errors);
            setStep('PREVIEW');
          };
          reader.readAsText(file);
        }
      };
      input.click();
    } else {
      Alert.alert('File Picker', 'Please paste the timetable CSV in the Paste CSV tab.');
    }
  };

  const handleDownloadTemplate = () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([SAMPLE_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'timetable_template.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      Alert.alert('Template Ready', 'Sample template loaded in the CSV text area.');
      setCsvContent(SAMPLE_CSV_TEMPLATE);
    }
  };

  const handleCommitUpload = async () => {
    const validSlots = parsedSlots.filter((p) => p.isValid).map((p) => p.slot);
    if (validSlots.length === 0) {
      Alert.alert('Error', 'Cannot upload timetable: 0 valid slots found.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onUploadSuccess({
        versionNumber: versionNumber.trim() || 'v2.0',
        notes: notes.trim(),
        effectiveFrom: effectiveFrom.trim() || new Date().toISOString().split('T')[0],
        academicYear,
        semester,
        slots: validSlots,
        makeActive,
      });
      setIsSubmitting(false);
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      Alert.alert('Upload Failed', err.message || 'Failed to save uploaded timetable.');
    }
  };

  const validCount = parsedSlots.filter((s) => s.isValid).length;
  const labCount = parsedSlots.filter((s) => s.isValid && s.slot.isLab).length;
  const distinctClasses = Array.from(new Set(parsedSlots.filter((s) => s.isValid).map((s) => s.slot.className)));
  const distinctFaculty = Array.from(new Set(parsedSlots.filter((s) => s.isValid).map((s) => s.slot.facultyName)));

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={styles.headerIcon}>
                <Ionicons name="cloud-upload" size={22} color={Colors.primary} />
              </View>
              <View>
                <Text style={styles.modalTitle}>Set Weekly Timetable</Text>
                <Text style={styles.modalSubtitle}>
                  Upload and publish timetable for the week • Department Master
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          {/* Stepper Tabs */}
          <View style={styles.stepTabs}>
            <TouchableOpacity
              style={[styles.stepTab, step === 'INPUT' && styles.stepTabActive]}
              onPress={() => setStep('INPUT')}
            >
              <Text style={[styles.stepTabText, step === 'INPUT' && styles.stepTabTextActive]}>
                1. Select / Paste Timetable
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.stepTab, step === 'PREVIEW' && styles.stepTabActive]}
              onPress={() => {
                if (parsedSlots.length === 0) handleProcessPreview();
                else setStep('PREVIEW');
              }}
            >
              <Text style={[styles.stepTabText, step === 'PREVIEW' && styles.stepTabTextActive]}>
                2. Preview & Set Parameters ({parsedSlots.length > 0 ? `${validCount} slots` : 'Ready'})
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.bodyScroll} contentContainerStyle={styles.bodyContent}>
            {step === 'INPUT' ? (
              <View>
                {/* Method Tabs */}
                <View style={styles.methodSelector}>
                  <TouchableOpacity
                    style={[styles.methodBtn, activeTab === 'PRESET' && styles.methodBtnActive]}
                    onPress={() => {
                      setActiveTab('PRESET');
                      setCsvContent(PRESET_DEPARTMENT_WEEKLY_CSV);
                      setFileName('department_master_weekly.csv');
                    }}
                  >
                    <Ionicons
                      name="layers-outline"
                      size={16}
                      color={activeTab === 'PRESET' ? Colors.primaryDark : Colors.textMuted}
                    />
                    <Text style={[styles.methodBtnText, activeTab === 'PRESET' && styles.methodBtnTextActive]}>
                      Weekly Presets
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.methodBtn, activeTab === 'PASTE' && styles.methodBtnActive]}
                    onPress={() => setActiveTab('PASTE')}
                  >
                    <Ionicons
                      name="clipboard-outline"
                      size={16}
                      color={activeTab === 'PASTE' ? Colors.primaryDark : Colors.textMuted}
                    />
                    <Text style={[styles.methodBtnText, activeTab === 'PASTE' && styles.methodBtnTextActive]}>
                      Paste CSV / Text
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.methodBtn, activeTab === 'FILE' && styles.methodBtnActive]}
                    onPress={() => setActiveTab('FILE')}
                  >
                    <Ionicons
                      name="document-attach-outline"
                      size={16}
                      color={activeTab === 'FILE' ? Colors.primaryDark : Colors.textMuted}
                    />
                    <Text style={[styles.methodBtnText, activeTab === 'FILE' && styles.methodBtnTextActive]}>
                      Upload File (.csv)
                    </Text>
                  </TouchableOpacity>
                </View>

                {activeTab === 'PRESET' && (
                  <View style={styles.presetBox}>
                    <Text style={styles.sectionHeading}>Choose a Weekly Schedule Template</Text>
                    <Text style={styles.sectionSub}>
                      Quickly set the weekly timetable using standard institutional schedule configurations:
                    </Text>

                    <TouchableOpacity
                      style={styles.presetCard}
                      onPress={() => {
                        setCsvContent(PRESET_DEPARTMENT_WEEKLY_CSV);
                        setVersionNumber('v2.0 (Full Department Master Schedule)');
                        setNotes('Complete 5-Day Weekly Master Schedule for CSE III-A & CSE II-A');
                        Alert.alert('Loaded', 'Full Department 5-day schedule loaded into buffer.');
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.presetCardTitle}>Full 5-Day Department Master Schedule</Text>
                        <Text style={styles.presetCardDesc}>
                          Monday to Friday • Periods P1 to P8 • Covers CSE III-A and CSE II-A with labs and theory
                        </Text>
                      </View>
                      <Badge label="52 Slots" variant="primary" size="sm" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.presetCard}
                      onPress={() => {
                        setCsvContent(SAMPLE_CSV_TEMPLATE);
                        setVersionNumber('v2.1 (III CSE Focus Schedule)');
                        setNotes('Weekly Schedule focused on III Year CSE-A Course Units');
                        Alert.alert('Loaded', 'III CSE schedule template loaded into buffer.');
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.presetCardTitle}>CSE III-A Standard Weekly Timetable</Text>
                        <Text style={styles.presetCardDesc}>
                          Monday to Friday • DBMS, OS, Compiler Design, Web Tech & Mini Project
                        </Text>
                      </View>
                      <Badge label="22 Slots" variant="neutral" size="sm" />
                    </TouchableOpacity>
                  </View>
                )}

                {activeTab === 'FILE' && (
                  <View style={styles.fileUploadBox}>
                    <Ionicons name="cloud-upload-outline" size={48} color={Colors.primary} />
                    <Text style={styles.fileUploadTitle}>Upload Timetable CSV / Spreadsheet</Text>
                    <Text style={styles.fileUploadSub}>
                      Select a .csv or .txt file containing weekly period mappings
                    </Text>

                    <TouchableOpacity style={styles.browseBtn} onPress={handlePickFileOnWeb}>
                      <Ionicons name="folder-open" size={18} color={Colors.textInverse} style={{ marginRight: 6 }} />
                      <Text style={styles.browseBtnText}>Browse Device Files</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.downloadTemplateBtn} onPress={handleDownloadTemplate}>
                      <Ionicons name="download-outline" size={16} color={Colors.primary} style={{ marginRight: 4 }} />
                      <Text style={styles.downloadTemplateText}>Download Timetable CSV Template</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* CSV Raw Editor */}
                <View style={{ marginTop: 14 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <Text style={styles.inputLabel}>CSV Data Content ({fileName})</Text>
                    <TouchableOpacity onPress={handleDownloadTemplate}>
                      <Text style={styles.helperLink}>Download CSV Template</Text>
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={styles.csvTextInput}
                    multiline
                    numberOfLines={10}
                    value={csvContent}
                    onChangeText={setCsvContent}
                    placeholder="Paste CSV rows here..."
                    placeholderTextColor={Colors.textMuted}
                  />
                  <Text style={styles.csvHelper}>
                    Expected format: Day, Period (P1-P8), Class, SubjectCode, SubjectName, FacultyId, FacultyName, Room, IsLab
                  </Text>
                </View>

                {/* Next Button */}
                <TouchableOpacity style={styles.primaryActionBtn} onPress={handleProcessPreview}>
                  <Text style={styles.primaryActionBtnText}>Preview & Validate Timetable</Text>
                  <Ionicons name="arrow-forward" size={18} color={Colors.textInverse} style={{ marginLeft: 6 }} />
                </TouchableOpacity>
              </View>
            ) : (
              /* PREVIEW & PARAMETERS STEP */
              <View>
                {/* Summary Metrics */}
                <View style={styles.metricsRow}>
                  <View style={styles.metricCard}>
                    <Text style={styles.metricValue}>{validCount}</Text>
                    <Text style={styles.metricLabel}>Total Slots</Text>
                  </View>
                  <View style={styles.metricCard}>
                    <Text style={styles.metricValue}>{validCount - labCount}</Text>
                    <Text style={styles.metricLabel}>Lectures</Text>
                  </View>
                  <View style={styles.metricCard}>
                    <Text style={styles.metricValue}>{labCount}</Text>
                    <Text style={styles.metricLabel}>Lab Slots</Text>
                  </View>
                  <View style={styles.metricCard}>
                    <Text style={styles.metricValue}>{distinctClasses.length}</Text>
                    <Text style={styles.metricLabel}>Classes</Text>
                  </View>
                  <View style={styles.metricCard}>
                    <Text style={styles.metricValue}>{distinctFaculty.length}</Text>
                    <Text style={styles.metricLabel}>Faculty</Text>
                  </View>
                </View>

                {/* Validation Banner */}
                {validationErrors.length > 0 && (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={20} color={Colors.absentDark} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.errorBannerTitle}>
                        {validationErrors.length} format warnings detected:
                      </Text>
                      {validationErrors.slice(0, 3).map((err, i) => (
                        <Text key={i} style={styles.errorBannerText}>• {err}</Text>
                      ))}
                    </View>
                  </View>
                )}

                {/* Timetable Master Parameters */}
                <View style={styles.paramsBox}>
                  <Text style={styles.paramsBoxTitle}>Weekly Timetable Settings</Text>

                  <View style={styles.formRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fieldLabel}>Version Identifier *</Text>
                      <TextInput
                        style={styles.fieldInput}
                        value={versionNumber}
                        onChangeText={setVersionNumber}
                        placeholder="e.g. v2.0 (Week 42 Master)"
                      />
                    </View>

                    <View style={{ width: 140 }}>
                      <Text style={styles.fieldLabel}>Effective Date</Text>
                      <TextInput
                        style={styles.fieldInput}
                        value={effectiveFrom}
                        onChangeText={setEffectiveFrom}
                        placeholder="YYYY-MM-DD"
                      />
                    </View>
                  </View>

                  <View style={styles.formRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fieldLabel}>Academic Year</Text>
                      <View style={styles.yearRow}>
                        {([1, 2, 3, 4] as AcademicYear[]).map((y) => (
                          <TouchableOpacity
                            key={y}
                            style={[styles.yearChip, academicYear === y && styles.yearChipActive]}
                            onPress={() => setAcademicYear(y)}
                          >
                            <Text style={[styles.yearChipText, academicYear === y && styles.yearChipTextActive]}>
                              Year {y}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    <View style={{ width: 140 }}>
                      <Text style={styles.fieldLabel}>Semester</Text>
                      <TextInput
                        style={styles.fieldInput}
                        keyboardType="numeric"
                        value={semester.toString()}
                        onChangeText={(t) => setSemester(parseInt(t, 10) || 1)}
                      />
                    </View>
                  </View>

                  <Text style={styles.fieldLabel}>Notes / Academic Directives</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="e.g. Revised schedule reflecting faculty substitutions and lab reservations"
                  />

                  {/* Active Toggle */}
                  <TouchableOpacity
                    style={styles.checkboxRow}
                    onPress={() => setMakeActive(!makeActive)}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={makeActive ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={makeActive ? Colors.primary : Colors.textMuted}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.checkboxTitle}>Set as ACTIVE Weekly Timetable Immediately</Text>
                      <Text style={styles.checkboxDesc}>
                        When enabled, faculties and students will immediately follow this timetable for attendance marking.
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Parsed Slots Timetable Preview */}
                <Text style={[styles.sectionHeading, { marginTop: 16 }]}>
                  Parsed Slots Preview ({parsedSlots.length} rows)
                </Text>
                <View style={styles.previewList}>
                  {parsedSlots.slice(0, 8).map((item, idx) => (
                    <View key={idx} style={[styles.previewRow, !item.isValid && styles.previewRowInvalid]}>
                      <View style={styles.previewDayBox}>
                        <Text style={styles.previewDay}>{item.slot.dayOfWeek.slice(0, 3)}</Text>
                        <Text style={styles.previewPeriod}>{item.slot.periodId}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.previewSubject}>{item.slot.subjectName}</Text>
                        <Text style={styles.previewSub}>
                          {item.slot.className} • {item.slot.facultyName} • 📍 {item.slot.room}
                        </Text>
                      </View>
                      <Badge
                        label={item.slot.isLab ? 'LAB' : 'LECTURE'}
                        variant={item.slot.isLab ? 'secondary' : 'neutral'}
                        size="sm"
                      />
                    </View>
                  ))}
                  {parsedSlots.length > 8 && (
                    <Text style={styles.moreSlotsText}>
                      + {parsedSlots.length - 8} more slots configured in schedule
                    </Text>
                  )}
                </View>

                {/* Actions */}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={() => setStep('INPUT')}
                    disabled={isSubmitting}
                  >
                    <Ionicons name="arrow-back" size={16} color={Colors.text} style={{ marginRight: 4 }} />
                    <Text style={styles.secondaryBtnText}>Back to Edit CSV</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.publishBtn, isSubmitting && { opacity: 0.7 }]}
                    onPress={handleCommitUpload}
                    disabled={isSubmitting || validCount === 0}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color={Colors.textInverse} />
                    ) : (
                      <>
                        <Ionicons name="checkmark-done-circle" size={18} color={Colors.textInverse} style={{ marginRight: 6 }} />
                        <Text style={styles.publishBtnText}>Publish & Set Timetable</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    width: '100%',
    maxWidth: 720,
    maxHeight: '92%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
    display: 'flex',
    flexDirection: 'column',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  closeBtn: {
    padding: 6,
  },
  stepTabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  stepTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  stepTabActive: {
    borderBottomColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  stepTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  stepTabTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  bodyScroll: {
    flex: 1,
  },
  bodyContent: {
    padding: 20,
    paddingBottom: 30,
  },
  methodSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  methodBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  methodBtnActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  methodBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  methodBtnTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  presetBox: {
    marginBottom: 10,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  sectionSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  presetCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
    gap: 12,
  },
  presetCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  presetCardDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  fileUploadBox: {
    padding: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    marginBottom: 12,
  },
  fileUploadTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 8,
  },
  fileUploadSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 3,
    marginBottom: 14,
  },
  browseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  browseBtnText: {
    color: Colors.textInverse,
    fontWeight: '700',
    fontSize: 13,
  },
  downloadTemplateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 6,
  },
  downloadTemplateText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
    textDecorationLine: 'underline',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  helperLink: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '600',
  },
  csvTextInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: Colors.text,
    backgroundColor: Colors.surfaceSubtle,
    textAlignVertical: 'top',
    height: 140,
  },
  csvHelper: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 6,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 16,
  },
  primaryActionBtnText: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  metricCard: {
    flex: 1,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FEF2F2',
    borderColor: '#F87171',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  errorBannerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.absentDark,
    marginBottom: 4,
  },
  errorBannerText: {
    fontSize: 11,
    color: Colors.absentDark,
    lineHeight: 16,
  },
  paramsBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  paramsBoxTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  fieldInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: Colors.text,
    backgroundColor: Colors.surface,
  },
  yearRow: {
    flexDirection: 'row',
    gap: 6,
  },
  yearChip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  yearChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  yearChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  yearChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  checkboxTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  checkboxDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  previewList: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 10,
  },
  previewRowInvalid: {
    backgroundColor: '#FFF1F2',
  },
  previewDayBox: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 6,
    alignItems: 'center',
    width: 44,
  },
  previewDay: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  previewPeriod: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  previewSubject: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  previewSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  moreSlotsText: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    paddingVertical: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginTop: 20,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  publishBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryDark,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  publishBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textInverse,
  },
});
