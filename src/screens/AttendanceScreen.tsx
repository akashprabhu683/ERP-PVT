import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { AcademicYear, AttendanceSession, AttendanceStatus, SectionItem, Department, Student } from '../types/attendance';
import { useAttendance } from '../context/AttendanceContext';
import { YearCard } from '../components/attendance/YearCard';
import { DepartmentCard } from '../components/attendance/DepartmentCard';
import { SectionCard } from '../components/attendance/SectionCard';
import { TinderDeck } from '../components/attendance/TinderDeck';
import { ReviewSheet } from '../components/attendance/ReviewSheet';

interface AttendanceScreenProps {
  onSessionSubmitted?: () => void;
}

export const AttendanceScreen: React.FC<AttendanceScreenProps> = ({ onSessionSubmitted }) => {
  const { departments, sections, todaySessions, faculty, getStudentsForSection, saveSession } = useAttendance();

  // Drilldown steps: 1 = Year, 2 = Dept, 3 = Section
  const [selectedYear, setSelectedYear] = useState<AcademicYear | null>(null);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);

  // Active roll-call state
  const [activeSection, setActiveSection] = useState<SectionItem | null>(null);
  const [activeStudents, setActiveStudents] = useState<Student[]>([]);
  const [isSwipingDeckOpen, setIsSwipingDeckOpen] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  // Pending records from swiping
  const [pendingStatuses, setPendingStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [pendingRemarks, setPendingRemarks] = useState<Record<string, string>>({});

  // Helper counts
  const getYearSectionCount = (year: AcademicYear) => {
    return sections.filter((s) => s.year === year).length;
  };

  const getDeptSectionCount = (deptId: string) => {
    if (!selectedYear) return 0;
    return sections.filter((s) => s.year === selectedYear && s.departmentId === deptId).length;
  };

  const availableSectionsForStep3 = sections.filter(
    (s) => s.year === selectedYear && s.departmentId === selectedDept?.id
  );

  // Launch roll call for a section
  const handleSelectSection = async (sectionItem: SectionItem) => {
    const students = await getStudentsForSection(
      sectionItem.departmentId,
      sectionItem.year,
      sectionItem.section
    );
    setActiveSection(sectionItem);
    setActiveStudents(students);
    setIsSwipingDeckOpen(true);
  };

  // Called when TinderDeck finishes all cards
  const handleDeckFinish = (
    statuses: Record<string, AttendanceStatus>,
    remarks: Record<string, string>
  ) => {
    setPendingStatuses(statuses);
    setPendingRemarks(remarks);
    setIsSwipingDeckOpen(false);
    setIsReviewOpen(true);
  };

  // Toggle status in ReviewSheet
  const handleToggleStatusInReview = (studentId: string) => {
    setPendingStatuses((prev) => {
      const current = prev[studentId] || 'P';
      return { ...prev, [studentId]: current === 'P' ? 'A' : 'P' };
    });
  };

  const handleUpdateRemarkInReview = (studentId: string, remark: string) => {
    setPendingRemarks((prev) => ({ ...prev, [studentId]: remark }));
  };

  // Final Submit
  const handleFinalSubmit = async () => {
    if (!activeSection) return;

    const totalStudents = activeStudents.length;
    const records = activeStudents.map((s) => ({
      id: `rec-${Date.now()}-${s.id}`,
      sessionId: `sess-${Date.now()}`,
      studentId: s.id,
      status: pendingStatuses[s.id] || 'P',
      remarks: pendingRemarks[s.id],
      markedAt: new Date().toISOString(),
    }));

    const presentCount = records.filter((r) => r.status === 'P').length;
    const absentCount = records.filter((r) => r.status === 'A').length;

    const newSession: AttendanceSession = {
      id: `sess-${Date.now()}`,
      facultyId: faculty.id,
      departmentId: activeSection.departmentId,
      departmentName: selectedDept?.name || 'Computer Science & Engineering',
      year: activeSection.year,
      section: activeSection.section,
      className: activeSection.name,
      sessionDate: new Date().toISOString().split('T')[0],
      timeSlot: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'completed',
      totalStudents,
      presentCount,
      absentCount,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      records,
    };

    await saveSession(newSession);

    setIsReviewOpen(false);
    setActiveSection(null);
    setSelectedDept(null);
    setSelectedYear(null);

    Alert.alert(
      'Attendance Submitted! 🎉',
      `Successfully recorded attendance for ${selectedDept?.code || ''} Year ${newSession.year} ${activeSection.name}.\n${presentCount} Present, ${absentCount} Absent.`,
      [{ text: 'Great', onPress: onSessionSubmitted }]
    );
  };

  const activeTitle = activeSection
    ? `${selectedDept?.code || ''} • Year ${activeSection.year} • ${activeSection.name}`
    : '';

  return (
    <View style={styles.container}>
      {/* Breadcrumb Header */}
      <View style={styles.breadcrumbBar}>
        <View style={styles.breadcrumbRow}>
          <TouchableOpacity
            onPress={() => {
              if (selectedDept) setSelectedDept(null);
              else if (selectedYear) setSelectedYear(null);
            }}
            disabled={!selectedYear}
            style={styles.crumbTouch}
          >
            <Text style={[styles.crumbText, !selectedYear && styles.crumbActive]}>Attendance</Text>
          </TouchableOpacity>

          {selectedYear && (
            <>
              <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} style={styles.crumbSep} />
              <TouchableOpacity
                onPress={() => setSelectedDept(null)}
                disabled={!selectedDept}
                style={styles.crumbTouch}
              >
                <Text style={[styles.crumbText, selectedYear && !selectedDept && styles.crumbActive]}>
                  Year {selectedYear}
                </Text>
              </TouchableOpacity>
            </>
          )}

          {selectedDept && (
            <>
              <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} style={styles.crumbSep} />
              <Text style={[styles.crumbText, styles.crumbActive]} numberOfLines={1}>
                {selectedDept.code}
              </Text>
            </>
          )}
        </View>

        {selectedYear && (
          <TouchableOpacity
            style={styles.resetBtn}
            onPress={() => {
              setSelectedYear(null);
              setSelectedDept(null);
            }}
          >
            <Ionicons name="refresh" size={16} color={Colors.primary} />
            <Text style={styles.resetText}>Reset</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        {/* STEP 1: Academic Year Cards */}
        {!selectedYear && (
          <View>
            <Text style={styles.stepTitle}>Select Academic Year</Text>
            <Text style={styles.stepSubtitle}>Choose the year level to view sections</Text>
            <View style={{ marginTop: 14 }}>
              <YearCard
                year={1}
                title="1st Year"
                semesterText="Semesters 1 & 2 • Freshmen"
                activeClassesCount={getYearSectionCount(1)}
                onPress={() => setSelectedYear(1)}
              />
              <YearCard
                year={2}
                title="2nd Year"
                semesterText="Semesters 3 & 4 • Sophomores"
                activeClassesCount={getYearSectionCount(2)}
                onPress={() => setSelectedYear(2)}
              />
              <YearCard
                year={3}
                title="3rd Year"
                semesterText="Semesters 5 & 6 • Juniors"
                activeClassesCount={getYearSectionCount(3)}
                onPress={() => setSelectedYear(3)}
              />
              <YearCard
                year={4}
                title="4th Year"
                semesterText="Semesters 7 & 8 • Seniors"
                activeClassesCount={getYearSectionCount(4)}
                onPress={() => setSelectedYear(4)}
              />
            </View>
          </View>
        )}

        {/* STEP 2: Department Cards */}
        {selectedYear && !selectedDept && (
          <View>
            <Text style={styles.stepTitle}>Select Department</Text>
            <Text style={styles.stepSubtitle}>
              Year {selectedYear} • Choose academic department
            </Text>
            <View style={{ marginTop: 14 }}>
              {departments.map((dept) => (
                <DepartmentCard
                  key={dept.id}
                  department={dept}
                  classesCount={getDeptSectionCount(dept.id)}
                  onPress={() => setSelectedDept(dept)}
                />
              ))}
            </View>
          </View>
        )}

        {/* STEP 3: Section Cards */}
        {selectedYear && selectedDept && (
          <View>
            <Text style={styles.stepTitle}>Select Section</Text>
            <Text style={styles.stepSubtitle}>
              Year {selectedYear} • {selectedDept.name}
            </Text>
            <View style={{ marginTop: 14 }}>
              {availableSectionsForStep3.length === 0 ? (
                <View style={styles.noClassesCard}>
                  <Ionicons name="folder-open-outline" size={40} color={Colors.textMuted} />
                  <Text style={styles.noClassesTitle}>No Sections Configured</Text>
                  <Text style={styles.noClassesSubtitle}>
                    No active sections registered under this department yet.
                  </Text>
                </View>
              ) : (
                availableSectionsForStep3.map((sec) => {
                  const todaySession = todaySessions.find(
                    (s) =>
                      s.year === sec.year &&
                      s.departmentId === sec.departmentId &&
                      s.section === sec.section
                  );

                  return (
                    <SectionCard
                      key={sec.id}
                      sectionItem={sec}
                      todaySession={todaySession}
                      onPress={() => handleSelectSection(sec)}
                    />
                  );
                })
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* FULL-SCREEN TINDER DECK MODAL */}
      <Modal visible={isSwipingDeckOpen} animationType="slide" onRequestClose={() => setIsSwipingDeckOpen(false)}>
        {activeSection && (
          <TinderDeck
            students={activeStudents}
            className={activeTitle}
            onClose={() => setIsSwipingDeckOpen(false)}
            onFinish={handleDeckFinish}
          />
        )}
      </Modal>

      {/* FULL-SCREEN REVIEW & SUBMIT SHEET MODAL */}
      <Modal visible={isReviewOpen} animationType="slide" onRequestClose={() => setIsReviewOpen(false)}>
        {activeSection && (
          <ReviewSheet
            className={activeTitle}
            students={activeStudents}
            studentStatuses={pendingStatuses}
            studentRemarks={pendingRemarks}
            onToggleStatus={handleToggleStatusInReview}
            onUpdateRemark={handleUpdateRemarkInReview}
            onBackToDeck={() => {
              setIsReviewOpen(false);
              setIsSwipingDeckOpen(true);
            }}
            onSubmit={handleFinalSubmit}
          />
        )}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  breadcrumbBar: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  crumbTouch: {
    paddingVertical: 2,
  },
  crumbText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  crumbActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  crumbSep: {
    marginHorizontal: 6,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: Colors.primarySoft,
    borderRadius: 8,
    gap: 4,
  },
  resetText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: 20,
    paddingBottom: 40,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  stepSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  noClassesCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 10,
  },
  noClassesTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 10,
  },
  noClassesSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
});
