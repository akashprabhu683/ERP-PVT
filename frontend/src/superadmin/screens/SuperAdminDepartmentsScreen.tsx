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
import { Colors, Typography, Spacing, Radius } from '../../theme/colors';
import { Badge } from '../../components/common/Badge';
import { DepartmentFullOverview } from '../types/superadmin';
import { superAdminService } from '../services/superAdminService';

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
    <ScrollView
      style={styles.mainContainer}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* ── Header ── */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.pageTitle}>Department settings</Text>
          <Text style={styles.pageSubtitle}>
            Institutional directory of 21 Undergraduate & Postgraduate Engineering and Management wings.
          </Text>
        </View>
        <View style={styles.deptCountBadge}>
          <Text style={styles.deptCountBadgeText}>21 DEPARTMENTS</Text>
        </View>
      </View>

      {/* ── Search Bar ── */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={17} color="#78716C" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by Department Name, Code, or HOD..."
          placeholderTextColor="#A8A29E"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={16} color="#78716C" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* ── Departments Grid ── */}
      {loading && !refreshing ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#16533D" />
          <Text style={styles.loadingText}>Loading 21 departments...</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {filteredDepts.map((d) => {
            const isExpanded = selectedDeptId === d.department.id;
            const attd = d.attendancePercentage || 88;

            return (
              <TouchableOpacity
                key={d.department.id}
                style={[styles.deptCard, isExpanded && styles.deptCardExpanded]}
                onPress={() => setSelectedDeptId(isExpanded ? null : d.department.id)}
                activeOpacity={0.85}
              >
                <View style={styles.deptCardHeader}>
                  <View style={styles.deptIconBox}>
                    <Text style={styles.deptCodeBadgeText}>{d.department.code}</Text>
                  </View>
                  <Badge
                    label={`${attd}% ATTD`}
                    variant={attd >= 85 ? 'success' : attd >= 75 ? 'warning' : 'error'}
                    size="sm"
                  />
                </View>

                <Text style={styles.deptTitle} numberOfLines={2}>
                  {d.department.name}
                </Text>

                <View style={styles.hodRow}>
                  <Ionicons name="person-circle-outline" size={16} color="#78716C" />
                  <Text style={styles.hodText} numberOfLines={1}>
                    {d.hod ? d.hod.fullName : 'HOD In-Charge / Vacant'}
                  </Text>
                </View>

                {/* Metrics Row */}
                <View style={styles.metricsRow}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricVal}>{d.sectionsCount}</Text>
                    <Text style={styles.metricLbl}>Sections</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricItem}>
                    <Text style={styles.metricVal}>{d.studentsCount}</Text>
                    <Text style={styles.metricLbl}>Students</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricItem}>
                    <Text style={styles.metricVal}>{d.facultyCount}</Text>
                    <Text style={styles.metricLbl}>Faculty</Text>
                  </View>
                </View>

                {/* Expanded Sections Details */}
                {isExpanded && (
                  <View style={styles.expandedBox}>
                    <Text style={styles.expandedTitle}>Sections & Batches:</Text>
                    <View style={styles.sectionsPillWrap}>
                      {d.sections.map((sec) => (
                        <View key={sec.id} style={styles.secPill}>
                          <Text style={styles.secPillText}>
                            Yr {sec.year} · Sec {sec.section}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 60,
    gap: 18,
    maxWidth: 1340,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerLeft: {
    gap: 4,
  },
  pageTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#1C1917',
    fontFamily: Typography.fontFamilySerif,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    color: '#78716C',
    fontWeight: '500',
  },
  deptCountBadge: {
    backgroundColor: '#D8ECE4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  deptCountBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#16533D',
    letterSpacing: 0.5,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1C1917',
    outlineStyle: 'none' as any,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#78716C',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  deptCard: {
    flex: 1,
    minWidth: 280,
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    borderRadius: 14,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    gap: 10,
  },
  deptCardExpanded: {
    borderColor: '#16533D',
  },
  deptCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deptIconBox: {
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
  },
  deptCodeBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#16533D',
  },
  deptTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1C1917',
    minHeight: 40,
  },
  hodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hodText: {
    fontSize: 12,
    color: '#78716C',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF7F2',
    borderRadius: Radius.md,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 4,
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricVal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1C1917',
  },
  metricLbl: {
    fontSize: 10,
    color: '#78716C',
    fontWeight: '600',
  },
  metricDivider: {
    width: 1,
    height: 18,
    backgroundColor: '#E8E2D8',
  },
  expandedBox: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F4EFE6',
    gap: 6,
  },
  expandedTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#78716C',
  },
  sectionsPillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  secPill: {
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  secPillText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#16533D',
  },
});
