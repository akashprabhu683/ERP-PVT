import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { PageContainer } from '../../components/common/PageContainer';
import { ERPSummaryMetrics, DepartmentFullOverview } from '../../types/superadmin';
import { superAdminService } from '../../services/superadmin/superAdminService';
import { ScreenId } from '../../utils/permissions';

interface SuperAdminDashboardScreenProps {
  onNavigateTo: (screen: ScreenId) => void;
}

export const SuperAdminDashboardScreen: React.FC<SuperAdminDashboardScreenProps> = ({
  onNavigateTo,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [metrics, setMetrics] = useState<ERPSummaryMetrics | null>(null);
  const [departments, setDepartments] = useState<DepartmentFullOverview[]>([]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [m, depts] = await Promise.all([
        superAdminService.getSummaryMetrics(),
        superAdminService.getDepartmentsOverview(),
      ]);
      setMetrics(m);
      setDepartments(depts);
    } catch (e) {
      console.error('Failed to load super admin dashboard metrics', e);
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

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading Super Admin Command Center...</Text>
      </View>
    );
  }

  return (
    <PageContainer maxWidth={1200}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Top Banner */}
        <View style={styles.heroBanner}>
          <View style={styles.heroLeft}>
            <View style={styles.heroBadgeRow}>
              <Badge label="SUPER ADMIN COCKPIT" variant="primary" size="md" />
              <Badge label="ENTERPRISE ERP 2.0" variant="purple" size="md" />
            </View>
            <Text style={styles.heroTitle}>Institutional Central Command</Text>
            <Text style={styles.heroSubtitle}>
              Live oversight of all 21 Academic Departments, Principal, HODs, Faculty, Class Coordinators, Students, and Storage Engines.
            </Text>
          </View>
          <View style={styles.heroActions}>
            <Button
              title="Storage Engine"
              variant="outline"
              size="sm"
              icon="server-outline"
              onPress={() => onNavigateTo('SuperAdminStorage')}
            />
            <Button
              title="Refresh Data"
              variant="primary"
              size="sm"
              icon="refresh"
              onPress={loadData}
            />
          </View>
        </View>

        {/* ── Key KPI Stat Grid ── */}
        <View style={styles.kpiGrid}>
          {/* Staff Metric */}
          <TouchableOpacity
            style={styles.kpiCard}
            onPress={() => onNavigateTo('SuperAdminStaff')}
            activeOpacity={0.8}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="people" size={24} color="#2563EB" />
            </View>
            <View style={styles.kpiInfo}>
              <Text style={styles.kpiLabel}>Total Staff</Text>
              <Text style={styles.kpiValue}>{metrics?.totalStaff || 0}</Text>
              <Text style={styles.kpiSub}>
                1 Principal • {metrics?.hodCount || 0} HODs • {metrics?.ccCount || 0} CCs
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          {/* Departments Metric */}
          <TouchableOpacity
            style={styles.kpiCard}
            onPress={() => onNavigateTo('SuperAdminDepartments')}
            activeOpacity={0.8}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="business" size={24} color="#7C3AED" />
            </View>
            <View style={styles.kpiInfo}>
              <Text style={styles.kpiLabel}>Departments</Text>
              <Text style={styles.kpiValue}>{metrics?.totalDepartments || 21}</Text>
              <Text style={styles.kpiSub}>All UG & PG engineering wings</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          {/* Classes & Sections Metric */}
          <TouchableOpacity
            style={styles.kpiCard}
            onPress={() => onNavigateTo('SuperAdminClasses')}
            activeOpacity={0.8}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="school" size={24} color="#059669" />
            </View>
            <View style={styles.kpiInfo}>
              <Text style={styles.kpiLabel}>Classes & Sec</Text>
              <Text style={styles.kpiValue}>{metrics?.totalSections || 0}</Text>
              <Text style={styles.kpiSub}>Across Years I – IV & PG</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          {/* Students Metric */}
          <TouchableOpacity
            style={styles.kpiCard}
            onPress={() => onNavigateTo('SuperAdminStudents')}
            activeOpacity={0.8}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="person-circle" size={24} color="#D97706" />
            </View>
            <View style={styles.kpiInfo}>
              <Text style={styles.kpiLabel}>Total Students</Text>
              <Text style={styles.kpiValue}>{metrics?.totalStudents || 0}</Text>
              <Text style={styles.kpiSub}>Live Google Sheet Sync</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* ── Secondary Highlights Grid ── */}
        <View style={styles.secondaryGrid}>
          {/* Attendance Overview Card */}
          <Card style={styles.highlightCard}>
            <View style={styles.cardHeaderRow}>
              <View>
                <Text style={styles.cardSectionTitle}>College Attendance Health</Text>
                <Text style={styles.cardSectionSubtitle}>Real-time campus-wide attendance rate</Text>
              </View>
              <Badge
                label={`${metrics?.overallAttendancePercentage || 0}% OVERALL`}
                variant="success"
                size="md"
              />
            </View>

            <View style={styles.attendanceBarContainer}>
              <View
                style={[
                  styles.attendanceBarFill,
                  { width: `${metrics?.overallAttendancePercentage || 88}%` },
                ]}
              />
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statMini}>
                <Text style={styles.statMiniVal}>{metrics?.totalAttendanceSessions || 0}</Text>
                <Text style={styles.statMiniLbl}>Total Sessions</Text>
              </View>
              <View style={styles.statMini}>
                <Text style={styles.statMiniVal}>{metrics?.todaySessionsCount || 0}</Text>
                <Text style={styles.statMiniLbl}>Today's Sessions</Text>
              </View>
              <View style={styles.statMini}>
                <Text style={styles.statMiniVal}>{metrics?.offlineQueueCount || 0}</Text>
                <Text style={styles.statMiniLbl}>Pending Sync</Text>
              </View>
            </View>

            <Button
              title="View Full Attendance Logs"
              variant="outline"
              size="sm"
              icon="checkbox-outline"
              onPress={() => onNavigateTo('SuperAdminAttendance')}
              style={{ marginTop: 14 }}
            />
          </Card>

          {/* Storage Architecture Overview Card */}
          <Card style={styles.highlightCard}>
            <View style={styles.cardHeaderRow}>
              <View>
                <Text style={styles.cardSectionTitle}>Storage & Engine Architecture</Text>
                <Text style={styles.cardSectionSubtitle}>Active storage layers & persistent cache</Text>
              </View>
              <Badge label={metrics?.storageMetrics.formattedSize || '0 B'} variant="purple" size="md" />
            </View>

            <View style={styles.storageList}>
              <View style={styles.storageItem}>
                <Ionicons name="hardware-chip-outline" size={18} color={Colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.storageItemTitle}>Client AsyncStorage</Text>
                  <Text style={styles.storageItemDesc}>Local fast cache for accounts, sessions, and students</Text>
                </View>
                <Badge label="ACTIVE" variant="success" size="sm" />
              </View>

              <View style={styles.storageItem}>
                <Ionicons name="logo-google" size={18} color="#EA4335" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.storageItemTitle}>Google Sheets CSV Sync</Text>
                  <Text style={styles.storageItemDesc}>Dynamic spreadsheet feed for live student allocation</Text>
                </View>
                <Badge label="SYNCED" variant="info" size="sm" />
              </View>

              <View style={styles.storageItem}>
                <Ionicons name="cloud-done-outline" size={18} color="#059669" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.storageItemTitle}>Supabase Cloud Database</Text>
                  <Text style={styles.storageItemDesc}>Centralized PostgreSQL backend for multi-device sync</Text>
                </View>
                <Badge label="READY" variant="purple" size="sm" />
              </View>
            </View>

            <Button
              title="Open Storage Inspector"
              variant="outline"
              size="sm"
              icon="terminal-outline"
              onPress={() => onNavigateTo('SuperAdminStorage')}
              style={{ marginTop: 14 }}
            />
          </Card>
        </View>

        {/* ── Quick Jump Shortcuts ── */}
        <View style={styles.shortcutsSection}>
          <Text style={styles.sectionHeaderTitle}>Super Admin Modules</Text>
          <View style={styles.shortcutsGrid}>
            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => onNavigateTo('SuperAdminStaff')}
              activeOpacity={0.7}
            >
              <Ionicons name="id-card" size={20} color={Colors.primary} />
              <Text style={styles.shortcutText}>Staff Directory</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => onNavigateTo('SuperAdminDepartments')}
              activeOpacity={0.7}
            >
              <Ionicons name="business" size={20} color="#7C3AED" />
              <Text style={styles.shortcutText}>21 Departments</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => onNavigateTo('SuperAdminClasses')}
              activeOpacity={0.7}
            >
              <Ionicons name="layers" size={20} color="#059669" />
              <Text style={styles.shortcutText}>Classes & Sec</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => onNavigateTo('SuperAdminStudents')}
              activeOpacity={0.7}
            >
              <Ionicons name="analytics" size={20} color="#D97706" />
              <Text style={styles.shortcutText}>Dept Attendance</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => onNavigateTo('SuperAdminAttendance')}
              activeOpacity={0.7}
            >
              <Ionicons name="checkmark-done-circle" size={20} color="#DC2626" />
              <Text style={styles.shortcutText}>Roll Call Logs</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => onNavigateTo('SuperAdminStorage')}
              activeOpacity={0.7}
            >
              <Ionicons name="server" size={20} color="#475569" />
              <Text style={styles.shortcutText}>Storage Data</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Department Breakdown Table ── */}
        <Card style={styles.deptTableCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardSectionTitle}>Department Performance Index</Text>
              <Text style={styles.cardSectionSubtitle}>Overview across all 21 academic departments</Text>
            </View>
            <TouchableOpacity onPress={() => onNavigateTo('SuperAdminDepartments')}>
              <Text style={styles.viewAllLink}>View All Departments →</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { flex: 2 }]}>Department</Text>
              <Text style={[styles.th, { flex: 1.5 }]}>HOD</Text>
              <Text style={[styles.th, { flex: 1, textAlign: 'center' }]}>Sections</Text>
              <Text style={[styles.th, { flex: 1, textAlign: 'center' }]}>Students</Text>
              <Text style={[styles.th, { flex: 1.2, textAlign: 'right' }]}>Attendance</Text>
            </View>

            {departments.slice(0, 7).map((item) => (
              <View key={item.department.id} style={styles.tableRow}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.deptCodeBadge}>{item.department.code}</Text>
                  <Text style={styles.deptNameText} numberOfLines={1}>
                    {item.department.name}
                  </Text>
                </View>
                <Text style={[styles.td, { flex: 1.5 }]} numberOfLines={1}>
                  {item.hod ? item.hod.fullName : 'Vacant / In-Charge'}
                </Text>
                <Text style={[styles.td, { flex: 1, textAlign: 'center' }]}>
                  {item.sectionsCount}
                </Text>
                <Text style={[styles.td, { flex: 1, textAlign: 'center' }]}>
                  {item.studentsCount}
                </Text>
                <View style={{ flex: 1.2, alignItems: 'flex-end' }}>
                  <Badge
                    label={`${item.attendancePercentage}%`}
                    variant={
                      item.attendancePercentage >= 85
                        ? 'success'
                        : item.attendancePercentage >= 75
                        ? 'warning'
                        : 'error'
                    }
                    size="sm"
                  />
                </View>
              </View>
            ))}
          </View>
        </Card>
      </ScrollView>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  heroBanner: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  heroLeft: {
    flex: 1,
    minWidth: 280,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    minWidth: 220,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  kpiIconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiInfo: {
    flex: 1,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 2,
  },
  kpiSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  secondaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  highlightCard: {
    flex: 1,
    minWidth: 320,
    padding: 20,
    borderRadius: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardSectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  cardSectionSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  attendanceBarContainer: {
    height: 10,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 16,
  },
  attendanceBarFill: {
    height: '100%',
    backgroundColor: Colors.presentDark,
    borderRadius: 5,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    padding: 12,
  },
  statMini: {
    alignItems: 'center',
  },
  statMiniVal: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  statMiniLbl: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  storageList: {
    gap: 10,
  },
  storageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 10,
    gap: 10,
  },
  storageItemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  storageItemDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  shortcutsSection: {
    marginTop: 4,
  },
  sectionHeaderTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  shortcutsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  shortcutBtn: {
    flex: 1,
    minWidth: 140,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 8,
  },
  shortcutText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  deptTableCard: {
    padding: 20,
    borderRadius: 16,
  },
  viewAllLink: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  table: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  th: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  deptCodeBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  deptNameText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  td: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
});
