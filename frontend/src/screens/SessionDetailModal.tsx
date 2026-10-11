import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { AttendanceSession, AttendanceStatus, Student } from '../types/attendance';
import { useAttendance } from '../context/AttendanceContext';

interface SessionDetailModalProps {
  session: AttendanceSession | null;
  visible: boolean;
  onClose: () => void;
}

export const SessionDetailModal: React.FC<SessionDetailModalProps> = ({
  session,
  visible,
  onClose,
}) => {
  const { getStudentsForSection, getStudentsForClass } = useAttendance();
  const [students, setStudents] = React.useState<Student[]>([]);

  React.useEffect(() => {
    if (session) {
      if (session.departmentId && session.year && session.section) {
        getStudentsForSection(session.departmentId, session.year, session.section).then(setStudents);
      } else if (session.classId) {
        getStudentsForClass(session.classId).then(setStudents);
      }
    }
  }, [session]);

  if (!session) return null;

  const recordsMap: Record<string, AttendanceStatus> = {};
  const remarksMap: Record<string, string> = {};
  session.records.forEach((r) => {
    recordsMap[r.studentId] = r.status;
    if (r.remarks) remarksMap[r.studentId] = r.remarks;
  });

  const presentPercentage = Math.round((session.presentCount / (session.totalStudents || 1)) * 100);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>
                {session.section ? `Section ${session.section}` : session.className} Roster
              </Text>
              <Text style={styles.subtitle}>
                {session.departmentName} • {session.sessionDate} at {session.timeSlot}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Metric Bar */}
          <View style={styles.metricBar}>
            <View style={styles.metricItem}>
              <Text style={styles.metricVal}>{session.totalStudents}</Text>
              <Text style={styles.metricLabel}>Total</Text>
            </View>
            <View style={[styles.metricItem, styles.presentItem]}>
              <Text style={[styles.metricVal, { color: Colors.presentDark }]}>{session.presentCount}</Text>
              <Text style={styles.metricLabel}>Present</Text>
            </View>
            <View style={[styles.metricItem, styles.absentItem]}>
              <Text style={[styles.metricVal, { color: Colors.absentDark }]}>{session.absentCount}</Text>
              <Text style={styles.metricLabel}>Absent</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={[styles.metricVal, { color: Colors.primary }]}>{presentPercentage}%</Text>
              <Text style={styles.metricLabel}>Rate</Text>
            </View>
          </View>

          {/* Student Roster List */}
          <FlatList
            data={students}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              // If records array has explicit statuses, use it, else default to present
              const status = recordsMap[item.id] !== undefined ? recordsMap[item.id] : 'P';
              const remark = remarksMap[item.id];

              return (
                <View style={styles.row}>
                  <View style={styles.avatarLetterBox}>
                    <Text style={styles.avatarLetterText}>
                      {(item.fullName || 'S').trim().charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.info}>
                    <Text style={styles.rollNo}>Reg No: {item.regNo}</Text>
                    <Text style={styles.name}>{item.fullName}</Text>
                    {remark ? <Text style={styles.remark}>Note: {remark}</Text> : null}
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      status === 'P' ? styles.presentPill : styles.absentPill,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        status === 'P' ? styles.presentPillText : styles.absentPillText,
                      ]}
                    >
                      {status === 'P' ? 'PRESENT' : 'ABSENT'}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '82%',
    paddingTop: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  metricItem: {
    flex: 1,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  presentItem: {
    backgroundColor: Colors.presentSoft,
  },
  absentItem: {
    backgroundColor: Colors.absentSoft,
  },
  metricVal: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  avatarLetterBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginRight: 12,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetterText: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.primary,
  },
  info: {
    flex: 1,
  },
  rollNo: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 1,
  },
  remark: {
    fontSize: 11,
    color: Colors.absentDark,
    fontStyle: 'italic',
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  presentPill: {
    backgroundColor: Colors.presentSoft,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
  },
  absentPill: {
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  presentPillText: {
    color: Colors.presentDark,
  },
  absentPillText: {
    color: Colors.absentDark,
  },
});
