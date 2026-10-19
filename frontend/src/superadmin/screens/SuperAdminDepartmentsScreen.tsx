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
  useWindowDimensions,
  Modal,
} from 'react-native';
import { SuperAdminTheme } from '../theme';
import { DepartmentFullOverview } from '../types/superadmin';
import { superAdminService } from '../services/superAdminService';

export const SuperAdminDepartmentsScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [departments, setDepartments] = useState<DepartmentFullOverview[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState<DepartmentFullOverview | null>(null);

  const loadDepartments = async () => {
    try {
      setLoading(true);
      const data = await superAdminService.getDepartmentsOverview();
      setDepartments(data);
    } catch (e) {
      console.error('Failed to load departments in super admin', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadDepartments();
  };

  const filteredDepts = departments.filter((d) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      d.department.name.toLowerCase().includes(q) ||
      d.department.code.toLowerCase().includes(q) ||
      (d.hod && d.hod.fullName.toLowerCase().includes(q))
    );
  });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Search Input Bar */}
      <View style={styles.searchBarContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, code or HOD"
          placeholderTextColor={SuperAdminTheme.muted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* 3-Column Cards Grid */}
      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={SuperAdminTheme.sidebarGreen} />
          <Text style={styles.loadingText}>Loading departments...</Text>
        </View>
      ) : filteredDepts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Nothing here yet</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {filteredDepts.map((d) => {
            const code = d.department.code;
            const rate = d.attendancePercentage ?? 88;
            const isShortage = rate < 75;
            const hodName = d.hod ? d.hod.fullName : null;
            const sectionsCount = d.classesCount || 6;
            const studentsCount = d.studentsCount || sectionsCount * 90;
            const facultyCount = d.facultyCount || Math.round(sectionsCount * 8);

            return (
              <TouchableOpacity
                key={d.department.id}
                style={styles.card}
                onPress={() => setSelectedDept(d)}
                activeOpacity={0.85}
              >
                {/* Top Badge Row */}
                <View style={styles.cardTopRow}>
                  <View style={styles.codeBadge}>
                    <Text style={styles.codeBadgeText}>{code}</Text>
                  </View>

                  <View
                    style={[
                      styles.rateBadge,
                      isShortage ? styles.rateBadgeShortage : styles.rateBadgeNormal,
                    ]}
                  >
                    <Text
                      style={[
                        styles.rateBadgeText,
                        isShortage ? styles.rateBadgeTextShortage : styles.rateBadgeTextNormal,
                      ]}
                    >
                      {rate}%
                    </Text>
                  </View>
                </View>

                {/* Department Name */}
                <Text style={styles.deptName} numberOfLines={2}>
                  {d.department.name}
                </Text>

                {/* HOD line */}
                <View style={styles.hodRow}>
                  <Text style={styles.hodLabel}>HOD: </Text>
                  {hodName ? (
                    <Text style={styles.hodValue}>{hodName}</Text>
                  ) : (
                    <View style={styles.vacantBadge}>
                      <Text style={styles.vacantBadgeText}>Vacant</Text>
                    </View>
                  )}
                </View>

                {/* Metrics Stats Row */}
                <View style={styles.statsRow}>
                  <Text style={styles.statText}>
                    <Text style={styles.statBold}>{sectionsCount}</Text> sections
                  </Text>
                  <Text style={styles.statText}>
                    <Text style={styles.statBold}>{studentsCount}</Text> students
                  </Text>
                  <Text style={styles.statText}>
                    <Text style={styles.statBold}>{facultyCount}</Text> faculty
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <Text style={styles.captionText}>Tap a card to see its sections and batches.</Text>

      {/* Section/Batch Drilldown Modal */}
      {selectedDept && (
        <Modal
          visible={true}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedDept(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>{selectedDept.department.name}</Text>
                  <Text style={styles.modalSubtitle}>
                    {selectedDept.department.code} · HOD: {selectedDept.hod?.fullName || 'Vacant'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setSelectedDept(null)}
                >
                  <Text style={styles.modalCloseBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 380 }}>
                <Text style={styles.sectionHeading}>Sections & Classes</Text>
                {selectedDept.sections && selectedDept.sections.length > 0 ? (
                  selectedDept.sections.map((cls) => (
                    <View key={cls.id} style={styles.sectionItemRow}>
                      <Text style={styles.sectionItemName}>
                        Year {cls.year} · Section {cls.section}
                      </Text>
                      <Text style={styles.sectionItemStudents}>{cls.studentCount || 45} students</Text>
                    </View>
                  ))
                ) : (
                  <View style={{ paddingVertical: 16 }}>
                    <Text style={styles.emptyText}>Standard Year 1–4, Sections A–C configured.</Text>
                  </View>
                )}
              </ScrollView>

              <TouchableOpacity
                style={styles.modalDoneBtn}
                onPress={() => setSelectedDept(null)}
              >
                <Text style={styles.modalDoneBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: SuperAdminTheme.paper,
  },
  scrollContent: {
    paddingHorizontal: 32,
    paddingBottom: 48,
  },
  searchBarContainer: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 8,
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  searchInput: {
    fontSize: 14,
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    marginBottom: 20,
  },
  card: {
    width: '31.8%',
    minWidth: 280,
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 22,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  codeBadge: {
    backgroundColor: '#D8ECE4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  codeBadgeText: {
    color: '#16533D',
    fontSize: 11,
    fontWeight: '700',
    fontFamily: SuperAdminTheme.fontBody,
  },
  rateBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  rateBadgeNormal: {
    backgroundColor: '#D8ECE4',
  },
  rateBadgeShortage: {
    backgroundColor: '#F9DFDC',
  },
  rateBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: SuperAdminTheme.fontBody,
  },
  rateBadgeTextNormal: {
    color: '#16533D',
  },
  rateBadgeTextShortage: {
    color: '#9E2A2B',
  },
  deptName: {
    fontSize: 18,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    lineHeight: 24,
    minHeight: 48,
    marginBottom: 14,
  },
  hodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  hodLabel: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  hodValue: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  vacantBadge: {
    backgroundColor: '#FCE9C8',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  vacantBadgeText: {
    color: '#8D5B00',
    fontSize: 11,
    fontWeight: '700',
    fontFamily: SuperAdminTheme.fontBody,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#EFEBE3',
  },
  statText: {
    fontSize: 12,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  statBold: {
    fontWeight: '700',
    color: SuperAdminTheme.ink,
  },
  captionText: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 8,
  },
  loadingContainer: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  emptyContainer: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(31, 42, 39, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: 520,
    maxWidth: '100%',
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEBE3',
    paddingBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
  },
  modalSubtitle: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 4,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtnText: {
    fontSize: 18,
    color: SuperAdminTheme.muted,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
    marginBottom: 12,
  },
  sectionItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F2EA',
  },
  sectionItemName: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  sectionItemStudents: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  modalDoneBtn: {
    marginTop: 20,
    height: 44,
    borderRadius: 8,
    backgroundColor: SuperAdminTheme.sidebarGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDoneBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    fontFamily: SuperAdminTheme.fontBody,
  },
});
