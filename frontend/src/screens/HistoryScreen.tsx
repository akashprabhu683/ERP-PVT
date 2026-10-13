import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { mockTeachingService } from '../services/mock/mockTeachingService';
import { AttendanceSession, TeachingAssignment } from '../types/attendance';
import { Badge } from '../components/common/Badge';
import {
  getAcademicStatusConfig,
  getSyncStatusConfig,
} from '../utils/attendanceCalculations';
import { EmptyState } from '../components/shell/EmptyState';

interface HistoryScreenProps {
  onNavigateToCorrection?: (session: AttendanceSession, assignment?: TeachingAssignment) => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({ onNavigateToCorrection }) => {
  const { currentUser } = useAuth();
  const staffId = currentUser?.staffId || 'FAC001';

  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [assignments, setAssignments] = useState<TeachingAssignment[]>([]);
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | 'WEEK'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [periodFilter, setPeriodFilter] = useState<string>('ALL');

  useEffect(() => {
    loadSessions();
    const unsub = mockTeachingService.subscribe(() => {
      loadSessions();
    });
    return () => unsub();
  }, [staffId]);

  const loadSessions = async () => {
    const [sess, asgs] = await Promise.all([
      mockTeachingService.getSessionsForFaculty(staffId),
      mockTeachingService.getAssignmentsForFaculty(staffId),
    ]);
    setSessions(sess);
    setAssignments(asgs);
  };

  const todayStr = new Date().toISOString().split('T')[0];

  // Multi-criteria filtering
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesClass = s.className?.toLowerCase().includes(q);
        const matchesSubject = s.subjectName?.toLowerCase().includes(q) || s.subjectCode?.toLowerCase().includes(q);
        const matchesDept = s.departmentName?.toLowerCase().includes(q);
        if (!matchesClass && !matchesSubject && !matchesDept) return false;
      }

      // Date Filter
      if (dateFilter === 'TODAY' && s.sessionDate !== todayStr) return false;
      if (dateFilter === 'WEEK') {
        const sDate = new Date(s.sessionDate);
        const diffDays = (Date.now() - sDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 7) return false;
      }

      // Status Filter
      if (statusFilter !== 'ALL' && s.academicStatus !== statusFilter) return false;

      // Period Filter
      if (periodFilter !== 'ALL' && s.periodId !== periodFilter) return false;

      return true;
    });
  }, [sessions, searchQuery, dateFilter, statusFilter, periodFilter, todayStr]);

  const STATUS_OPTIONS = ['ALL', 'SUBMITTED', 'REJECTED', 'RESUBMITTED', 'ACCEPTED', 'FINAL'];
  const PERIOD_OPTIONS = ['ALL', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8'];

  return (
    <View style={styles.container}>
      {/* Top Filter Header */}
      <View style={styles.filterSection}>
        <View style={styles.titleRow}>
          <Text style={styles.screenTitle}>Attendance History</Text>
          <Text style={styles.countText}>{filteredSessions.length} recorded session(s)</Text>
        </View>

        {/* Search Input */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search class, subject or department..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={Colors.textMuted}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Date Filter Pills */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterChip, dateFilter === 'ALL' && styles.filterChipActive]}
            onPress={() => setDateFilter('ALL')}
          >
            <Text style={[styles.filterChipText, dateFilter === 'ALL' && styles.filterChipTextActive]}>
              All Dates
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, dateFilter === 'TODAY' && styles.filterChipActive]}
            onPress={() => setDateFilter('TODAY')}
          >
            <Text style={[styles.filterChipText, dateFilter === 'TODAY' && styles.filterChipTextActive]}>
              Today
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, dateFilter === 'WEEK' && styles.filterChipActive]}
            onPress={() => setDateFilter('WEEK')}
          >
            <Text style={[styles.filterChipText, dateFilter === 'WEEK' && styles.filterChipTextActive]}>
              Past 7 Days
            </Text>
          </TouchableOpacity>
        </View>

        {/* Status Scroll */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
          <Text style={styles.scrollLabel}>Status:</Text>
          {STATUS_OPTIONS.map((st) => (
            <TouchableOpacity
              key={st}
              style={[styles.miniChip, statusFilter === st && styles.miniChipActive]}
              onPress={() => setStatusFilter(st)}
            >
              <Text style={[styles.miniChipText, statusFilter === st && styles.miniChipTextActive]}>
                {st === 'ALL' ? 'All Status' : st}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Period Scroll */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
          <Text style={styles.scrollLabel}>Period:</Text>
          {PERIOD_OPTIONS.map((p) => (
            <TouchableOpacity
              key={p}
              style={[styles.miniChip, periodFilter === p && styles.miniChipActive]}
              onPress={() => setPeriodFilter(p)}
            >
              <Text style={[styles.miniChipText, periodFilter === p && styles.miniChipTextActive]}>
                {p === 'ALL' ? 'All Periods' : p}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Sessions Feed */}
      <ScrollView style={styles.feedScroll} contentContainerStyle={styles.feedContent}>
        {filteredSessions.length === 0 ? (
          <EmptyState
            icon="file-tray-outline"
            title="No Attendance Logs Found"
            description="No sessions match the selected filters or search terms. Try clearing filters or recording a new roll call."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearchQuery('');
              setDateFilter('ALL');
              setStatusFilter('ALL');
              setPeriodFilter('ALL');
            }}
          />
        ) : (
          filteredSessions.map((session) => {
            const academicCfg = getAcademicStatusConfig(session.academicStatus);
            const syncCfg = getSyncStatusConfig(session.syncStatus);
            const effectiveRate = Math.round(
              ((session.presentCount + session.odCount) / (session.totalStudents || 1)) * 100
            );

            return (
              <TouchableOpacity
                key={session.id}
                style={[
                  styles.sessionCard,
                  session.academicStatus === 'REJECTED' && styles.cardRejected,
                ]}
                onPress={() => setSelectedSession(session)}
                activeOpacity={0.8}
              >
                {/* Header */}
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <View style={styles.classTitleRow}>
                      <Text style={styles.classTitle}>{session.className || `Year ${session.year} Sec ${session.section}`}</Text>
                      {session.periodId && <Badge label={session.periodId} variant="primary" size="sm" />}
                    </View>
                    <Text style={styles.subjectText}>
                      {session.subjectName || 'Course Attendance'} {session.subjectCode ? `(${session.subjectCode})` : ''}
                    </Text>
                    <Text style={styles.deptText}>
                      {session.departmentName} • {session.sessionDate}
                    </Text>
                  </View>

                  <View style={styles.badgesCol}>
                    <Badge label={academicCfg.label} variant={academicCfg.variant} size="sm" />
                    <View style={styles.syncRow}>
                      <Ionicons name={syncCfg.icon as any} size={12} color={syncCfg.color} />
                      <Text style={[styles.syncText, { color: syncCfg.color }]}>{syncCfg.label}</Text>
                    </View>
                  </View>
                </View>

                {/* If Rejected: Callout Banner */}
                {session.academicStatus === 'REJECTED' && (
                  <View style={styles.cardRejectionCallout}>
                    <Ionicons name="alert-circle" size={14} color={Colors.absentDark} />
                    <Text style={styles.cardRejectionText} numberOfLines={2}>
                      HOD: {session.rejectionReason}
                    </Text>
                  </View>
                )}

                {/* Bottom Tally */}
                <View style={styles.cardFooter}>
                  <View style={styles.tallyNumbers}>
                    <Text style={[styles.tallyText, { color: Colors.presentDark }]}>{session.presentCount} P</Text>
                    <Text style={styles.tallyDot}>•</Text>
                    <Text style={[styles.tallyText, { color: Colors.absentDark }]}>{session.absentCount} A</Text>
                    <Text style={styles.tallyDot}>•</Text>
                    <Text style={[styles.tallyText, { color: Colors.odDark }]}>{session.odCount} OD</Text>
                  </View>

                  <View style={styles.footerRight}>
                    <Text style={styles.rateHighlight}>{effectiveRate}% Attendance</Text>
                    <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Session Details Modal */}
      {selectedSession && (
        <Modal
          visible={!!selectedSession}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedSession(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalClassTitle}>
                    {selectedSession.className} • {selectedSession.periodId}
                  </Text>
                  <Text style={styles.modalSubjectTitle}>
                    {selectedSession.subjectName} ({selectedSession.subjectCode})
                  </Text>
                  <Text style={styles.modalDateText}>
                    Date: {selectedSession.sessionDate} • {selectedSession.departmentName}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedSession(null)} style={styles.closeBtn}>
                  <Ionicons name="close" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Status & Review Info */}
              <View style={styles.modalStatusBox}>
                <View style={styles.modalStatusRow}>
                  <Text style={styles.statusLabel}>Academic Status:</Text>
                  <Badge
                    label={getAcademicStatusConfig(selectedSession.academicStatus).label}
                    variant={getAcademicStatusConfig(selectedSession.academicStatus).variant}
                    size="sm"
                  />
                </View>

                {selectedSession.academicStatus === 'REJECTED' && (
                  <View style={styles.modalRejectionBox}>
                    <Text style={styles.modalRejectionHead}>HOD Rejection Reason:</Text>
                    <Text style={styles.modalRejectionDesc}>{selectedSession.rejectionReason}</Text>
                    {onNavigateToCorrection && (
                      <TouchableOpacity
                        style={styles.modalCorrectionBtn}
                        onPress={() => {
                          const asg = assignments.find((a) => a.periodId === selectedSession.periodId);
                          onNavigateToCorrection(selectedSession, asg);
                          setSelectedSession(null);
                        }}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="create-outline" size={16} color={Colors.textInverse} style={{ marginRight: 6 }} />
                        <Text style={styles.modalCorrectionBtnText}>Correct & Resubmit Roster</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {selectedSession.hodReviewedAt && (
                  <Text style={styles.reviewedMeta}>
                    Reviewed by {selectedSession.hodReviewedBy || 'HOD'} on {new Date(selectedSession.hodReviewedAt).toLocaleTimeString()}
                  </Text>
                )}
              </View>

              {/* Roster Counts Breakdown */}
              <View style={styles.breakdownRow}>
                <View style={styles.breakdownItem}>
                  <Text style={[styles.bdNum, { color: Colors.presentDark }]}>{selectedSession.presentCount}</Text>
                  <Text style={styles.bdTag}>Present</Text>
                </View>
                <View style={styles.breakdownItem}>
                  <Text style={[styles.bdNum, { color: Colors.absentDark }]}>{selectedSession.absentCount}</Text>
                  <Text style={styles.bdTag}>Absent</Text>
                </View>
                <View style={styles.breakdownItem}>
                  <Text style={[styles.bdNum, { color: Colors.odDark }]}>{selectedSession.odCount}</Text>
                  <Text style={styles.bdTag}>On Duty (OD)</Text>
                </View>
                <View style={styles.breakdownItem}>
                  <Text style={[styles.bdNum, { color: Colors.primary }]}>
                    {Math.round(((selectedSession.presentCount + selectedSession.odCount) / (selectedSession.totalStudents || 1)) * 100)}%
                  </Text>
                  <Text style={styles.bdTag}>Effective Rate</Text>
                </View>
              </View>

              <View style={styles.auditInfo}>
                <Text style={styles.auditText}>Log Timestamp: {selectedSession.createdAt}</Text>
                <Text style={styles.auditText}>Cloud Sync: {selectedSession.syncStatus}</Text>
              </View>

              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setSelectedSession(null)}
                activeOpacity={0.7}
              >
                <Text style={styles.closeModalBtnText}>Close Details</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  filterSection: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  countText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 36,
    gap: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: Colors.text,
    paddingVertical: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  horizontalScroll: {
    flexDirection: 'row',
  },
  scrollLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    marginRight: 6,
    alignSelf: 'center',
  },
  miniChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
    marginRight: 6,
  },
  miniChipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.border,
    borderWidth: 1,
  },
  miniChipText: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  miniChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  feedScroll: {
    flex: 1,
  },
  feedContent: {
    padding: 14,
    paddingBottom: 40,
    maxWidth: 900,
    alignSelf: 'center',
    width: '100%',
    gap: 10,
  },
  sessionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  cardRejected: {
    borderColor: Colors.absentBorder,
    backgroundColor: Colors.absentSoft,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardHeaderLeft: {
    flex: 1,
    marginRight: 10,
  },
  classTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  classTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  subjectText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 2,
  },
  deptText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  badgesCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  syncText: {
    fontSize: 10,
    fontWeight: '600',
  },
  cardRejectionCallout: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.absentSoft,
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
    gap: 6,
  },
  cardRejectionText: {
    fontSize: 11,
    color: Colors.absentDark,
    flex: 1,
    lineHeight: 15,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSubtle,
  },
  tallyNumbers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tallyText: {
    fontSize: 12,
    fontWeight: '800',
  },
  tallyDot: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rateHighlight: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: 12,
  },
  modalClassTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
  },
  modalSubjectTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 2,
  },
  modalDateText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: Colors.surfaceSubtle,
  },
  modalStatusBox: {
    backgroundColor: Colors.surfaceSubtle,
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    gap: 6,
  },
  modalStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalRejectionBox: {
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    borderRadius: 8,
    padding: 10,
    marginTop: 4,
    gap: 6,
  },
  modalRejectionHead: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.absentDark,
  },
  modalRejectionDesc: {
    fontSize: 12,
    color: Colors.text,
    lineHeight: 16,
  },
  modalCorrectionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.absentDark,
    paddingVertical: 8,
    borderRadius: 6,
    marginTop: 4,
  },
  modalCorrectionBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  reviewedMeta: {
    fontSize: 10,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: 12,
  },
  breakdownItem: {
    alignItems: 'center',
  },
  bdNum: {
    fontSize: 16,
    fontWeight: '900',
  },
  bdTag: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 1,
  },
  auditInfo: {
    gap: 2,
    marginBottom: 16,
  },
  auditText: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  closeModalBtn: {
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
  },
  closeModalBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
});
