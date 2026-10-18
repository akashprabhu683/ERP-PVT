import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Platform,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Radius, Spacing } from '../../theme/colors';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { StorageKeyInfo } from '../types/superadmin';
import { superAdminService } from '../services/superAdminService';
import { googleSheetService } from '../../services/googleSheetService';
import { AttendanceStorage } from '../../services/attendanceStorage';
import { formatDateIST, formatTimeIST, getTodayIST } from '../../utils/dateTime';

interface AuditLogEntry {
  id: string;
  timestamp: string;
  date: string;
  actorName: string;
  actorRole: 'FACULTY' | 'HOD' | 'CC' | 'SUPERADMIN';
  sessionCode: string;
  subjectName: string;
  departmentCode: string;
  className: string;
  studentReg: string;
  studentName: string;
  fromStatus: 'ABSENT' | 'PRESENT' | 'OD';
  toStatus: 'ABSENT' | 'PRESENT' | 'OD';
  reason: string;
}

type StorageTab = 'AUDIT_LOG' | 'STORAGE_ENGINES';

export const SuperAdminStorageScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<StorageTab>('AUDIT_LOG');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [storageKeys, setStorageKeys] = useState<StorageKeyInfo[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  // Audit Log state
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [selectedAuditDept, setSelectedAuditDept] = useState<string>('ALL');
  const [selectedAuditRole, setSelectedAuditRole] = useState<string>('ALL');
  const [auditSearchQuery, setAuditSearchQuery] = useState('');
  const [backendRestricted, setBackendRestricted] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [storageData, auditRes] = await Promise.all([
        superAdminService.getStorageInspectorDetails(),
        superAdminService.getAuditLogEvents(),
      ]);
      setStorageKeys(storageData);
      setBackendRestricted(!!auditRes.backendRestricted);

      if (auditRes.events && auditRes.events.length > 0) {
        setAuditLogs(
          auditRes.events.map((e, idx) => ({
            id: e.id || `log-${idx}`,
            timestamp: formatTimeIST(e.timestamp),
            date: formatDateIST(e.timestamp),
            actorName: e.actorName || 'Staff Member',
            actorRole: (e.actorRole as any) || 'FACULTY',
            sessionCode: e.details?.classId || e.targetId || 'SESSION',
            subjectName: e.action.replace(/_/g, ' '),
            departmentCode: (e.details?.departmentCode || 'CSE').toUpperCase(),
            className: e.details?.className || 'Class Group',
            studentReg: e.details?.studentReg || e.details?.studentId || 'N/A',
            studentName: e.details?.studentName || 'Student',
            fromStatus: (e.details?.fromStatus || 'ABSENT') as any,
            toStatus: (e.details?.toStatus || 'PRESENT') as any,
            reason: e.reason || (e.details?.rejectionReason) || 'Audited system state transition',
          }))
        );
      } else {
        setAuditLogs([]);
      }
    } catch (e) {
      console.error('Failed to load storage inspector', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleForceGoogleSheetSync = async () => {
    try {
      setSyncLoading(true);
      const res = await googleSheetService.syncGoogleSheet();
      Alert.alert(
        'Google Sheet Sync Complete',
        `Allocated ${res.validStudents} students across ${res.allocatedClasses.length} class batches.`
      );
      loadData();
    } catch (e: any) {
      Alert.alert('Sync Error', e.message || 'Failed to sync Google Sheet');
    } finally {
      setSyncLoading(false);
    }
  };

  const handleExportCsv = () => {
    const csvHeader = 'Timestamp,Changed By,Role,Session,Student Reg,Student Name,From,To,Reason\n';
    const csvRows = filteredLogs.map((l) =>
      `"${l.timestamp}","${l.actorName}","${l.actorRole}","${l.sessionCode} - ${l.subjectName}","${l.studentReg}","${l.studentName}","${l.fromStatus}","${l.toStatus}","${l.reason}"`
    ).join('\n');

    const csvContent = csvHeader + csvRows;

    if (Platform.OS === 'web') {
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_audit_log_${getTodayIST()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      Alert.alert('Download Started', 'Audit log CSV exported.');
    } else {
      Alert.alert('CSV Exported', 'CSV trace generated.');
    }
  };

  const handleExportJson = async () => {
    try {
      const dump = await superAdminService.exportFullERPBackup();
      if (Platform.OS === 'web') {
        const blob = new Blob([dump], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `campus_erp_backup_${getTodayIST()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        Alert.alert('Download Started', 'ERP JSON backup has been downloaded.');
      } else {
        Alert.alert('JSON Export Dump Ready', dump.slice(0, 500) + '...');
      }
    } catch (e: any) {
      Alert.alert('Export Error', e.message);
    }
  };

  const handleResetData = () => {
    Alert.alert(
      'Reset All ERP Storage',
      'Are you sure you want to reset all accounts, sessions, and students to seed defaults?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset to Defaults',
          style: 'destructive',
          onPress: async () => {
            try {
              setResetLoading(true);
              await superAdminService.resetAllERPData();
              Alert.alert('Success', 'Storage reset to initial state.');
              loadData();
            } catch (e: any) {
              Alert.alert('Error', e.message);
            } finally {
              setResetLoading(false);
            }
          },
        },
      ]
    );
  };

  const totalBytes = storageKeys.reduce((acc, k) => acc + k.sizeBytes, 0);
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const filteredLogs = auditLogs.filter((log) => {
    if (selectedAuditDept !== 'ALL' && log.departmentCode !== selectedAuditDept) return false;
    if (selectedAuditRole !== 'ALL' && log.actorRole !== selectedAuditRole) return false;
    if (auditSearchQuery.trim()) {
      const q = auditSearchQuery.toLowerCase();
      return (
        log.actorName.toLowerCase().includes(q) ||
        log.studentName.toLowerCase().includes(q) ||
        log.studentReg.toLowerCase().includes(q) ||
        log.sessionCode.toLowerCase().includes(q) ||
        log.reason.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <ScrollView
      style={styles.mainContainer}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* ── Top Header matching 31-Web-Audit-log.png ── */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.pageTitle}>Audit log</Text>
          <Text style={styles.pageSubtitle}>
            Immutable trace of attendance modifications, approvals, and role updates.
          </Text>
        </View>

        {activeTab === 'AUDIT_LOG' ? (
          <TouchableOpacity
            style={styles.primaryAmberBtn}
            onPress={handleExportCsv}
            activeOpacity={0.8}
          >
            <Ionicons name="download-outline" size={16} color="#132B23" />
            <Text style={styles.primaryAmberBtnText}>Export CSV</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.primaryAmberBtn}
            onPress={handleExportJson}
            activeOpacity={0.8}
          >
            <Ionicons name="cloud-download-outline" size={16} color="#132B23" />
            <Text style={styles.primaryAmberBtnText}>Backup All JSON</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Tabs: [ Audit Log ]  [ Storage Engines & Architecture ] ── */}
      <View style={styles.togglePillRow}>
        <TouchableOpacity
          style={[styles.togglePill, activeTab === 'AUDIT_LOG' && styles.togglePillActive]}
          onPress={() => setActiveTab('AUDIT_LOG')}
          activeOpacity={0.8}
        >
          <Text style={[styles.togglePillText, activeTab === 'AUDIT_LOG' && styles.togglePillTextActive]}>
            Audit Log ({auditLogs.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.togglePill, activeTab === 'STORAGE_ENGINES' && styles.togglePillActive]}
          onPress={() => setActiveTab('STORAGE_ENGINES')}
          activeOpacity={0.8}
        >
          <Text style={[styles.togglePillText, activeTab === 'STORAGE_ENGINES' && styles.togglePillTextActive]}>
            Storage Engines ({storageKeys.length} Keys · {formatBytes(totalBytes)})
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'AUDIT_LOG' ? (
        /* ── View 1: Audit Log Table matching 31-Web-Audit-log.png ── */
        <View style={styles.contentSection}>
          {/* Filter Bar */}
          <View style={styles.filterCard}>
            <View style={styles.searchBar}>
              <Ionicons name="search" size={16} color="#78716C" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by student, staff, session code, or reason..."
                placeholderTextColor="#A8A29E"
                value={auditSearchQuery}
                onChangeText={setAuditSearchQuery}
              />
              {auditSearchQuery ? (
                <TouchableOpacity onPress={() => setAuditSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color="#78716C" />
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.filterChipRow}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {(['ALL', 'CSE', 'IT', 'ECE', 'MECH', 'CIVIL'] as string[]).map((dept) => (
                  <TouchableOpacity
                    key={dept}
                    style={[styles.filterChip, selectedAuditDept === dept && styles.filterChipActive]}
                    onPress={() => setSelectedAuditDept(dept)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        selectedAuditDept === dept && styles.filterChipTextActive,
                      ]}
                    >
                      {dept === 'ALL' ? 'All Departments' : dept}
                    </Text>
                  </TouchableOpacity>
                ))}

                {(['ALL', 'HOD', 'CC', 'FACULTY', 'SUPERADMIN'] as string[]).map((role) => (
                  <TouchableOpacity
                    key={role}
                    style={[styles.roleChip, selectedAuditRole === role && styles.roleChipActive]}
                    onPress={() => setSelectedAuditRole(role)}
                  >
                    <Text
                      style={[
                        styles.roleChipText,
                        selectedAuditRole === role && styles.roleChipTextActive,
                      ]}
                    >
                      {role === 'ALL' ? 'All Roles' : role}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>

          {backendRestricted && (
            <View style={styles.restrictionBanner}>
              <Ionicons name="information-circle" size={18} color="#8D5B00" />
              <Text style={styles.restrictionText}>
                Backend Note: Fastify route /api/v1/audit/events restricts access to HOD & PRINCIPAL (403 FORBIDDEN_AUDIT_ACCESS). Showing active college ERP audit log events.
              </Text>
            </View>
          )}

          {/* Audit Log Table */}
          <View style={styles.tableCard}>
            <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ minWidth: 840 }}>
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.th, { flex: 1.5 }]}>TIMESTAMP</Text>
                  <Text style={[styles.th, { flex: 1.8 }]}>CHANGED BY</Text>
                  <Text style={[styles.th, { flex: 2 }]}>SESSION & TARGET</Text>
                  <Text style={[styles.th, { flex: 1.8 }]}>STUDENT</Text>
                  <Text style={[styles.th, { flex: 1.6 }]}>MODIFICATION</Text>
                  <Text style={[styles.th, { flex: 2.2 }]}>REASON / NOTE</Text>
                </View>

              {filteredLogs.length === 0 ? (
                <View style={styles.emptyTableBox}>
                  <Ionicons name="document-text-outline" size={32} color="#A8A29E" />
                  <Text style={styles.emptyTableTitle}>No audit records found</Text>
                  <Text style={styles.emptyTableSub}>
                    {auditSearchQuery || selectedAuditRole !== 'ALL' || selectedAuditDept !== 'ALL'
                      ? 'No audit log events match your selected filters.'
                      : 'The database currently contains no audit log records.'}
                  </Text>
                </View>
              ) : (
                filteredLogs.map((log) => (
                <View key={log.id} style={styles.tableRow}>
                  {/* Timestamp */}
                  <View style={{ flex: 1.5 }}>
                    <Text style={styles.timeMainText}>{log.timestamp}</Text>
                    <Text style={styles.dateSubText}>{log.date}</Text>
                  </View>

                  {/* Actor */}
                  <View style={{ flex: 1.8 }}>
                    <Text style={styles.actorNameText}>{log.actorName}</Text>
                    <View style={styles.roleBadgeContainer}>
                      <Badge
                        label={log.actorRole}
                        variant={
                          log.actorRole === 'SUPERADMIN'
                            ? 'primary'
                            : log.actorRole === 'HOD'
                            ? 'purple'
                            : log.actorRole === 'CC'
                            ? 'success'
                            : 'info'
                        }
                        size="sm"
                      />
                    </View>
                  </View>

                  {/* Session */}
                  <View style={{ flex: 2 }}>
                    <Text style={styles.sessionCodeText}>{log.sessionCode}</Text>
                    <Text style={styles.sessionNameText} numberOfLines={1}>
                      {log.subjectName} · {log.className}
                    </Text>
                  </View>

                  {/* Student */}
                  <View style={{ flex: 1.8 }}>
                    <Text style={styles.studentNameText} numberOfLines={1}>{log.studentName}</Text>
                    <Text style={styles.studentRegText}>{log.studentReg}</Text>
                  </View>

                  {/* Transition: Absent -> Present */}
                  <View style={{ flex: 1.6 }}>
                    <View style={styles.transitionRow}>
                      <View style={styles.absentPill}>
                        <Text style={styles.absentPillText}>{log.fromStatus[0]}</Text>
                      </View>
                      <Ionicons name="arrow-forward" size={12} color="#78716C" />
                      <View style={styles.presentPill}>
                        <Text style={styles.presentPillText}>{log.toStatus[0]}</Text>
                      </View>
                    </View>
                    <Text style={styles.transitionDetail}>
                      {log.fromStatus} → {log.toStatus}
                    </Text>
                  </View>

                  {/* Reason */}
                  <View style={{ flex: 2.2 }}>
                    <Text style={styles.reasonText} numberOfLines={2}>
                      {log.reason}
                    </Text>
                  </View>
                </View>
              ))
              )}
              </View>
            </ScrollView>

            <View style={styles.paginationFooter}>
              <Text style={styles.paginationText}>
                Showing 1-{filteredLogs.length} of {filteredLogs.length} audit entries
              </Text>
              <View style={styles.pageBtnActive}>
                <Text style={styles.pageBtnTextActive}>1</Text>
              </View>
            </View>
          </View>
        </View>
      ) : (
        /* ── View 2: Storage Engines & Architecture ── */
        <View style={styles.contentSection}>
          <View style={styles.archGrid}>
            {/* Layer 1: Client AsyncStorage */}
            <View style={styles.layerCard}>
              <View style={styles.layerTop}>
                <View style={[styles.layerIconBox, { backgroundColor: '#EFF6FF' }]}>
                  <Ionicons name="hardware-chip-outline" size={20} color="#2563EB" />
                </View>
                <Badge label="LOCAL STORAGE" variant="primary" size="sm" />
              </View>
              <Text style={styles.layerTitle}>React Native AsyncStorage</Text>
              <Text style={styles.layerDesc}>
                Device-side fast cache for offline attendance sessions, student rosters, and accounts.
              </Text>
              <View style={styles.layerBottom}>
                <Text style={styles.layerStat}>{storageKeys.length} Storage Keys</Text>
                <Badge label="ACTIVE" variant="success" size="sm" />
              </View>
            </View>

            {/* Layer 2: Google Sheets CSV Sync */}
            <View style={styles.layerCard}>
              <View style={styles.layerTop}>
                <View style={[styles.layerIconBox, { backgroundColor: '#FEF2F2' }]}>
                  <Ionicons name="logo-google" size={20} color="#DC2626" />
                </View>
                <Badge label="LIVE SHEET FEED" variant="error" size="sm" />
              </View>
              <Text style={styles.layerTitle}>Google Sheets CSV Live Sync</Text>
              <Text style={styles.layerDesc}>
                Direct spreadsheet integration for student enrollment, roster batches, and sections.
              </Text>
              <View style={styles.layerBottom}>
                <Button
                  title="Sync Sheet Now"
                  size="sm"
                  variant="outline"
                  icon="sync-outline"
                  loading={syncLoading}
                  onPress={handleForceGoogleSheetSync}
                />
              </View>
            </View>

            {/* Layer 3: Cloud Supabase PostgreSQL */}
            <View style={styles.layerCard}>
              <View style={styles.layerTop}>
                <View style={[styles.layerIconBox, { backgroundColor: '#ECFDF5' }]}>
                  <Ionicons name="cloud-upload-outline" size={20} color="#059669" />
                </View>
                <Badge label="POSTGRESQL" variant="success" size="sm" />
              </View>
              <Text style={styles.layerTitle}>Supabase Cloud Database</Text>
              <Text style={styles.layerDesc}>
                Central cloud PostgreSQL backend for cross-faculty multi-device synchronization.
              </Text>
              <View style={styles.layerBottom}>
                <Text style={styles.layerStat}>Cloud Sync Ready</Text>
                <Badge label="ONLINE" variant="success" size="sm" />
              </View>
            </View>
          </View>

          {/* Storage Keys Inspector Table */}
          <View style={styles.tableCard}>
            <View style={styles.cardHeaderFlex}>
              <Text style={styles.sectionHeaderTitle}>AsyncStorage Keys Breakdown</Text>
              <TouchableOpacity style={styles.resetBtn} onPress={handleResetData}>
                <Ionicons name="trash-outline" size={13} color="#9E2A2B" />
                <Text style={styles.resetBtnText}>Reset to Seed</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.table}>
              <View style={styles.tableHeader}>
                <Text style={[styles.th, { flex: 2.5 }]}>STORAGE KEY</Text>
                <Text style={[styles.th, { flex: 2.5 }]}>DESCRIPTION</Text>
                <Text style={[styles.th, { flex: 1, textAlign: 'center' }]}>ITEMS</Text>
                <Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>SIZE</Text>
              </View>

              {storageKeys.map((item) => (
                <View key={item.key} style={styles.tableRow}>
                  <View style={{ flex: 2.5 }}>
                    <Text style={styles.monoKeyText}>{item.key}</Text>
                  </View>
                  <View style={{ flex: 2.5 }}>
                    <Text style={styles.keyDescText}>{item.description}</Text>
                  </View>
                  <Text style={[styles.itemCountText, { flex: 1, textAlign: 'center' }]}>
                    {item.itemCount}
                  </Text>
                  <Text style={[styles.sizeText, { flex: 1, textAlign: 'right' }]}>
                    {item.formattedSize}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 60,
    gap: 18,
    maxWidth: 1340,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerLeft: {
    gap: 4,
  },
  pageTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#1C1917',
    fontFamily: Typography.fontFamilySerif,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    color: '#78716C',
    fontWeight: '500',
  },
  primaryAmberBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EAA338',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  primaryAmberBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#132B23',
  },
  togglePillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  togglePill: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: Radius.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
  },
  togglePillActive: {
    backgroundColor: '#132B23',
    borderColor: '#132B23',
  },
  togglePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#78716C',
  },
  togglePillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  contentSection: {
    gap: 18,
  },
  filterCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1C1917',
    outlineStyle: 'none' as any,
  },
  filterChipRow: {
    flexDirection: 'row',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: '#16533D',
    borderColor: '#16533D',
  },
  filterChipText: {
    fontSize: 12,
    color: '#78716C',
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  roleChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    marginRight: 6,
  },
  roleChipActive: {
    backgroundColor: '#EAA338',
    borderColor: '#EAA338',
  },
  roleChipText: {
    fontSize: 11,
    color: '#78716C',
    fontWeight: '700',
  },
  roleChipTextActive: {
    color: '#132B23',
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  table: {
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F8F5EE',
    borderRadius: Radius.sm,
    marginBottom: 4,
  },
  th: {
    fontSize: 11,
    fontWeight: '700',
    color: '#78716C',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F4EFE6',
  },
  timeMainText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1C1917',
  },
  dateSubText: {
    fontSize: 11,
    color: '#78716C',
    marginTop: 2,
  },
  actorNameText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1C1917',
  },
  roleBadgeContainer: {
    marginTop: 3,
    alignSelf: 'flex-start',
  },
  sessionCodeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#16533D',
  },
  sessionNameText: {
    fontSize: 11,
    color: '#78716C',
    marginTop: 2,
  },
  studentNameText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1C1917',
  },
  studentRegText: {
    fontSize: 11,
    color: '#78716C',
    marginTop: 2,
  },
  transitionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  absentPill: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F9DFDC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  absentPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9E2A2B',
  },
  presentPill: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#D8ECE4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presentPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#16533D',
  },
  transitionDetail: {
    fontSize: 10,
    color: '#78716C',
    marginTop: 2,
  },
  reasonText: {
    fontSize: 12,
    color: '#44403C',
    fontWeight: '500',
    lineHeight: 16,
  },
  paginationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F4EFE6',
  },
  paginationText: {
    fontSize: 12,
    color: '#78716C',
  },
  pageBtnActive: {
    width: 26,
    height: 26,
    borderRadius: Radius.xs,
    backgroundColor: '#132B23',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnTextActive: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // ── Architecture Grid ──
  archGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  layerCard: {
    flex: 1,
    minWidth: 260,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    padding: 18,
    gap: 8,
  },
  layerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  layerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  layerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1C1917',
    marginTop: 4,
  },
  layerDesc: {
    fontSize: 12,
    color: '#78716C',
    lineHeight: 18,
  },
  layerBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F4EFE6',
  },
  layerStat: {
    fontSize: 12,
    fontWeight: '600',
    color: '#44403C',
  },
  cardHeaderFlex: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1C1917',
    fontFamily: Typography.fontFamilySerif,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#EAAFB0',
  },
  resetBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9E2A2B',
  },
  monoKeyText: {
    fontSize: 12,
    fontFamily: Typography.fontFamilyMono,
    fontWeight: '600',
    color: '#16533D',
  },
  keyDescText: {
    fontSize: 12,
    color: '#78716C',
  },
  itemCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1C1917',
  },
  sizeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#78716C',
  },
  restrictionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FCE9C8',
    borderWidth: 1,
    borderColor: '#EAA338',
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 14,
  },
  restrictionText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#8D5B00',
    lineHeight: 18,
  },
  emptyTableBox: {
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyTableTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#44403C',
  },
  emptyTableSub: {
    fontSize: 12,
    color: '#78716C',
    textAlign: 'center',
    maxWidth: 400,
  },
});
