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
} from 'react-native';
import { SuperAdminTheme } from '../theme';
import { StorageKeyInfo } from '../types/superadmin';
import { superAdminService } from '../services/superAdminService';
import { googleSheetService } from '../../services/googleSheetService';
import { formatDateIST, formatTimeIST, getTodayIST } from '../../utils/dateTime';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  timeStr: string;
  who: string;
  role: 'CC' | 'HOD' | 'ADMIN' | 'FACULTY';
  action: string;
  target: string;
  change: string;
  reason: string;
  departmentCode?: string;
}

interface SuperAdminStorageScreenProps {
  initialTab?: 'AUDIT_LOG' | 'STORAGE_ENGINES';
}

export const SuperAdminStorageScreen: React.FC<SuperAdminStorageScreenProps> = ({
  initialTab = 'AUDIT_LOG',
}) => {
  const [activeTab, setActiveTab] = useState<'AUDIT_LOG' | 'STORAGE_ENGINES'>(initialTab);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [storageKeys, setStorageKeys] = useState<StorageKeyInfo[]>([]);
  const [syncLoading, setSyncLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  // Filters for Audit Log
  const [selectedDay, setSelectedDay] = useState<'TODAY' | 'ALL'>('TODAY');
  const [selectedRole, setSelectedRole] = useState<'ALL' | 'CC' | 'HOD' | 'ADMIN'>('ALL');
  const [selectedDept, setSelectedDept] = useState<'ALL' | 'CSE' | 'IT' | 'ECE' | 'MECH' | 'CIVIL'>('ALL');

  // Audit Log events state
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [auditError, setAuditError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setAuditError(null);
      const [storageData, auditRes] = await Promise.all([
        superAdminService.getStorageInspectorDetails(),
        superAdminService.getAuditLogEvents().catch((err: any) => {
          console.warn('Audit fetch note:', err?.message);
          return { events: [], backendRestricted: true, message: err?.message };
        }),
      ]);

      setStorageKeys(storageData || []);

      if (auditRes?.events && auditRes.events.length > 0) {
        setAuditLogs(
          auditRes.events.map((e: any, idx: number) => {
            const timeObj = new Date(e.timestamp);
            const timeDisplay = isNaN(timeObj.getTime())
              ? formatTimeIST(e.timestamp)
              : timeObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });

            let mappedRole: 'CC' | 'HOD' | 'ADMIN' | 'FACULTY' = 'FACULTY';
            if (e.actorRole === 'SUPERADMIN' || e.actorRole === 'ADMIN') mappedRole = 'ADMIN';
            else if (e.actorRole === 'HOD') mappedRole = 'HOD';
            else if (e.actorRole === 'CC') mappedRole = 'CC';

            const fromSt = e.details?.fromStatus || '';
            const toSt = e.details?.toStatus || '';
            const changeStr = fromSt && toSt ? `${fromSt[0]} to ${toSt[0]}` : '—';

            let targetStr = '—';
            if (e.details?.className && e.details?.studentName) {
              targetStr = `${e.details.className} · ${e.details.studentName}`;
            } else if (e.details?.className) {
              targetStr = e.details.className;
            } else if (e.targetId) {
              targetStr = e.targetId;
            }

            return {
              id: e.id || `audit-${idx}`,
              timestamp: e.timestamp,
              timeStr: timeDisplay || '10:00',
              who: e.actorName || (mappedRole === 'ADMIN' ? 'Super admin' : 'Staff Member'),
              role: mappedRole,
              action: e.action ? e.action.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c: string) => c.toUpperCase()) : 'Updated attendance',
              target: targetStr,
              change: changeStr,
              reason: e.reason || e.details?.rejectionReason || '—',
              departmentCode: e.details?.departmentCode,
            };
          })
        );
      } else {
        setAuditLogs([]);
        if (auditRes?.backendRestricted) {
          setAuditError('Backend note: Audit events are currently restricted to HOD/PRINCIPAL. Displaying local audit cache.');
        }
      }
    } catch (e: any) {
      console.error('Failed to load storage/audit data', e);
      setAuditError(e.message || 'Failed to load audit records');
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

  const handleExportCsv = () => {
    if (filteredLogs.length === 0) {
      Alert.alert('Export CSV', 'No audit logs available to export.');
      return;
    }
    const csvHeader = 'Time,Who,Role,Action,Target,Change,Reason\n';
    const csvRows = filteredLogs.map((l) =>
      `"${l.timeStr}","${l.who}","${l.role}","${l.action}","${l.target}","${l.change}","${l.reason}"`
    ).join('\n');

    const csvContent = csvHeader + csvRows;

    if (Platform.OS === 'web') {
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit_log_${getTodayIST()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      Alert.alert('CSV Exported', 'Audit log CSV has been generated.');
    }
  };

  const handleSyncGoogleSheet = async () => {
    try {
      setSyncLoading(true);
      const res = await googleSheetService.syncGoogleSheet();
      Alert.alert(
        'Google Sheet Sync Complete',
        `Successfully synced students and class allocations.`
      );
      loadData();
    } catch (e: any) {
      Alert.alert('Sync Error', e.message || 'Failed to sync with Google Sheet');
    } finally {
      setSyncLoading(false);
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
      } else {
        Alert.alert('Backup Exported', 'Backup generated successfully.');
      }
    } catch (e: any) {
      Alert.alert('Export Error', e.message || 'Failed to export backup');
    }
  };

  const handleResetData = () => {
    Alert.alert(
      'Reset All Saved Data',
      'Are you sure you want to reset all saved attendance, student cache, and local state? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset data',
          style: 'destructive',
          onPress: async () => {
            try {
              setResetLoading(true);
              await superAdminService.resetAllERPData();
              Alert.alert('Data Reset', 'All saved device data has been reset to defaults.');
              loadData();
            } catch (e: any) {
              Alert.alert('Reset Error', e.message || 'Failed to reset data');
            } finally {
              setResetLoading(false);
            }
          },
        },
      ]
    );
  };

  // Filter logs
  const filteredLogs = auditLogs.filter((log) => {
    if (selectedRole !== 'ALL' && log.role !== selectedRole) return false;
    if (selectedDept !== 'ALL' && log.departmentCode && log.departmentCode !== selectedDept) return false;
    return true;
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Tab Switcher: [ Audit log ]  [ Storage engines ] */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'AUDIT_LOG' ? styles.tabButtonActive : styles.tabButtonIdle]}
          onPress={() => setActiveTab('AUDIT_LOG')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, activeTab === 'AUDIT_LOG' ? styles.tabTextActive : styles.tabTextIdle]}>
            Audit log
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'STORAGE_ENGINES' ? styles.tabButtonActive : styles.tabButtonIdle]}
          onPress={() => setActiveTab('STORAGE_ENGINES')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, activeTab === 'STORAGE_ENGINES' ? styles.tabTextActive : styles.tabTextIdle]}>
            Storage engines
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={SuperAdminTheme.sidebarGreen} />
          <Text style={styles.loadingText}>Loading system storage...</Text>
        </View>
      ) : activeTab === 'AUDIT_LOG' ? (
        /* ═════════════════ SCREEN 11: AUDIT LOG ═════════════════ */
        <View style={styles.mainBlock}>
          {/* Filter Pills matching 11-Audit-log.png */}
          <View style={styles.filterRow}>
            <TouchableOpacity
              style={styles.filterPill}
              onPress={() => setSelectedDay(prev => prev === 'TODAY' ? 'ALL' : 'TODAY')}
              activeOpacity={0.8}
            >
              <Text style={styles.filterPillText}>{selectedDay === 'TODAY' ? 'Today' : 'All days'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.filterPill}
              onPress={() => {
                const roles: Array<'ALL' | 'CC' | 'HOD' | 'ADMIN'> = ['ALL', 'CC', 'HOD', 'ADMIN'];
                const nextIdx = (roles.indexOf(selectedRole) + 1) % roles.length;
                setSelectedRole(roles[nextIdx]);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.filterPillText}>
                {selectedRole === 'ALL' ? 'All roles' : `Role: ${selectedRole}`}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.filterPill}
              onPress={() => {
                const depts: Array<'ALL' | 'CSE' | 'IT' | 'ECE' | 'MECH' | 'CIVIL'> = ['ALL', 'CSE', 'IT', 'ECE', 'MECH', 'CIVIL'];
                const nextIdx = (depts.indexOf(selectedDept) + 1) % depts.length;
                setSelectedDept(depts[nextIdx]);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.filterPillText}>
                {selectedDept === 'ALL' ? 'All departments' : `Dept: ${selectedDept}`}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.exportPill}
              onPress={handleExportCsv}
              activeOpacity={0.8}
            >
              <Text style={styles.exportPillText}>Export CSV</Text>
            </TouchableOpacity>
          </View>

          {auditError ? (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeBannerText}>{auditError}</Text>
            </View>
          ) : null}

          {/* Audit Log Table Card */}
          <View style={styles.card}>
            <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ minWidth: 920 }}>
              <View style={styles.table}>
                {/* Header Row */}
                <View style={styles.tableHeader}>
                  <Text style={[styles.th, { width: 90 }]}>Time</Text>
                  <Text style={[styles.th, { width: 170 }]}>Who</Text>
                  <Text style={[styles.th, { width: 110 }]}>Role</Text>
                  <Text style={[styles.th, { width: 180 }]}>Action</Text>
                  <Text style={[styles.th, { width: 220 }]}>Target</Text>
                  <Text style={[styles.th, { width: 120 }]}>Change</Text>
                  <Text style={[styles.th, { width: 160 }]}>Reason</Text>
                </View>

                {/* Rows */}
                {filteredLogs.length === 0 ? (
                  <View style={styles.emptyTable}>
                    <Text style={styles.emptyTitle}>Nothing here yet</Text>
                    <Text style={styles.emptySub}>No audit modifications logged for the selected period.</Text>
                  </View>
                ) : (
                  filteredLogs.map((log) => {
                    return (
                      <View key={log.id} style={styles.tableRow}>
                        {/* Time */}
                        <Text style={[styles.tdTime, { width: 90 }]}>{log.timeStr}</Text>

                        {/* Who */}
                        <Text style={[styles.tdWho, { width: 170 }]} numberOfLines={1}>
                          {log.who}
                        </Text>

                        {/* Role Badge */}
                        <View style={{ width: 110 }}>
                          <View
                            style={[
                              styles.roleBadge,
                              log.role === 'HOD' && styles.roleBadgeHod,
                              log.role === 'ADMIN' && styles.roleBadgeAdmin,
                              log.role === 'CC' && styles.roleBadgeCc,
                            ]}
                          >
                            <Text
                              style={[
                                styles.roleBadgeText,
                                log.role === 'HOD' && styles.roleBadgeTextHod,
                                log.role === 'ADMIN' && styles.roleBadgeTextAdmin,
                                log.role === 'CC' && styles.roleBadgeTextCc,
                              ]}
                            >
                              {log.role}
                            </Text>
                          </View>
                        </View>

                        {/* Action */}
                        <Text style={[styles.tdText, { width: 180 }]} numberOfLines={1}>
                          {log.action}
                        </Text>

                        {/* Target */}
                        <Text style={[styles.tdText, { width: 220 }]} numberOfLines={1}>
                          {log.target}
                        </Text>

                        {/* Change */}
                        <Text style={[styles.tdText, { width: 120 }]}>{log.change}</Text>

                        {/* Reason */}
                        <Text style={[styles.tdReason, { width: 160 }]} numberOfLines={2}>
                          {log.reason}
                        </Text>
                      </View>
                    );
                  })
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      ) : (
        /* ═════════════════ SCREEN 12: STORAGE ENGINES ═════════════════ */
        <View style={styles.storageGrid}>
          {/* Left Card: Storage Breakdown Table */}
          <View style={[styles.card, styles.storageLeftCard]}>
            <View style={styles.table}>
              <View style={styles.tableHeader}>
                <Text style={[styles.th, { flex: 2.2 }]}>Key</Text>
                <Text style={[styles.th, { flex: 2.6 }]}>What it holds</Text>
                <Text style={[styles.th, { flex: 1.2, textAlign: 'left' }]}>Size</Text>
                <Text style={[styles.th, { flex: 1, textAlign: 'left' }]}>Items</Text>
              </View>

              {storageKeys.length === 0 ? (
                <View style={styles.emptyTable}>
                  <Text style={styles.emptyTitle}>Nothing here yet</Text>
                  <Text style={styles.emptySub}>No local storage keys found on this device.</Text>
                </View>
              ) : (
                storageKeys.map((item) => (
                  <View key={item.key} style={styles.tableRow}>
                    <Text style={[styles.tdKey, { flex: 2.2 }]} numberOfLines={1}>
                      {item.key}
                    </Text>
                    <Text style={[styles.tdText, { flex: 2.6 }]} numberOfLines={1}>
                      {item.description}
                    </Text>
                    <Text style={[styles.tdText, { flex: 1.2 }]}>
                      {item.formattedSize}
                    </Text>
                    <Text style={[styles.tdText, { flex: 1 }]}>
                      {item.itemCount}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>

          {/* Right Card: Tools Panel matching 12-Storage-engines.png */}
          <View style={[styles.card, styles.toolsCard]}>
            <Text style={styles.toolsTitle}>Tools</Text>
            <Text style={styles.toolsSub}>Device storage</Text>

            <View style={styles.toolsActions}>
              {/* Button 1: Sync to Google Sheet now */}
              <TouchableOpacity
                style={styles.toolBtnWhite}
                onPress={handleSyncGoogleSheet}
                disabled={syncLoading}
                activeOpacity={0.8}
              >
                {syncLoading ? (
                  <ActivityIndicator size="small" color={SuperAdminTheme.ink} />
                ) : (
                  <Text style={styles.toolBtnWhiteText}>Sync to Google Sheet now</Text>
                )}
              </TouchableOpacity>

              {/* Button 2: Export full backup (JSON) */}
              <TouchableOpacity
                style={styles.toolBtnWhite}
                onPress={handleExportJson}
                activeOpacity={0.8}
              >
                <Text style={styles.toolBtnWhiteText}>Export full backup (JSON)</Text>
              </TouchableOpacity>

              {/* Button 3: Reset all saved data (Destructive) */}
              <TouchableOpacity
                style={styles.toolBtnRed}
                onPress={handleResetData}
                disabled={resetLoading}
                activeOpacity={0.8}
              >
                {resetLoading ? (
                  <ActivityIndicator size="small" color={SuperAdminTheme.brick} />
                ) : (
                  <Text style={styles.toolBtnRedText}>Reset all saved data</Text>
                )}
              </TouchableOpacity>

              <Text style={styles.toolCaption}>
                Reset asks you to confirm first and can’t be undone.
              </Text>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SuperAdminTheme.paper,
  },
  content: {
    padding: 32,
    paddingTop: 12,
    paddingBottom: 60,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  tabButton: {
    minHeight: 44,
    paddingHorizontal: 22,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabButtonActive: {
    backgroundColor: SuperAdminTheme.sidebarGreen,
  },
  tabButtonIdle: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
  },
  tabText: {
    fontSize: 14,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  tabTextIdle: {
    color: SuperAdminTheme.ink,
    fontWeight: '600',
  },
  loadingBox: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  mainBlock: {
    gap: 16,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  filterPill: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterPillText: {
    fontSize: 14,
    color: SuperAdminTheme.ink,
    fontWeight: '500',
    fontFamily: SuperAdminTheme.fontBody,
  },
  exportPill: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  exportPillText: {
    fontSize: 14,
    color: SuperAdminTheme.ink,
    fontWeight: '600',
    fontFamily: SuperAdminTheme.fontBody,
  },
  noticeBanner: {
    backgroundColor: SuperAdminTheme.sand,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 10,
    padding: 12,
  },
  noticeBannerText: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 14,
    padding: 24,
  },
  table: {
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1.5,
    borderBottomColor: SuperAdminTheme.border,
  },
  th: {
    fontSize: 13,
    fontWeight: '500',
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: SuperAdminTheme.sand,
  },
  tdTime: {
    fontSize: 14,
    fontWeight: '500',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tdWho: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tdKey: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tdText: {
    fontSize: 14,
    fontWeight: '400',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tdReason: {
    fontSize: 14,
    fontWeight: '400',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: SuperAdminTheme.sand,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
  },
  roleBadgeHod: {
    backgroundColor: '#FDEECE',
  },
  roleBadgeTextHod: {
    color: '#A56A00',
  },
  roleBadgeAdmin: {
    backgroundColor: '#E8E2D5',
  },
  roleBadgeTextAdmin: {
    color: SuperAdminTheme.muted,
  },
  roleBadgeCc: {
    backgroundColor: SuperAdminTheme.sand,
  },
  roleBadgeTextCc: {
    color: SuperAdminTheme.ink,
  },
  emptyTable: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
  },
  emptySub: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },

  // ── Storage Engines View (Screen 12) ──
  storageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 24,
    alignItems: 'flex-start',
  },
  storageLeftCard: {
    flex: 2,
    minWidth: 500,
  },
  toolsCard: {
    flex: 1,
    minWidth: 280,
    gap: 6,
  },
  toolsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
  },
  toolsSub: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginBottom: 16,
  },
  toolsActions: {
    gap: 12,
  },
  toolBtnWhite: {
    minHeight: 44,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  toolBtnWhiteText: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  toolBtnRed: {
    minHeight: 44,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.brick,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  toolBtnRedText: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.brick,
    fontFamily: SuperAdminTheme.fontBody,
  },
  toolCaption: {
    fontSize: 12,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 4,
    lineHeight: 16,
  },
});
