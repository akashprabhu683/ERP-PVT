import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Student, AttendanceStatus } from '../../types/attendance';

interface JumpToRollModalProps {
  visible: boolean;
  onClose: () => void;
  students: Student[];
  studentStatuses: Record<string, AttendanceStatus>;
  onSelectStudent: (index: number, newStatus?: AttendanceStatus) => void;
}

export const JumpToRollModal: React.FC<JumpToRollModalProps> = ({
  visible,
  onClose,
  students,
  studentStatuses,
  onSelectStudent,
}) => {
  const [search, setSearch] = useState('');

  const filtered = students.filter(
    (s) =>
      s.rollNo.toLowerCase().includes(search.toLowerCase()) ||
      s.fullName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Jump to Student</Text>
              <Text style={styles.subtitle}>Search by roll number or name for late arrivals</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Search Input */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
            <TextInput
              style={styles.input}
              placeholder="Search Roll No (e.g. 014) or Name..."
              placeholderTextColor={Colors.textMuted}
              value={search}
              onChangeText={setSearch}
              autoFocus
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Student List */}
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item, index }) => {
              const originalIndex = students.findIndex((s) => s.id === item.id);
              const status = studentStatuses[item.id];

              return (
                <View style={styles.row}>
                  <Image source={{ uri: item.avatarUrl }} style={styles.avatar} />
                  <View style={styles.info}>
                    <Text style={styles.rollNo}>{item.rollNo}</Text>
                    <Text style={styles.name}>{item.fullName}</Text>
                  </View>

                  <View style={styles.actions}>
                    {/* Quick Mark Present */}
                    <TouchableOpacity
                      style={[
                        styles.statusBtn,
                        status === 'P' ? styles.statusBtnPActive : styles.statusBtnInactive,
                      ]}
                      onPress={() => {
                        onSelectStudent(originalIndex, 'P');
                        onClose();
                      }}
                    >
                      <Text
                        style={[
                          styles.statusBtnText,
                          status === 'P' ? styles.statusBtnTextActive : styles.statusBtnTextInactive,
                        ]}
                      >
                        P
                      </Text>
                    </TouchableOpacity>

                    {/* Quick Mark Absent */}
                    <TouchableOpacity
                      style={[
                        styles.statusBtn,
                        status === 'A' ? styles.statusBtnAActive : styles.statusBtnInactive,
                      ]}
                      onPress={() => {
                        onSelectStudent(originalIndex, 'A');
                        onClose();
                      }}
                    >
                      <Text
                        style={[
                          styles.statusBtnText,
                          status === 'A' ? styles.statusBtnTextActive : styles.statusBtnTextInactive,
                        ]}
                      >
                        A
                      </Text>
                    </TouchableOpacity>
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
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '75%',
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
    fontWeight: '700',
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    marginHorizontal: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    backgroundColor: Colors.border,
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
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  statusBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBtnInactive: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusBtnPActive: {
    backgroundColor: Colors.present,
  },
  statusBtnAActive: {
    backgroundColor: Colors.absent,
  },
  statusBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  statusBtnTextActive: {
    color: Colors.surface,
  },
  statusBtnTextInactive: {
    color: Colors.textSecondary,
  },
});
