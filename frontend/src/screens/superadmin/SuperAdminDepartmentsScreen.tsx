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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { PageContainer } from '../../components/common/PageContainer';
import { DepartmentFullOverview } from '../../types/superadmin';
import { superAdminService } from '../../services/superadmin/superAdminService';

export const SuperAdminDepartmentsScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [departments, setDepartments] = useState<DepartmentFullOverview[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);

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
    <PageContainer maxWidth={1200}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>All 21 Academic Departments</Text>
            <Text style={styles.subtitle}>
              Institutional directory of Undergraduate & Postgraduate Engineering, Management, and Science wings
            </Text>
          </View>
          <Badge label="21 DEPARTMENTS" variant="purple" size="md" />
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by Department Name, Code, or HOD..."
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

        {/* Departments Grid */}
        {loading && !refreshing ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading 21 departments...</Text>
          </View>
        ) : (
          <View style={styles.deptGrid}>
            {filteredDepts.map((item) => {
              const isExpanded = selectedDeptId === item.department.id;

              return (
                <Card key={item.department.id} style={styles.deptCard}>
                  {/* Top Bar */}
                  <View style={styles.cardTopRow}>
                    <View style={styles.codePill}>
                      <Text style={styles.codeText}>{item.department.code}</Text>
                    </View>
                    <Badge
                      label={`${item.attendancePercentage}% ATTENDANCE`}
                      variant={
                        item.attendancePercentage >= 85
                          ? 'success'
                          : item.attendancePercentage >= 75
                          ? 'warning'
                          : 'error'
                      }
                      size="sm"
                    />
                  </View>

                  <Text style={styles.deptName}>{item.department.name}</Text>

                  {/* HOD Info Box */}
                  <View style={styles.hodBox}>
                    <Ionicons name="person-circle-outline" size={20} color={Colors.primary} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.hodLabel}>Head of Department (HOD):</Text>
                      <Text style={styles.hodName}>
                        {item.hod ? item.hod.fullName : 'HOD Desk In-Charge'}
                      </Text>
                      {item.hod?.email && (
                        <Text style={styles.hodEmail}>{item.hod.email}</Text>
                      )}
                    </View>
                  </View>

                  {/* Stats Grid */}
                  <View style={styles.statsGrid}>
                    <View style={styles.statCell}>
                      <Text style={styles.statVal}>{item.facultyCount || 1}</Text>
                      <Text style={styles.statLbl}>Faculty</Text>
                    </View>
                    <View style={styles.statCell}>
                      <Text style={styles.statVal}>{item.classesCount}</Text>
                      <Text style={styles.statLbl}>Years</Text>
                    </View>
                    <View style={styles.statCell}>
                      <Text style={styles.statVal}>{item.sectionsCount}</Text>
                      <Text style={styles.statLbl}>Sections</Text>
                    </View>
                    <View style={styles.statCell}>
                      <Text style={styles.statVal}>{item.studentsCount}</Text>
                      <Text style={styles.statLbl}>Students</Text>
                    </View>
                  </View>

                  {/* Sections Breakdown Toggle */}
                  <TouchableOpacity
                    style={styles.expandToggle}
                    onPress={() => setSelectedDeptId(isExpanded ? null : item.department.id)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.expandToggleText}>
                      {isExpanded ? 'Hide Sections' : `View ${item.sections.length} Sections & Batches`}
                    </Text>
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={Colors.primary}
                    />
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={styles.sectionsList}>
                      {item.sections.map((sec) => (
                        <View key={sec.id} style={styles.sectionRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.sectionName}>
                              Year {sec.year} • Section {sec.section}
                            </Text>
                            <Text style={styles.sectionSub}>Batch code: {sec.name}</Text>
                          </View>
                          <Badge
                            label={`${sec.studentCount || sec.totalStudents || 45} Students`}
                            variant="info"
                            size="sm"
                          />
                        </View>
                      ))}
                    </View>
                  )}
                </Card>
              );
            })}
          </View>
        )}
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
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
  deptGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  deptCard: {
    flex: 1,
    minWidth: 340,
    maxWidth: 580,
    padding: 18,
    borderRadius: 16,
    gap: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  codePill: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  codeText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
  },
  deptName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 22,
  },
  hodBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 10,
    gap: 8,
  },
  hodLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  hodName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  hodEmail: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    padding: 8,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  statVal: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  statLbl: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
  expandToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 8,
    gap: 6,
    marginTop: 4,
  },
  expandToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  sectionsList: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 8,
    gap: 6,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: 8,
    borderRadius: 8,
  },
  sectionName: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  sectionSub: {
    fontSize: 10,
    color: Colors.textMuted,
  },
});
