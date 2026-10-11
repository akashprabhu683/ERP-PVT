import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { PageContainer } from '../../components/common/PageContainer';
import { AttendanceSession, Department } from '../../types/attendance';
import { superAdminService } from '../../services/superadmin/superAdminService';
import { AttendanceStorage } from '../../services/attendanceStorage';

export const SuperAdminAttendanceScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const [list, depts] = await Promise.all([
        superAdminService.getAllAttendanceSessions({
          departmentId: selectedDept,
          status: selectedStatus,
          searchQuery,
        }),
        AttendanceStorage.getDepartments(),
      ]);
      setSessions(list);
      setDepartments(depts);
    } catch (e) {
      console.error('Failed to load attendance in super admin', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, [selectedDept, selectedStatus, searchQuery]);

  const onRefresh = () => {
    setRefreshing(true);
    loadSessions();
  };

  const getStatusBadge = (status: string) => {
    if (status === 'SUBMITTED' || status === 'APPROVED') {
      return <Badge label="APPROVED / SUBMITTED" variant="success" size="sm" />;
    }
    if (status === 'PENDING') {
      return <Badge label="PENDING HOD REVIEW" variant="warning" size="sm" />;
    }
    if (status === 'REJECTED') {
      return <Badge label="NEEDS CORRECTION" variant="error" size="sm" />;
    }
    return <Badge label={status} variant="info" size="sm" />;
  };

  return (
    <PageContainer maxWidth={1200}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Global Attendance & Roll Call Logs</Text>
            <Text style={styles.subtitle}>
              College-wide real-time attendance logs, faculty submissions, period roll calls, and approval statuses
            </Text>
          </View>
          <Badge label={`${sessions.length} SESSIONS`} variant="purple" size="md" />
        </View>

        {/* Filters Card */}
        <Card style={styles.filterCard}>
          {/* Search Bar */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Faculty Name, Subject, Time Slot, or Department..."
              placeholderTextColor={Colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Status Filter */}
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Status:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {['ALL', 'SUBMITTED', 'PENDING', 'REJECTED'].map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[styles.chip, selectedStatus === st && styles.chipActive]}
                  onPress={() => setSelectedStatus(st)}
                >
                  <Text style={[styles.chipText, selectedStatus === st && styles.chipTextActive]}>
                    {st === 'ALL' ? 'All Statuses' : st}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Department Filter */}
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Department:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <TouchableOpacity
                style={[styles.chip, selectedDept === 'ALL' && styles.chipActive]}
                onPress={() => setSelectedDept('ALL')}
              >
                <Text style={[styles.chipText, selectedDept === 'ALL' && styles.chipTextActive]}>
                  All (21)
                </Text>
              </TouchableOpacity>
              {departments.map((d) => (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.chip, selectedDept === d.id && styles.chipActive]}
                  onPress={() => setSelectedDept(d.id)}
                >
                  <Text style={[styles.chipText, selectedDept === d.id && styles.chipTextActive]}>
                    {d.code}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Card>

        {/* Sessions Grid */}
        {loading && !refreshing ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading attendance logs...</Text>
          </View>
        ) : sessions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="calendar-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Attendance Records Found</Text>
            <Text style={styles.emptySubtitle}>Try adjusting your department or status filter.</Text>
          </Card>
        ) : (
          <View style={styles.grid}>
            {sessions.map((sess) => {
              const attPct =
                sess.totalStudents > 0
                  ? Math.round((sess.presentCount / sess.totalStudents) * 100)
                  : 0;

              return (
                <Card key={sess.id} style={styles.sessionCard}>
                  <View style={styles.sessionHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.subjectName} numberOfLines={1}>
                        {sess.subjectName || 'Course Lecture & Practical'}
                      </Text>
                      <Text style={styles.slotText}>
                        {sess.sessionDate} • {sess.timeSlot}
                      </Text>
                    </View>
                    <Badge
                      label={`${attPct}%`}
                      variant={attPct >= 85 ? 'success' : attPct >= 75 ? 'warning' : 'error'}
                      size="sm"
                    />
                  </View>

                  <View style={styles.sessionBody}>
                    <View style={styles.row}>
                      <Ionicons name="person-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.rowText}>
                        Faculty: <Text style={styles.bold}>{sess.facultyName}</Text>
                      </Text>
                    </View>
                    <View style={styles.row}>
                      <Ionicons name="business-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.rowText}>
                        Class:{' '}
                        <Text style={styles.bold}>
                          {sess.departmentName} (Yr {sess.year} Sec {sess.section})
                        </Text>
                      </Text>
                    </View>
                    <View style={styles.statsBar}>
                      <View style={styles.statPill}>
                        <Text style={[styles.statNum, { color: '#059669' }]}>
                          {sess.presentCount}
                        </Text>
                        <Text style={styles.statLabel}>Present</Text>
                      </View>
                      <View style={styles.statPill}>
                        <Text style={[styles.statNum, { color: '#DC2626' }]}>
                          {sess.absentCount}
                        </Text>
                        <Text style={styles.statLabel}>Absent</Text>
                      </View>
                      <View style={styles.statPill}>
                        <Text style={styles.statNum}>{sess.totalStudents}</Text>
                        <Text style={styles.statLabel}>Enrolled</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.sessionFooter}>
                    {getStatusBadge(sess.academicStatus || sess.status || 'SUBMITTED')}
                    <TouchableOpacity
                      style={styles.viewDetailsBtn}
                      onPress={() => setSelectedSession(sess)}
                    >
                      <Ionicons name="eye-outline" size={14} color={Colors.primary} />
                      <Text style={styles.viewDetailsText}>Inspect Roster</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              );
            })}
          </View>
        )}

        {/* ── Session Roll Call Details Modal ── */}
        <Modal
          visible={!!selectedSession}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedSession(null)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setSelectedSession(null)}
          >
            <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
              {selectedSession && (
                <>
                  <View style={styles.modalHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle}>
                        {selectedSession.subjectName || 'Session Roll Call Details'}
                      </Text>
                      <Text style={styles.modalSub}>
                        {selectedSession.sessionDate} • {selectedSession.timeSlot} • Faculty:{' '}
                        {selectedSession.facultyName}
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => setSelectedSession(null)}>
                      <Ionicons name="close" size={24} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>

                  <ScrollView style={styles.modalScroll}>
                    <View style={styles.summaryBar}>
                      <View style={styles.summaryItem}>
                        <Text style={[styles.summaryVal, { color: '#059669' }]}>
                          {selectedSession.presentCount}
                        </Text>
                        <Text style={styles.summaryLbl}>Total Present</Text>
                      </View>
                      <View style={styles.summaryItem}>
                        <Text style={[styles.summaryVal, { color: '#DC2626' }]}>
                          {selectedSession.absentCount}
                        </Text>
                        <Text style={styles.summaryLbl}>Total Absent</Text>
                      </View>
                      <View style={styles.summaryItem}>
                        <Text style={styles.summaryVal}>{selectedSession.totalStudents}</Text>
                        <Text style={styles.summaryLbl}>Total Strength</Text>
                      </View>
                    </View>

                    {selectedSession.rejectionReason && (
                      <View style={styles.remarksBox}>
                        <Text style={styles.remarksTitle}>HOD Review / Correction Note:</Text>
                        <Text style={styles.remarksBody}>{selectedSession.rejectionReason}</Text>
                      </View>
                    )}

                    <Text style={styles.rollCallListHeading}>ROLL CALL ENTRIES</Text>
                    <View style={styles.recordsList}>
                      {selectedSession.records && selectedSession.records.length > 0 ? (
                        selectedSession.records.map((rec) => (
                          <View key={rec.id || rec.studentId} style={styles.recRow}>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.recName}>{rec.studentId}</Text>
                              {rec.remarks && <Text style={styles.recRoll}>{rec.remarks}</Text>}
                            </View>
                            <Badge
                              label={rec.status === 'P' ? 'PRESENT' : rec.status === 'A' ? 'ABSENT' : 'ON DUTY'}
                              variant={
                                rec.status === 'P'
                                  ? 'success'
                                  : rec.status === 'A'
                                  ? 'error'
                                  : 'warning'
                              }
                              size="sm"
                            />
                          </View>
                        ))
                      ) : (
                        <Text style={styles.noRecText}>
                          (Session strength: {selectedSession.presentCount} present,{' '}
                          {selectedSession.absentCount} absent, {selectedSession.odCount || 0} OD)
                        </Text>
                      )}
                    </View>
                  </ScrollView>
                </>
              )}
            </View>
          </TouchableOpacity>
        </Modal>
      </ScrollView>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  filterCard: {
    padding: 16,
    borderRadius: 14,
    gap: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    width: 85,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
    marginRight: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: '#FFF',
  },
  centerBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  emptyCard: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  sessionCard: {
    flex: 1,
    minWidth: 320,
    maxWidth: 580,
    padding: 16,
    borderRadius: 14,
    gap: 10,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  subjectName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  slotText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  sessionBody: {
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 10,
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowText: {
    fontSize: 12,
    color: Colors.textSecondary,
    flex: 1,
  },
  bold: {
    fontWeight: '700',
    color: Colors.text,
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  statPill: {
    alignItems: 'center',
  },
  statNum: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  sessionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 8,
  },
  viewDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
  },
  viewDetailsText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 580,
    maxHeight: '85%',
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  modalScroll: {
    marginTop: 12,
  },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: Colors.surfaceSubtle,
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryVal: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  summaryLbl: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  remarksBox: {
    backgroundColor: Colors.primarySoft,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  remarksTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
  },
  remarksBody: {
    fontSize: 12,
    color: Colors.text,
    marginTop: 2,
  },
  rollCallListHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  recordsList: {
    gap: 6,
  },
  recRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: 8,
    borderRadius: 6,
  },
  recName: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  recRoll: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  noRecText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
});
