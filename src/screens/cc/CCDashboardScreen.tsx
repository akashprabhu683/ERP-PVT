import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { mockCCService } from '../../services/mock/mockCCService';
import { CCAssignment } from '../../types/cc';
import { Student } from '../../types/attendance';
import { PeriodScheduleService } from '../../utils/periodSchedule';

interface CCDashboardScreenProps {
  onNavigateTo: (screen: 'CCRoster' | 'CCImport' | 'CCTransfers' | 'CCAttendanceOversight') => void;
}

interface ClassStats {
  assignment: CCAssignment;
  totalStudents: number;
  activeStudents: number;
  inactiveStudents: number;
  pendingTransfers: number;
}

export const CCDashboardScreen: React.FC<CCDashboardScreenProps> = ({ onNavigateTo }) => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [classStats, setClassStats] = useState<ClassStats[]>([]);
  const [currentPeriodLabel, setCurrentPeriodLabel] = useState('');

  const loadData = useCallback(async () => {
    if (!currentUser?.staffId) return;
    setLoading(true);
    try {
      const assignments = await mockCCService.getAssignmentsForCC(currentUser.staffId);
      const stats: ClassStats[] = [];

      for (const asg of assignments) {
        const roster = await mockCCService.getRosterForSection(asg.sectionId);
        const transfers = await mockCCService.getTransfersForSection(asg.sectionId);
        const pendingTransfers = transfers.filter((t) => t.status === 'PENDING').length;

        stats.push({
          assignment: asg,
          totalStudents: roster.length,
          activeStudents: roster.filter((s) => s.membershipActive).length,
          inactiveStudents: roster.filter((s) => !s.membershipActive).length,
          pendingTransfers,
        });
      }

      setClassStats(stats);

      const { slot, statusText } = PeriodScheduleService.resolveCurrentSlot();
      setCurrentPeriodLabel(slot ? slot.name : statusText);
    } finally {
      setLoading(false);
    }
  }, [currentUser?.staffId]);

  useEffect(() => {
    loadData();
    const unsub = mockCCService.subscribe(loadData);
    return unsub;
  }, [loadData]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading CC Dashboard…</Text>
      </View>
    );
  }

  if (classStats.length === 0) {
    return (
      <View style={styles.center}>
        <Ionicons name="shield-outline" size={56} color={Colors.textMuted} />
        <Text style={styles.emptyTitle}>No Active CC Assignment</Text>
        <Text style={styles.emptySubtitle}>
          Contact your HOD to assign you as a Class Coordinator.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Current Period Badge */}
      <View style={styles.periodBadge}>
        <Ionicons name="time-outline" size={14} color={Colors.primaryLight} />
        <Text style={styles.periodBadgeText}>{currentPeriodLabel}</Text>
      </View>

      {classStats.map((stat) => (
        <View key={stat.assignment.id}>
          {/* Class Identity Card */}
          <View style={styles.identityCard}>
            <View style={styles.identityLeft}>
              <View style={styles.ccBadge}>
                <Ionicons name="shield" size={18} color={Colors.surface} />
              </View>
              <View>
                <Text style={styles.classLabel}>{stat.assignment.classLabel}</Text>
                <Text style={styles.classSub}>
                  {stat.assignment.departmentName} • Year {stat.assignment.year} • Section {stat.assignment.section}
                </Text>
                <Text style={styles.roleTag}>Class Coordinator</Text>
              </View>
            </View>
          </View>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={[styles.statCard, styles.statCardTotal]}>
              <Text style={styles.statVal}>{stat.totalStudents}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={[styles.statCard, styles.statCardActive]}>
              <Text style={[styles.statVal, { color: Colors.presentDark }]}>{stat.activeStudents}</Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={[styles.statCard, styles.statCardInactive]}>
              <Text style={[styles.statVal, { color: Colors.amber }]}>{stat.inactiveStudents}</Text>
              <Text style={styles.statLabel}>Inactive</Text>
            </View>
            {stat.pendingTransfers > 0 && (
              <View style={[styles.statCard, styles.statCardPending]}>
                <Text style={[styles.statVal, { color: Colors.pending }]}>{stat.pendingTransfers}</Text>
                <Text style={styles.statLabel}>Pending Txfr</Text>
              </View>
            )}
          </View>

          {/* Quick Actions */}
          <Text style={styles.sectionHeader}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <QuickAction
              icon="people"
              label="Class Roster"
              subtitle="View, add & deactivate students"
              color={Colors.primary}
              onPress={() => onNavigateTo('CCRoster')}
            />
            <QuickAction
              icon="cloud-upload-outline"
              label="Import Students"
              subtitle="Bulk import via Excel / CSV"
              color="#8B5CF6"
              onPress={() => onNavigateTo('CCImport')}
            />
            <QuickAction
              icon="swap-horizontal"
              label="Transfers"
              subtitle={`Section transfer requests${stat.pendingTransfers > 0 ? ` • ${stat.pendingTransfers} pending` : ''}`}
              color={stat.pendingTransfers > 0 ? Colors.pending : Colors.primary}
              onPress={() => onNavigateTo('CCTransfers')}
              badge={stat.pendingTransfers > 0 ? stat.pendingTransfers : undefined}
            />
            <QuickAction
              icon="eye-outline"
              label="Attendance Oversight"
              subtitle="View & correct (max 2 edits)"
              color="#0284C7"
              onPress={() => onNavigateTo('CCAttendanceOversight')}
            />
          </View>

          {/* Info notice */}
          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={16} color={Colors.primaryLight} />
            <Text style={styles.infoText}>
              Morning P1 attendance for this class must be marked by you as CC, using the Attendance tab.
            </Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

interface QuickActionProps {
  icon: string;
  label: string;
  subtitle: string;
  color: string;
  onPress: () => void;
  badge?: number;
}

const QuickAction: React.FC<QuickActionProps> = ({ icon, label, subtitle, color, onPress, badge }) => (
  <TouchableOpacity style={styles.actionCard} onPress={onPress} activeOpacity={0.75}>
    <View style={[styles.actionIcon, { backgroundColor: `${color}18` }]}>
      <Ionicons name={icon as any} size={22} color={color} />
      {badge !== undefined && badge > 0 && (
        <View style={styles.actionBadge}>
          <Text style={styles.actionBadgeText}>{badge}</Text>
        </View>
      )}
    </View>
    <Text style={styles.actionLabel}>{label}</Text>
    <Text style={styles.actionSubtitle}>{subtitle}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 50 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  loadingText: { marginTop: 12, fontSize: 14, color: Colors.textSecondary },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginTop: 16 },
  emptySubtitle: { fontSize: 14, color: Colors.textSecondary, marginTop: 8, textAlign: 'center' },

  periodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primarySoft,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: Colors.submittedBorder,
  },
  periodBadgeText: { fontSize: 12, fontWeight: '600', color: Colors.primary },

  identityCard: {
    backgroundColor: Colors.primary,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  identityLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  ccBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  classLabel: { fontSize: 20, fontWeight: '800', color: Colors.surface },
  classSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  roleTag: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 1,
  },
  statCardTotal: {},
  statCardActive: { borderColor: Colors.presentBorder, backgroundColor: Colors.presentSoft },
  statCardInactive: { borderColor: Colors.pendingBorder, backgroundColor: Colors.amberSoft },
  statCardPending: { borderColor: Colors.pendingBorder, backgroundColor: Colors.pendingSoft },
  statVal: { fontSize: 20, fontWeight: '800', color: Colors.text },
  statLabel: { fontSize: 10, fontWeight: '700', color: Colors.textSecondary, marginTop: 3, textTransform: 'uppercase' },

  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },

  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  actionCard: {
    width: '47%',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 1,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  actionBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Colors.pending,
    borderRadius: 8,
    minWidth: 16,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  actionBadgeText: { fontSize: 10, fontWeight: '800', color: Colors.surface },
  actionLabel: { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 4 },
  actionSubtitle: { fontSize: 11, color: Colors.textSecondary, lineHeight: 15 },

  infoBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: Colors.primarySoft,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.submittedBorder,
    marginBottom: 10,
  },
  infoText: { flex: 1, fontSize: 12, color: Colors.primary, lineHeight: 18 },
});
