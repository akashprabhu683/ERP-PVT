import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useAttendance } from '../context/AttendanceContext';
import { AttendanceSession, AcademicYear } from '../types/attendance';
import { SessionDetailModal } from './SessionDetailModal';

export const HistoryScreen: React.FC = () => {
  const { allSessions } = useAttendance();
  const [selectedYearFilter, setSelectedYearFilter] = useState<AcademicYear | 'ALL'>('ALL');
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);

  const filteredSessions = allSessions.filter((s) => {
    if (selectedYearFilter !== 'ALL' && s.year !== selectedYearFilter) return false;
    return true;
  });

  const handleExportCSV = () => {
    Alert.alert(
      'Export Attendance Register',
      `Exporting ${filteredSessions.length} sessions to CSV format.\nData prepared for Dean/HOD compliance verification.`,
      [{ text: 'Download CSV' }, { text: 'Cancel', style: 'cancel' }]
    );
  };

  return (
    <View style={styles.container}>
      {/* Top Filter Bar */}
      <View style={styles.filterBar}>
        <View style={styles.filterRow}>
          {(['ALL', 1, 2, 3, 4] as const).map((yr) => (
            <TouchableOpacity
              key={yr}
              style={[
                styles.filterPill,
                selectedYearFilter === yr && styles.filterPillActive,
              ]}
              onPress={() => setSelectedYearFilter(yr)}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedYearFilter === yr && styles.filterTextActive,
                ]}
              >
                {yr === 'ALL' ? 'All Years' : `Year ${yr}`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV}>
          <Ionicons name="download-outline" size={16} color={Colors.primary} />
          <Text style={styles.exportText}>Export</Text>
        </TouchableOpacity>
      </View>

      {/* History Session List */}
      <FlatList
        data={filteredSessions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No History Found</Text>
            <Text style={styles.emptySubtitle}>No recorded attendance sessions for this filter.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const rate = Math.round((item.presentCount / (item.totalStudents || 1)) * 100);

          return (
            <TouchableOpacity
              style={styles.sessionCard}
              activeOpacity={0.8}
              onPress={() => setSelectedSession(item)}
            >
              <View style={styles.cardHeader}>
                <View style={styles.classInfo}>
                  <Text style={styles.className}>
                    Year {item.year} • {item.section ? `Section ${item.section}` : item.className}
                  </Text>
                  <Text style={styles.deptName}>{item.departmentName}</Text>
                </View>
                <View style={styles.rateBadge}>
                  <Text style={styles.rateText}>{rate}% Present</Text>
                </View>
              </View>

              <View style={styles.cardDetails}>
                <View style={styles.detailItem}>
                  <Ionicons name="calendar-outline" size={14} color={Colors.textMuted} />
                  <Text style={styles.detailText}>{item.sessionDate}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="time-outline" size={14} color={Colors.textMuted} />
                  <Text style={styles.detailText}>{item.timeSlot}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="people-outline" size={14} color={Colors.textMuted} />
                  <Text style={styles.detailText}>
                    {item.presentCount}/{item.totalStudents}
                  </Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.absentCountText}>
                  {item.absentCount > 0 ? `⚠️ ${item.absentCount} absentees recorded` : '✓ All students present'}
                </Text>
                <View style={styles.viewRow}>
                  <Text style={styles.viewText}>Inspect Roster</Text>
                  <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* Session Detail Modal */}
      <SessionDetailModal
        session={selectedSession}
        visible={!!selectedSession}
        onClose={() => setSelectedSession(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  filterBar: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
    flex: 1,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSubtle,
  },
  filterPillActive: {
    backgroundColor: Colors.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: Colors.surface,
    fontWeight: '700',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.primarySoft,
    gap: 4,
    marginLeft: 8,
  },
  exportText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  sessionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  classInfo: {
    flex: 1,
  },
  className: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  deptName: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  rateBadge: {
    backgroundColor: Colors.presentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
  },
  rateText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.presentDark,
  },
  cardDetails: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.surfaceSubtle,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  absentCountText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  viewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },
});
