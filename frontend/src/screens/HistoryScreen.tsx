import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { mockTeachingService } from '../services/mock/mockTeachingService';
import { AttendanceSession, TeachingAssignment } from '../types/attendance';
import { Badge } from '../components/common/Badge';
import {
  getAcademicStatusConfig,
  getSyncStatusConfig,
} from '../utils/attendanceCalculations';
import { EmptyState } from '../components/shell/EmptyState';
import { getMobileBottomInset } from '../utils/safeArea';

interface HistoryScreenProps {
  onNavigateToCorrection?: (session: AttendanceSession, assignment?: TeachingAssignment) => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({ onNavigateToCorrection }) => {
  const { currentUser } = useAuth();
  const staffId = currentUser?.staffId || 'FAC001';
  const insets = useSafeAreaInsets();
  const bottomInset = getMobileBottomInset(insets.bottom);

  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [assignments, setAssignments] = useState<TeachingAssignment[]>([]);
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<'ALL' | '1' | '2' | '3' | '4'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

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

      // Year Filter
      if (yearFilter !== 'ALL' && String(s.year) !== yearFilter) return false;

      // Status Filter
      if (statusFilter !== 'ALL' && s.academicStatus !== statusFilter) return false;

      return true;
    });
  }, [sessions, searchQuery, yearFilter, statusFilter]);

  const YEAR_OPTIONS: Array<{ key: 'ALL' | '1' | '2' | '3' | '4'; label: string }> = [
    { key: 'ALL', label: 'All' },
    { key: '1', label: '1st' },
    { key: '2', label: '2nd' },
    { key: '3', label: '3rd' },
    { key: '4', label: '4th' },
  ];

  const STATUS_OPTIONS = ['ALL', 'SUBMITTED', 'REJECTED', 'ACCEPTED', 'FINAL'];

  return (
    <View style={styles.container}>
      {/* 1. Header with Editorial Serif Title & Filter Row (Matches 08-History.png) */}
      <View style={styles.headerSection}>
        <View style={styles.titleRow}>
          <Text style={styles.screenTitle}>History</Text>
          <Text style={styles.countText}>{filteredSessions.length} recorded session(s)</Text>
        </View>

        {/* Year Filter Pills: All, 1st, 2nd, 3rd, 4th */}
        <View style={styles.yearPillsRow}>
          {YEAR_OPTIONS.map((opt) => {
            const isActive = yearFilter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.yearPill, isActive && styles.yearPillActive]}
                onPress={() => setYearFilter(opt.key)}
                activeOpacity={0.8}
              >
                <Text style={[styles.yearPillText, isActive && styles.yearPillTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search class, subject or period..."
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

        {/* Status Scroll */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusScroll}>
          {STATUS_OPTIONS.map((st) => (
            <TouchableOpacity
              key={st}
              style={[styles.statusChip, statusFilter === st && styles.statusChipActive]}
              onPress={() => setStatusFilter(st)}
              activeOpacity={0.8}
            >
              <Text style={[styles.statusChipText, statusFilter === st && styles.statusChipTextActive]}>
                {st === 'ALL' ? 'All Status' : st}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* 2. Sessions Feed */}
      <ScrollView
        style={styles.feedScroll}
        contentContainerStyle={[styles.feedContent, { paddingBottom: 24 + bottomInset }]}
        showsVerticalScrollIndicator={false}
      >
        {filteredSessions.length === 0 ? (
          <EmptyState
            icon="file-tray-outline"
            title="No Attendance Logs Found"
            description="No sessions match the selected filters or search terms. Try clearing filters or recording a new roll call."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearchQuery('');
              setYearFilter('ALL');
              setStatusFilter('ALL');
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
                      <Text style={styles.classTitle}>
                        {session.className || `Year ${session.year} Sec ${session.section}`}
                      </Text>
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
                    <Ionicons name="alert-circle" size={15} color={Colors.rejected} />
                    <Text style={styles.cardRejectionText} numberOfLines={2}>
                      HOD: {session.rejectionReason}
                    </Text>
                  </View>
                )}

                {/* Bottom Tally */}
                <View style={styles.cardFooter}>
                  <View style={styles.tallyNumbers}>
                    <View style={styles.miniPillPresent}>
                      <Text style={styles.miniPillTextPresent}>{session.presentCount} P</Text>
                    </View>
                    <View style={styles.miniPillAbsent}>
                      <Text style={styles.miniPillTextAbsent}>{session.absentCount} A</Text>
                    </View>
                    <View style={styles.miniPillOD}>
                      <Text style={styles.miniPillTextOD}>{session.odCount} OD</Text>
                    </View>
                  </View>

                  <View style={styles.footerRight}>
                    <Text style={styles.rateHighlight}>{effectiveRate}%</Text>
                    <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* 3. Session Details Modal (Matches 09-Session-detail-final.png) */}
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
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalClassTitle}>
                    {selectedSession.className} · {selectedSession.periodId}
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
                        activeOpacity={0.88}
                      >
                        <Ionicons name="create-outline" size={16} color={Colors.ctaText} style={{ marginRight: 6 }} />
                        <Text style={styles.modalCorrectionBtnText}>Fix & Resubmit Roster</Text>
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
                <View style={[styles.breakdownItem, { backgroundColor: Colors.presentSoft }]}>
                  <Text style={[styles.bdNum, { color: Colors.presentText }]}>{selectedSession.presentCount}</Text>
                  <Text style={[styles.bdTag, { color: Colors.presentText }]}>Present</Text>
                </View>
                <View style={[styles.breakdownItem, { backgroundColor: Colors.absentSoft }]}>
                  <Text style={[styles.bdNum, { color: Colors.absentText }]}>{selectedSession.absentCount}</Text>
                  <Text style={[styles.bdTag, { color: Colors.absentText }]}>Absent</Text>
                </View>
                <View style={[styles.breakdownItem, { backgroundColor: Colors.odSoft }]}>
                  <Text style={[styles.bdNum, { color: Colors.odText }]}>{selectedSession.odCount}</Text>
                  <Text style={[styles.bdTag, { color: Colors.odText }]}>On Duty</Text>
                </View>
                <View style={[styles.breakdownItem, { backgroundColor: Colors.surfaceSubtle }]}>
                  <Text style={[styles.bdNum, { color: Colors.text }]}>
                    {Math.round(((selectedSession.presentCount + selectedSession.odCount) / (selectedSession.totalStudents || 1)) * 100)}%
                  </Text>
                  <Text style={[styles.bdTag, { color: Colors.textMuted }]}>Rate</Text>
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
  headerSection: {
    backgroundColor: Colors.background,
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'web' ? 14 : 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  screenTitle: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  countText: {
    fontSize: 11.5,
    color: Colors.textMuted,
    fontWeight: '500',
  },

  /* Year Filter Pills (Matches 08-History.png) */
  yearPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  yearPill: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  yearPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.text,
  },
  yearPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* Search Bar */
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 38,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    color: Colors.text,
    paddingVertical: 0,
  },

  /* Status Chips */
  statusScroll: {
    flexDirection: 'row',
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: 6,
  },
  statusChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  statusChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* Feed Content */
  feedScroll: {
    flex: 1,
  },
  feedContent: {
    padding: 16,
    gap: 10,
  },
  sessionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  cardRejected: {
    borderColor: Colors.rejectedBorder,
    backgroundColor: '#FCFAF8',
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
    fontFamily: Typography.fontFamilySerif,
    fontSize: 15.5,
    fontWeight: '700',
    color: Colors.text,
  },
  subjectText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.primary,
    marginTop: 2,
  },
  deptText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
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
    backgroundColor: Colors.rejectedSoft,
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
    gap: 6,
  },
  cardRejectionText: {
    fontSize: 11,
    color: Colors.rejected,
    flex: 1,
    lineHeight: 15,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  tallyNumbers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniPillPresent: {
    backgroundColor: Colors.presentSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  miniPillTextPresent: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.presentText,
  },
  miniPillAbsent: {
    backgroundColor: Colors.absentSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  miniPillTextAbsent: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.absentText,
  },
  miniPillOD: {
    backgroundColor: Colors.odSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  miniPillTextOD: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.odText,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rateHighlight: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },

  /* Modal Details */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: Colors.background,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  modalClassTitle: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  modalSubjectTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
    marginTop: 2,
  },
  modalDateText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  modalStatusBox: {
    marginBottom: 14,
  },
  modalStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statusLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalRejectionBox: {
    backgroundColor: Colors.rejectedSoft,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  modalRejectionHead: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.rejected,
    marginBottom: 2,
  },
  modalRejectionDesc: {
    fontSize: 11.5,
    color: Colors.rejected,
    lineHeight: 16,
    marginBottom: 8,
  },
  modalCorrectionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.amber,
    borderRadius: 8,
    paddingVertical: 8,
  },
  modalCorrectionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.ctaText,
  },
  reviewedMeta: {
    fontSize: 10.5,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  breakdownRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  breakdownItem: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bdNum: {
    fontSize: 16,
    fontWeight: '800',
  },
  bdTag: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 2,
  },
  auditInfo: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    marginBottom: 14,
    gap: 2,
  },
  auditText: {
    fontSize: 10.5,
    color: Colors.textMuted,
  },
  closeModalBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeModalBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
