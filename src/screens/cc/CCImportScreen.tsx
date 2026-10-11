import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { mockCCService } from '../../services/mock/mockCCService';
import { ImportSession, ImportedStudentRow } from '../../types/cc';
import { GoogleSheetSyncModal } from '../../components/common/GoogleSheetSyncModal';
import { useAttendance } from '../../context/AttendanceContext';

// ─── Mock file definitions ────────────────────────────────────────────────────
// Since React Native (without Expo DocumentPicker) cannot access the filesystem,
// we provide pre-defined mock files that represent what an actual .xlsx upload
// would parse into. The expected columns are displayed explicitly in the UI.
//
// In production, replace MOCK_FILES with actual DocumentPicker + xlsx parsing.

const MOCK_FILES = [
  {
    name: 'students_batch_2021_csea.xlsx',
    description: '15 rows — 13 valid, 1 invalid (missing name), 1 duplicate',
    rows: [
      { RegNo: '710021104001', FullName: 'Arjun Krishnamurthy', Email: 'arjun.k@student.edu', Phone: '9876543201', ParentPhone: '9876543200' },
      { RegNo: '710021104002', FullName: 'Bhavya Rajendran', Email: 'bhavya.r@student.edu', Phone: '9876543202', ParentPhone: '9876543203' },
      { RegNo: '710021104003', FullName: 'Chitra Subramaniam', Email: 'chitra.s@student.edu', Phone: '9876543204', ParentPhone: '9876543205' },
      { RegNo: '710021104004', FullName: 'Dinesh Prakash', Email: 'dinesh.p@student.edu', Phone: '9876543206', ParentPhone: '9876543207' },
      { RegNo: '710021104005', FullName: 'Elan Selvam', Email: 'elan.s@student.edu', Phone: '9876543208', ParentPhone: '9876543209' },
      { RegNo: '710021104006', FullName: 'Fathima Noor', Email: 'fathima.n@student.edu', Phone: '9876543210', ParentPhone: '9876543211' },
      { RegNo: '710021104007', FullName: '', Email: 'ghost@student.edu', Phone: '9876543212', ParentPhone: '9876543213' }, // Invalid: missing name
      { RegNo: '710021104008', FullName: 'Harish Sundaram', Email: 'harish.s@student.edu', Phone: '9876543214', ParentPhone: '9876543215' },
      { RegNo: '710021104009', FullName: 'Indhu Priya', Email: 'indhu.p@student.edu', Phone: '9876543216', ParentPhone: '9876543217' },
      { RegNo: '710021104010', FullName: 'Jayanthi Murugan', Email: 'jayanthi.m@student.edu', Phone: '9876543218', ParentPhone: '9876543219' },
      { RegNo: '710021104011', FullName: 'Karthik Raj', Email: 'karthik.r@student.edu', Phone: '9876543220', ParentPhone: '9876543221' },
      { RegNo: '710021104012', FullName: 'Lavanya Natarajan', Email: 'lavanya.n@student.edu', Phone: '9876543222', ParentPhone: '9876543223' },
      { RegNo: '710021104013', FullName: 'Manoj Bose', Email: 'manoj.b@student.edu', Phone: '9876543224', ParentPhone: '9876543225' },
      { RegNo: '710021104014', FullName: 'Nithya Priya', Email: 'nithya.p@student.edu', Phone: '9876543226', ParentPhone: '9876543227' },
      { RegNo: '710021104001', FullName: 'Arjun Krishnamurthy (dup)', Email: 'dup@student.edu', Phone: '9876543228', ParentPhone: '9876543229' }, // Duplicate regNo
    ],
  },
  {
    name: 'transfer_students_sept.xlsx',
    description: '5 rows — all valid',
    rows: [
      { RegNo: '710020104050', FullName: 'Pradeep Venkatesh', Email: 'pradeep.v@student.edu', Phone: '9876540001', ParentPhone: '9876540002' },
      { RegNo: '710020104051', FullName: 'Queenie Mary', Email: 'queenie.m@student.edu', Phone: '9876540003', ParentPhone: '9876540004' },
      { RegNo: '710020104052', FullName: 'Ramesh Krishnan', Email: 'ramesh.k@student.edu', Phone: '9876540005', ParentPhone: '9876540006' },
      { RegNo: '710020104053', FullName: 'Surya Shankar', Email: 'surya.s@student.edu', Phone: '9876540007', ParentPhone: '9876540008' },
      { RegNo: '710020104054', FullName: 'Tamil Selvan', Email: 'tamil.s@student.edu', Phone: '9876540009', ParentPhone: '9876540010' },
    ],
  },
];

type Step = 'SELECT' | 'PREVIEW' | 'CONFIRM' | 'DONE';

export const CCImportScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const { googleSheetConfig, isSheetSyncing, lastSheetSyncResult, syncGoogleSheet } = useAttendance();
  const [step, setStep] = useState<Step>('SELECT');
  const [selectedFileIdx, setSelectedFileIdx] = useState<number | null>(null);
  const [session, setSession] = useState<ImportSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [sectionId, setSectionId] = useState('sec-3-dept-cse-a'); // CC assignment sectionId
  const [classLabel] = useState('CSE III-A');
  const [sheetModalVisible, setSheetModalVisible] = useState(false);

  const handleSelectFile = async (idx: number) => {
    setSelectedFileIdx(idx);
    setLoading(true);
    try {
      const file = MOCK_FILES[idx];
      const preview = await mockCCService.previewImport(
        currentUser!.staffId,
        sectionId,
        classLabel,
        file.rows
      );
      setSession(preview);
      setStep('PREVIEW');
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!session) return;
    setLoading(true);
    try {
      const result = await mockCCService.confirmImport(currentUser!.staffId, session.id);
      setStep('DONE');
      Alert.alert('Import Complete', `${result.imported} students imported successfully.`);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStep('SELECT');
    setSelectedFileIdx(null);
    setSession(null);
  };

  // ─── Step: SELECT ──────────────────────────────────────────────────────────
  if (step === 'SELECT') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Live Google Sheets Integration Card */}
        <View style={[styles.infoCard, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', borderWidth: 1.5 }]}>
          <View style={styles.infoTitleRow}>
            <Ionicons name="logo-google" size={20} color="#16A34A" />
            <Text style={[styles.infoTitle, { color: '#15803D' }]}>Live Google Sheets Integration</Text>
          </View>
          <Text style={[styles.infoSub, { color: '#166534' }]}>
            Connect your Google Form responses sheet to auto-sync and allocate students across all classes and sections in real-time.
          </Text>
          
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, paddingVertical: 6 }}>
            <View>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#14532D' }}>
                {googleSheetConfig?.totalSyncedStudents || 10} Students Synced
              </Text>
              <Text style={{ fontSize: 11, color: '#15803D' }}>
                Auto-allocated into {googleSheetConfig?.allocatedClassesCount || 6} Classes
              </Text>
            </View>
            <TouchableOpacity
              style={{
                backgroundColor: '#16A34A',
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 8,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
              }}
              onPress={() => setSheetModalVisible(true)}
            >
              <Ionicons name="sync-outline" size={15} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>Open Sync Manager</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Expected columns */}
        <View style={styles.infoCard}>
          <View style={styles.infoTitleRow}>
            <Ionicons name="document-text-outline" size={18} color={Colors.primaryLight} />
            <Text style={styles.infoTitle}>Expected Columns (Excel/Sheet)</Text>
          </View>
          <Text style={styles.infoSub}>Your spreadsheet must contain these column headers:</Text>
          <View style={styles.columnsRow}>
            {['RegNo', 'FullName', 'Department', 'Section', 'Academic Year', 'Phone', 'ParentPhone'].map((col) => (
              <View key={col} style={styles.colBadge}>
                <Text style={styles.colBadgeText}>{col}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.infoNote}>
            RegNo and FullName are required. Department, Section, and Academic Year will automatically allocate students to their exact classroom.
          </Text>
        </View>

        <Text style={styles.sectionHeader}>Select a Mock File or Google Sheet</Text>
        {MOCK_FILES.map((f, i) => (
          <TouchableOpacity
            key={i}
            style={styles.fileCard}
            onPress={() => handleSelectFile(i)}
            activeOpacity={0.75}
          >
            <View style={styles.fileIconWrap}>
              <Ionicons name="document-attach-outline" size={24} color={Colors.primary} />
            </View>
            <View style={styles.fileInfo}>
              <Text style={styles.fileName}>{f.name}</Text>
              <Text style={styles.fileDesc}>{f.description}</Text>
            </View>
            {loading && selectedFileIdx === i ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            )}
          </TouchableOpacity>
        ))}

        <GoogleSheetSyncModal
          visible={sheetModalVisible}
          onClose={() => setSheetModalVisible(false)}
        />
      </ScrollView>
    );
  }

  // ─── Step: PREVIEW ─────────────────────────────────────────────────────────
  if (step === 'PREVIEW' && session) {
    return (
      <View style={styles.container}>
        <View style={styles.previewHeader}>
          <View style={styles.previewSummaryRow}>
            <SummaryPill label="Total" value={session.totalRows} color={Colors.primary} />
            <SummaryPill label="Valid" value={session.validRows} color={Colors.presentDark} />
            <SummaryPill label="Invalid" value={session.invalidRows} color={Colors.absentDark} />
            <SummaryPill label="Duplicate" value={session.duplicateRows} color={Colors.amber} />
          </View>
          <Text style={styles.previewNote}>
            Only VALID rows will be imported. Review errors below.
          </Text>
        </View>

        <FlatList
          data={session.rows}
          keyExtractor={(r) => `${r.rowIndex}`}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item }) => <ImportRowCard row={item} />}
        />

        {/* Action bar */}
        <View style={styles.previewActions}>
          <TouchableOpacity style={styles.cancelBtn} onPress={handleReset}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
          {session.validRows > 0 ? (
            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={() => setStep('CONFIRM')}
            >
              <Ionicons name="cloud-upload-outline" size={18} color={Colors.surface} />
              <Text style={styles.confirmBtnText}>Import {session.validRows} Valid Rows</Text>
            </TouchableOpacity>
          ) : (
            <View style={[styles.confirmBtn, { opacity: 0.4 }]}>
              <Text style={styles.confirmBtnText}>No Valid Rows</Text>
            </View>
          )}
        </View>
      </View>
    );
  }

  // ─── Step: CONFIRM ─────────────────────────────────────────────────────────
  if (step === 'CONFIRM' && session) {
    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.confirmCard}>
            <Ionicons name="warning-outline" size={40} color={Colors.pending} style={{ alignSelf: 'center', marginBottom: 12 }} />
            <Text style={styles.confirmTitle}>Confirm Import</Text>
            <Text style={styles.confirmDesc}>
              You are about to import {session.validRows} student{session.validRows !== 1 ? 's' : ''} into{' '}
              <Text style={{ fontWeight: '800' }}>{session.classLabel}</Text>.
              {'\n\n'}
              {session.invalidRows > 0 && `${session.invalidRows} invalid row${session.invalidRows !== 1 ? 's' : ''} will be skipped. `}
              {session.duplicateRows > 0 && `${session.duplicateRows} duplicate${session.duplicateRows !== 1 ? 's' : ''} will be skipped. `}
              {'\n\n'}
              This action cannot be easily undone. Please confirm.
            </Text>
            <TouchableOpacity
              style={[styles.confirmBtn, { marginTop: 20 }, loading && styles.confirmBtnDisabled]}
              onPress={handleConfirm}
              disabled={loading}
            >
              {loading ? <ActivityIndicator size="small" color={Colors.surface} /> : (
                <>
                  <Ionicons name="checkmark-done-outline" size={18} color={Colors.surface} />
                  <Text style={styles.confirmBtnText}>Confirm & Import</Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setStep('PREVIEW')}>
              <Text style={styles.cancelBtnText}>Back to Preview</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ─── Step: DONE ────────────────────────────────────────────────────────────
  return (
    <View style={[styles.container, styles.center]}>
      <Ionicons name="checkmark-circle" size={72} color={Colors.presentDark} />
      <Text style={styles.doneTitle}>Import Complete!</Text>
      <Text style={styles.doneSub}>
        {session?.validRows} student{session?.validRows !== 1 ? 's' : ''} added to {session?.classLabel}.
      </Text>
      <TouchableOpacity style={[styles.confirmBtn, { marginTop: 24 }]} onPress={handleReset}>
        <Ionicons name="arrow-back-outline" size={18} color={Colors.surface} />
        <Text style={styles.confirmBtnText}>Import Another File</Text>
      </TouchableOpacity>
    </View>
  );
};

// ─── Expected Columns (from mockCCService, re-exposed for UI) ────────────────
const MockCCServiceHelper = { EXPECTED_COLUMNS: ['RegNo', 'FullName', 'Email', 'Phone', 'ParentPhone'] };

// ─── Sub-components ───────────────────────────────────────────────────────────

const SummaryPill: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <View style={[summaryStyles.pill, { borderColor: `${color}40` }]}>
    <Text style={[summaryStyles.val, { color }]}>{value}</Text>
    <Text style={summaryStyles.label}>{label}</Text>
  </View>
);

const summaryStyles = StyleSheet.create({
  pill: { flex: 1, alignItems: 'center', borderWidth: 1, borderRadius: 10, paddingVertical: 8 },
  val: { fontSize: 18, fontWeight: '800' },
  label: { fontSize: 10, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', marginTop: 2 },
});

const ImportRowCard: React.FC<{ row: ImportedStudentRow }> = ({ row }) => {
  const bg = row.status === 'VALID' ? Colors.presentSoft : row.status === 'DUPLICATE' ? Colors.amberSoft : Colors.absentSoft;
  const border = row.status === 'VALID' ? Colors.presentBorder : row.status === 'DUPLICATE' ? Colors.pendingBorder : Colors.absentBorder;
  const statusColor = row.status === 'VALID' ? Colors.presentDark : row.status === 'DUPLICATE' ? Colors.amber : Colors.absentDark;

  return (
    <View style={[rowStyles.card, { backgroundColor: bg, borderColor: border }]}>
      <View style={rowStyles.header}>
        <Text style={rowStyles.idx}>Row {row.rowIndex}</Text>
        <View style={[rowStyles.statusPill, { backgroundColor: `${statusColor}20`, borderColor: `${statusColor}40` }]}>
          <Text style={[rowStyles.statusText, { color: statusColor }]}>{row.status}</Text>
        </View>
      </View>
      <Text style={rowStyles.name}>{row.fullName || '(no name)'}</Text>
      <Text style={rowStyles.regNo}>{row.regNo || '(no reg no)'}</Text>
      {row.errors.map((e, i) => (
        <View key={i} style={rowStyles.errorRow}>
          <Ionicons name="alert-circle-outline" size={12} color={Colors.absentDark} />
          <Text style={rowStyles.errorText}>{e}</Text>
        </View>
      ))}
    </View>
  );
};

const rowStyles = StyleSheet.create({
  card: { marginHorizontal: 16, marginVertical: 6, borderRadius: 12, padding: 12, borderWidth: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  idx: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  statusText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  name: { fontSize: 14, fontWeight: '600', color: Colors.text },
  regNo: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  errorText: { fontSize: 11, color: Colors.absentDark, flex: 1 },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 40 },
  center: { justifyContent: 'center', alignItems: 'center', padding: 30 },

  infoCard: { backgroundColor: Colors.surface, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: Colors.border },
  infoTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  infoTitle: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  infoSub: { fontSize: 12, color: Colors.textSecondary, marginBottom: 10 },
  columnsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  colBadge: { backgroundColor: Colors.primarySoft, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: Colors.submittedBorder },
  colBadgeText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  infoNote: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },

  sectionHeader: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 },

  fileCard: { backgroundColor: Colors.surface, borderRadius: 14, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderColor: Colors.border, elevation: 1 },
  fileIconWrap: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  fileInfo: { flex: 1 },
  fileName: { fontSize: 14, fontWeight: '700', color: Colors.text },
  fileDesc: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  previewHeader: { backgroundColor: Colors.surface, padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  previewSummaryRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  previewNote: { fontSize: 12, color: Colors.textSecondary },

  previewActions: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border, flexDirection: 'row', padding: 16, gap: 12 },

  cancelBtn: { flex: 1, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  cancelBtnText: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary },

  confirmBtn: { flex: 1, backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  confirmBtnDisabled: { opacity: 0.6 },
  confirmBtnText: { fontSize: 14, fontWeight: '700', color: Colors.surface },

  confirmCard: { backgroundColor: Colors.surface, borderRadius: 18, padding: 24, borderWidth: 1, borderColor: Colors.border },
  confirmTitle: { fontSize: 20, fontWeight: '800', color: Colors.text, textAlign: 'center', marginBottom: 12 },
  confirmDesc: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22, textAlign: 'center' },

  doneTitle: { fontSize: 22, fontWeight: '800', color: Colors.text, marginTop: 20 },
  doneSub: { fontSize: 14, color: Colors.textSecondary, marginTop: 8, textAlign: 'center' },
});
