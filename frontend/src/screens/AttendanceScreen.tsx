import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { mockTeachingService } from '../services/mock/mockTeachingService';
import {
  TeachingAssignment,
  AttendanceSession,
  Student,
  AttendanceStatus,
  AttendanceRecord,
} from '../types/attendance';
import { getMobileBottomInset } from '../utils/safeArea';

interface AttendanceScreenProps {
  onSessionSubmitted?: () => void;
  selectedAssignment?: TeachingAssignment | null;
  sessionToCorrect?: AttendanceSession | null;
  onNavigateBack?: () => void;
}

export const AttendanceScreen: React.FC<AttendanceScreenProps> = ({
  onSessionSubmitted,
  selectedAssignment,
  sessionToCorrect,
  onNavigateBack,
}) => {
  const { currentUser } = useAuth();
  const { showSuccess, showWarning } = useToast();
  const staffId = currentUser?.staffId || 'FAC001';
  const insets = useSafeAreaInsets();
  const bottomInset = getMobileBottomInset(insets.bottom);

  // Resolved assignment (memoized to avoid new object reference on every render)
  const assignment = useMemo<TeachingAssignment>(() => {
    if (selectedAssignment) return selectedAssignment;
    return {
      id: 'asg-rajesh-p3',
      facultyId: staffId,
      facultyName: currentUser?.fullName || 'Dr. Rajesh Sharma',
      homeDepartmentId: 'dept-cse',
      homeDepartmentName: 'Computer Science & Engineering',
      teachingDepartmentId: 'dept-cse',
      teachingDepartmentName: 'Computer Science & Engineering',
      year: 2,
      section: 'A',
      className: 'CSE · Year 2 · Section A',
      subjectCode: 'CS8391',
      subjectName: 'Data Structures',
      periodId: 'P3',
      dayOfWeek: 'Monday',
      room: 'Hall 201',
    };
  }, [selectedAssignment, staffId, currentUser?.fullName]);

  // Data states
  const [students, setStudents] = useState<Student[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus | undefined>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReviewModalVisible, setIsReviewModalVisible] = useState(false);

  const assignmentId = assignment.id;
  const sessionCorrectionId = sessionToCorrect?.id;

  useEffect(() => {
    let isCancelled = false;

    const loadStudentsAndInitialStatus = async () => {
      try {
        setIsLoading(true);
        const studentList = await mockTeachingService.getStudentsForAssignment(assignment);
        if (isCancelled) return;
        setStudents(studentList);

        // Initialize statusMap
        const newStatusMap: Record<string, AttendanceStatus | undefined> = {};

        if (sessionToCorrect && sessionToCorrect.records && sessionToCorrect.records.length > 0) {
          sessionToCorrect.records.forEach((r) => {
            newStatusMap[r.studentId] = r.status;
          });
        } else {
          // Pre-populate with realistic mock defaults matching Image 05-Roll-call-P-A-OD:
          // 38 Present, 3 Absent, 2 On duty, 2 Unmarked
          studentList.forEach((s, idx) => {
            if (idx === 0) {
              newStatusMap[s.id] = 'P'; // 22CS001 Arun Kumar
            } else if (idx === 1) {
              newStatusMap[s.id] = 'A'; // 22CS002 Divya S
            } else if (idx === 2) {
              newStatusMap[s.id] = 'OD'; // 22CS003 Karthik R
            } else if (idx === 3) {
              newStatusMap[s.id] = 'P'; // 22CS004 Meena L
            } else if (idx === 4) {
              newStatusMap[s.id] = undefined; // 22CS005 Naveen P (UNMARKED)
            } else if (idx === 5) {
              newStatusMap[s.id] = undefined; // 22CS006 Pooja S (UNMARKED)
            } else if (idx === 6 || idx === 7) {
              newStatusMap[s.id] = 'A'; // 2 more absentees (Total 3 Absent)
            } else if (idx === 8) {
              newStatusMap[s.id] = 'OD'; // 1 more OD (Total 2 On Duty)
            } else {
              newStatusMap[s.id] = 'P'; // remaining Present (Total 38 Present)
            }
          });
        }

        if (isCancelled) return;
        setStatusMap(newStatusMap);
      } catch (e) {
        console.warn('Failed to load roster:', e);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadStudentsAndInitialStatus();

    return () => {
      isCancelled = true;
    };
  }, [assignmentId, sessionCorrectionId]);

  // Toggle or set status for a student
  const handleToggleStatus = (studentId: string, status: AttendanceStatus) => {
    setStatusMap((prev) => ({
      ...prev,
      [studentId]: prev[studentId] === status ? undefined : status,
    }));
  };

  // Live Statistics
  const counts = useMemo(() => {
    let p = 0;
    let a = 0;
    let od = 0;
    let unmarked = 0;

    students.forEach((s) => {
      const st = statusMap[s.id];
      if (st === 'P') p++;
      else if (st === 'A') a++;
      else if (st === 'OD') od++;
      else unmarked++;
    });

    const total = students.length;
    const rate = total > 0 ? Math.round(((p + od) / total) * 100) : 0;

    return {
      present: p,
      absent: a,
      onDuty: od,
      unmarked,
      total,
      rate,
    };
  }, [students, statusMap]);

  // Absentees list for review sheet
  const absentees = useMemo(() => {
    return students.filter((s) => statusMap[s.id] === 'A');
  }, [students, statusMap]);

  // Search Filter
  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase().trim();
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.regNo.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  // Submission
  const handleConfirmSubmit = async () => {
    if (counts.unmarked > 0) {
      showWarning(`${counts.unmarked} students still have no status. Please mark all students before submitting.`);
      setIsReviewModalVisible(false);
      return;
    }

    try {
      setIsSubmitting(true);
      const records: AttendanceRecord[] = students.map((s) => ({
        id: `rec-${s.id}`,
        sessionId: sessionToCorrect?.id || `sess-${Date.now()}`,
        studentId: s.id,
        status: statusMap[s.id] || 'P',
        markedAt: new Date().toISOString(),
      }));

      await mockTeachingService.submitAttendance(
        assignment,
        staffId,
        currentUser?.fullName || 'Dr. Rajesh Sharma',
        assignment.periodId,
        records,
        counts.present,
        counts.absent,
        counts.onDuty,
        sessionToCorrect?.id
      );

      setIsReviewModalVisible(false);
      showSuccess('Attendance Submitted', `${assignment.className} roll call has been submitted for HOD review.`);

      if (onSessionSubmitted) {
        onSessionSubmitted();
      } else if (onNavigateBack) {
        onNavigateBack();
      }
    } catch (e: any) {
      showWarning('Submission Failed', e.message || 'Could not submit attendance session.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* 1. Top Header Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onNavigateBack || onSessionSubmitted}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color={Colors.text} />
        </TouchableOpacity>

        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {assignment.className || 'CSE · Year 2 · Section A'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {assignment.periodId || 'P3'} · 10:10–11:00 · {students.length} students
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. Stat Cards Row (4 Pills: Present, Absent, On duty, Left) */}
        <View style={styles.statsRow}>
          {/* Present */}
          <View style={[styles.statCard, { backgroundColor: Colors.presentSoft }]}>
            <Text style={[styles.statNumber, { color: Colors.presentText }]}>{counts.present}</Text>
            <Text style={[styles.statLabel, { color: Colors.presentText }]}>Present</Text>
          </View>

          {/* Absent */}
          <View style={[styles.statCard, { backgroundColor: Colors.absentSoft }]}>
            <Text style={[styles.statNumber, { color: Colors.absentText }]}>{counts.absent}</Text>
            <Text style={[styles.statLabel, { color: Colors.absentText }]}>Absent</Text>
          </View>

          {/* On duty */}
          <View style={[styles.statCard, { backgroundColor: Colors.odSoft }]}>
            <Text style={[styles.statNumber, { color: Colors.odText }]}>{counts.onDuty}</Text>
            <Text style={[styles.statLabel, { color: Colors.odText }]}>On duty</Text>
          </View>

          {/* Left / Unmarked */}
          <View style={[styles.statCard, { backgroundColor: Colors.unmarkedSoft }]}>
            <Text style={[styles.statNumber, { color: Colors.unmarkedText }]}>{counts.unmarked}</Text>
            <Text style={[styles.statLabel, { color: Colors.unmarkedText }]}>Left</Text>
          </View>
        </View>

        {/* 3. Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={17} color={Colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search roll no. or name"
            placeholderTextColor={Colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* 4. Warning Alert Banner (Matches 05-Roll-call-P-A-OD.png) */}
        {counts.unmarked > 0 && (
          <View style={styles.warningBanner}>
            <Text style={styles.warningBannerText}>
              {counts.unmarked === 1
                ? 'One name still blank. Mark them to submit.'
                : counts.unmarked === 2
                ? 'Two names still blank. Mark them to submit.'
                : `${counts.unmarked} names still blank. Mark them to submit.`}
            </Text>
          </View>
        )}

        {/* 5. Student List */}
        {isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading student roster...</Text>
          </View>
        ) : (
          <View style={styles.studentList}>
            {filteredStudents.map((student) => {
              const currentStatus = statusMap[student.id];
              const isUnmarked = currentStatus === undefined;

              return (
                <View
                  key={student.id}
                  style={[
                    styles.studentCard,
                    isUnmarked && styles.studentCardUnmarked,
                  ]}
                >
                  {/* Left: Reg No and Name */}
                  <View style={styles.studentInfo}>
                    <Text style={styles.studentRegNo}>{student.regNo}</Text>
                    <Text style={styles.studentName} numberOfLines={1}>
                      {student.fullName}
                    </Text>
                  </View>

                  {/* Right: Toggle Button Group [ P ] [ A ] [ OD ] */}
                  <View style={styles.toggleGroup}>
                    {/* [ P ] Button */}
                    <TouchableOpacity
                      style={[
                        styles.toggleBtn,
                        currentStatus === 'P' && styles.toggleBtnPresentActive,
                      ]}
                      onPress={() => handleToggleStatus(student.id, 'P')}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.toggleBtnText,
                          currentStatus === 'P' && styles.toggleBtnTextActive,
                        ]}
                      >
                        P
                      </Text>
                    </TouchableOpacity>

                    {/* [ A ] Button */}
                    <TouchableOpacity
                      style={[
                        styles.toggleBtn,
                        currentStatus === 'A' && styles.toggleBtnAbsentActive,
                      ]}
                      onPress={() => handleToggleStatus(student.id, 'A')}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.toggleBtnText,
                          currentStatus === 'A' && styles.toggleBtnTextActive,
                        ]}
                      >
                        A
                      </Text>
                    </TouchableOpacity>

                    {/* [ OD ] Button */}
                    <TouchableOpacity
                      style={[
                        styles.toggleBtn,
                        currentStatus === 'OD' && styles.toggleBtnODActive,
                      ]}
                      onPress={() => handleToggleStatus(student.id, 'OD')}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.toggleBtnText,
                          currentStatus === 'OD' && styles.toggleBtnTextActive,
                        ]}
                      >
                        OD
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* 6. Sticky Bottom Action Button */}
      <View style={[styles.bottomBar, { paddingBottom: 12 + bottomInset }]}>
        {counts.unmarked > 0 ? (
          <TouchableOpacity
            style={styles.disabledSubmitBtn}
            disabled={true}
            activeOpacity={1}
          >
            <Text style={styles.disabledSubmitBtnText}>
              Mark {counts.unmarked} more to submit
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.activeSubmitBtn}
            onPress={() => setIsReviewModalVisible(true)}
            activeOpacity={0.88}
          >
            <Text style={styles.activeSubmitBtnText}>
              Review & Submit
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 7. Review and Submit Modal (Matches 06-Review-and-submit.png) */}
      <Modal
        visible={isReviewModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsReviewModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: 18 + bottomInset }]}>
            {/* Sheet Handle */}
            <View style={styles.sheetHandle} />

            {/* Title */}
            <Text style={styles.modalTitle}>Check before you submit</Text>
            <Text style={styles.modalSubtitle}>
              {assignment.className} · {assignment.periodId}
            </Text>

            {/* 4 Stat Overview Cards */}
            <View style={styles.reviewStatsGrid}>
              <View style={[styles.reviewStatCard, { backgroundColor: Colors.presentSoft }]}>
                <Text style={[styles.reviewStatNumber, { color: Colors.presentText }]}>{counts.present}</Text>
                <Text style={[styles.reviewStatLabel, { color: Colors.presentText }]}>Present</Text>
              </View>
              <View style={[styles.reviewStatCard, { backgroundColor: Colors.absentSoft }]}>
                <Text style={[styles.reviewStatNumber, { color: Colors.absentText }]}>{counts.absent}</Text>
                <Text style={[styles.reviewStatLabel, { color: Colors.absentText }]}>Absent</Text>
              </View>
              <View style={[styles.reviewStatCard, { backgroundColor: Colors.odSoft }]}>
                <Text style={[styles.reviewStatNumber, { color: Colors.odText }]}>{counts.onDuty}</Text>
                <Text style={[styles.reviewStatLabel, { color: Colors.odText }]}>On duty</Text>
              </View>
              <View style={[styles.reviewStatCard, { backgroundColor: Colors.surfaceSubtle }]}>
                <Text style={[styles.reviewStatNumber, { color: Colors.text }]}>{counts.rate}%</Text>
                <Text style={[styles.reviewStatLabel, { color: Colors.textMuted }]}>Rate</Text>
              </View>
            </View>

            {/* "Only the absentees" List */}
            <View style={styles.absenteesSection}>
              <Text style={styles.absenteesHeading}>Only the absentees</Text>
              {absentees.length === 0 ? (
                <Text style={styles.noAbsenteesText}>No students marked absent (100% attendance).</Text>
              ) : (
                <ScrollView style={styles.absenteesScroll} showsVerticalScrollIndicator={false}>
                  {absentees.map((s) => (
                    <View key={s.id} style={styles.absenteeRow}>
                      <View style={styles.absenteeInfo}>
                        <Text style={styles.absenteeRegNo}>{s.regNo}</Text>
                        <Text style={styles.absenteeName}>{s.fullName}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.markPresentBtn}
                        onPress={() => handleToggleStatus(s.id, 'P')}
                      >
                        <Text style={styles.markPresentBtnText}>Mark present</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Actions: Confirm and submit + Back to roster */}
            <TouchableOpacity
              style={styles.confirmSubmitBtn}
              onPress={handleConfirmSubmit}
              disabled={isSubmitting}
              activeOpacity={0.88}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmSubmitBtnText}>Confirm and submit</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.backToRosterBtn}
              onPress={() => setIsReviewModalVisible(false)}
              activeOpacity={0.7}
            >
              <Text style={styles.backToRosterBtnText}>Back to roster</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'web' ? 12 : 8,
    paddingBottom: 10,
    backgroundColor: Colors.background,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: 1,
  },

  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },

  /* 4-Stat Pills Row */
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
    marginTop: 4,
  },
  statCard: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNumber: {
    fontSize: 16,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 1,
  },

  /* Search Bar */
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'web' ? 7 : 5,
    marginBottom: 10,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
    paddingVertical: 0,
  },

  /* Warning Banner (05-Roll-call-P-A-OD.png) */
  warningBanner: {
    backgroundColor: Colors.warningBanner,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  warningBannerText: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.warningBannerText,
    lineHeight: 17,
  },

  /* Student List */
  studentList: {
    gap: 7,
  },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 8,
    paddingHorizontal: 12,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 2,
    elevation: 1,
  },
  studentCardUnmarked: {
    borderWidth: 1.5,
    borderColor: Colors.unmarkedBorder, // Golden outline for unmarked students
  },
  studentInfo: {
    flex: 1,
    paddingRight: 8,
  },
  studentRegNo: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textMuted,
    marginBottom: 2,
    letterSpacing: 0.2,
  },
  studentName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.text,
  },

  /* Toggle Buttons */
  toggleGroup: {
    flexDirection: 'row',
    gap: 5,
  },
  toggleBtn: {
    width: 36,
    height: 30,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },

  /* Active Button States */
  toggleBtnPresentActive: {
    backgroundColor: Colors.present,
    borderColor: Colors.present,
  },
  toggleBtnAbsentActive: {
    backgroundColor: Colors.absent,
    borderColor: Colors.absent,
  },
  toggleBtnODActive: {
    backgroundColor: Colors.od,
    borderColor: Colors.od,
  },
  toggleBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  /* Loading */
  loadingBox: {
    paddingVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12.5,
    color: Colors.textMuted,
  },

  /* Bottom Bar */
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  disabledSubmitBtn: {
    backgroundColor: Colors.unmarkedSoft,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledSubmitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  activeSubmitBtn: {
    backgroundColor: Colors.amber,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.amberDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  activeSubmitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.ctaText,
    letterSpacing: -0.1,
  },

  /* Review and Submit Bottom Sheet (06-Review-and-submit.png) */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '85%',
  },
  sheetHandle: {
    width: 38,
    height: 4,
    backgroundColor: Colors.borderDark,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  modalSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: 2,
    marginBottom: 14,
  },
  reviewStatsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  reviewStatCard: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewStatNumber: {
    fontSize: 17,
    fontWeight: '800',
  },
  reviewStatLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 2,
  },
  absenteesSection: {
    marginBottom: 16,
  },
  absenteesHeading: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 8,
  },
  noAbsenteesText: {
    fontSize: 12,
    color: Colors.textMuted,
    paddingVertical: 8,
  },
  absenteesScroll: {
    maxHeight: 130,
  },
  absenteeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  absenteeInfo: {
    flex: 1,
  },
  absenteeRegNo: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  absenteeName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  markPresentBtn: {
    backgroundColor: Colors.presentSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  markPresentBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.presentText,
  },
  confirmSubmitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  confirmSubmitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  backToRosterBtn: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backToRosterBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Colors.text,
  },
});
