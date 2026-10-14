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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';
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

  // Resolved assignment
  const defaultAsg: TeachingAssignment = {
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

  const assignment = selectedAssignment || defaultAsg;

  // Data states
  const [students, setStudents] = useState<Student[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus | undefined>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadStudentsAndInitialStatus();
  }, [assignment]);

  const loadStudentsAndInitialStatus = async () => {
    try {
      setIsLoading(true);
      const studentList = await mockTeachingService.getStudentsForAssignment(assignment);
      setStudents(studentList);

      // Initialize statusMap
      const newStatusMap: Record<string, AttendanceStatus | undefined> = {};

      if (sessionToCorrect && sessionToCorrect.records && sessionToCorrect.records.length > 0) {
        sessionToCorrect.records.forEach((r) => {
          newStatusMap[r.studentId] = r.status;
        });
      } else {
        // Pre-populate with realistic mock defaults matching Image 2:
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

      setStatusMap(newStatusMap);
    } catch (e) {
      console.warn('Failed to load roster:', e);
    } finally {
      setIsLoading(false);
    }
  };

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

    return {
      present: p,
      absent: a,
      onDuty: od,
      unmarked,
      total: students.length,
    };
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
  const handleSubmit = async () => {
    if (counts.unmarked > 0) {
      showWarning(`${counts.unmarked} students still have no status. Please mark all students before submitting.`);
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
          <Ionicons name="chevron-back" size={20} color="#0F172A" />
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
        {/* 2. Stat Cards Row (4 Cards) */}
        <View style={styles.statsRow}>
          {/* Present */}
          <View style={styles.statCardPresent}>
            <Text style={styles.statNumberPresent}>{counts.present}</Text>
            <Text style={styles.statLabelPresent}>Present</Text>
          </View>

          {/* Absent */}
          <View style={styles.statCardAbsent}>
            <Text style={styles.statNumberAbsent}>{counts.absent}</Text>
            <Text style={styles.statLabelAbsent}>Absent</Text>
          </View>

          {/* On duty */}
          <View style={styles.statCardOD}>
            <Text style={styles.statNumberOD}>{counts.onDuty}</Text>
            <Text style={styles.statLabelOD}>On duty</Text>
          </View>

          {/* Unmarked */}
          <View style={styles.statCardUnmarked}>
            <Text style={styles.statNumberUnmarked}>{counts.unmarked}</Text>
            <Text style={styles.statLabelUnmarked}>Unmarked</Text>
          </View>
        </View>

        {/* 3. Search Bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search roll no. or name"
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
        </View>

        {/* 4. Warning Alert Banner (Visible if unmarked > 0) */}
        {counts.unmarked > 0 && (
          <View style={styles.warningBanner}>
            <Text style={styles.warningBannerText}>
              {counts.unmarked} {counts.unmarked === 1 ? 'student has' : 'students have'} no status. Mark everyone to submit.
            </Text>
          </View>
        )}

        {/* 5. Student List */}
        {isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#1D4ED8" />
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
      <View style={[styles.bottomBar, { paddingBottom: 10 + bottomInset }]}>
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
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.88}
          >
            <Text style={styles.activeSubmitBtnText}>
              {isSubmitting ? 'Submitting...' : 'Submit Attendance'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: Platform.OS === 'web' ? 10 : 8,
    paddingBottom: 8,
    backgroundColor: '#F8FAFC',
  },
  backButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 1,
  },

  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingBottom: 16,
  },

  /* Stats Row */
  statsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
    marginTop: 2,
  },
  statCardPresent: {
    flex: 1,
    backgroundColor: '#DCFCE7', // light green
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNumberPresent: {
    fontSize: 16,
    fontWeight: '800',
    color: '#166534',
  },
  statLabelPresent: {
    fontSize: 10,
    fontWeight: '600',
    color: '#166534',
    marginTop: 1,
  },

  statCardAbsent: {
    flex: 1,
    backgroundColor: '#FEE2E2', // light red
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNumberAbsent: {
    fontSize: 16,
    fontWeight: '800',
    color: '#991B1B',
  },
  statLabelAbsent: {
    fontSize: 10,
    fontWeight: '600',
    color: '#991B1B',
    marginTop: 1,
  },

  statCardOD: {
    flex: 1,
    backgroundColor: '#FEF3C7', // light amber
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNumberOD: {
    fontSize: 16,
    fontWeight: '800',
    color: '#92400E',
  },
  statLabelOD: {
    fontSize: 10,
    fontWeight: '600',
    color: '#92400E',
    marginTop: 1,
  },

  statCardUnmarked: {
    flex: 1,
    backgroundColor: '#E2E8F0', // light slate/blue
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNumberUnmarked: {
    fontSize: 16,
    fontWeight: '800',
    color: '#334155',
  },
  statLabelUnmarked: {
    fontSize: 10,
    fontWeight: '600',
    color: '#334155',
    marginTop: 1,
  },

  /* Search Bar */
  searchContainer: {
    marginBottom: 8,
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingVertical: 6.5,
    paddingHorizontal: 12,
    fontSize: 12.5,
    color: '#0F172A',
  },

  /* Warning Banner */
  warningBanner: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  warningBannerText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#92400E',
    lineHeight: 15,
  },

  /* Student List */
  studentList: {
    gap: 5,
  },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 6.5,
    paddingHorizontal: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 2,
    elevation: 1,
  },
  studentCardUnmarked: {
    borderWidth: 1.5,
    borderColor: '#F59E0B', // Amber outline for unmarked students!
  },
  studentInfo: {
    flex: 1,
    paddingRight: 8,
  },
  studentRegNo: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 1,
    letterSpacing: 0.2,
  },
  studentName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },

  /* Toggle Buttons */
  toggleGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  toggleBtn: {
    width: 36,
    height: 29,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
  },

  /* Active Button States */
  toggleBtnPresentActive: {
    backgroundColor: '#15803D', // Dark green
    borderColor: '#15803D',
  },
  toggleBtnAbsentActive: {
    backgroundColor: '#B91C1C', // Dark red
    borderColor: '#B91C1C',
  },
  toggleBtnODActive: {
    backgroundColor: '#B45309', // Dark amber
    borderColor: '#B45309',
  },
  toggleBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  /* Loading */
  loadingBox: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12.5,
    color: '#64748B',
  },

  /* Bottom Fixed Bar */
  bottomBar: {
    paddingHorizontal: 14,
    paddingTop: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  disabledSubmitBtn: {
    backgroundColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledSubmitBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#475569',
  },
  activeSubmitBtn: {
    backgroundColor: '#15803D',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#15803D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  activeSubmitBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
});
