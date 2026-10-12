import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  FlatList,
  TextInput,
  ActivityIndicator,
  Image,
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Badge } from '../common/Badge';
import { DepartmentClassItem, HODClassStudentDetail } from '../../types/hod';
import { mockHODService } from '../../services/mock/mockHODService';

interface HODClassStudentsModalProps {
  visible: boolean;
  classItem: DepartmentClassItem | null;
  onClose: () => void;
}

type FilterTab = 'ALL' | 'SHORTAGE' | 'REGULAR' | 'EXEMPLARY';

export const HODClassStudentsModal: React.FC<HODClassStudentsModalProps> = ({
  visible,
  classItem,
  onClose,
}) => {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<HODClassStudentDetail[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>('ALL');
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);

  const loadStudents = useCallback(async () => {
    if (!classItem) return;
    setLoading(true);
    try {
      const list = await mockHODService.getClassStudents(classItem.id, classItem.departmentId);
      setStudents(list);
    } catch (e) {
      console.error('Failed to load class students', e);
    } finally {
      setLoading(false);
    }
  }, [classItem]);

  useEffect(() => {
    if (visible && classItem) {
      setSearchQuery('');
      setFilterTab('ALL');
      setExpandedStudentId(null);
      loadStudents();
    }
  }, [visible, classItem, loadStudents]);

  if (!classItem) return null;

  // Filtered Students
  const filteredStudents = students.filter((s) => {
    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = s.fullName.toLowerCase().includes(q);
      const matchReg = s.regNo.toLowerCase().includes(q);
      const matchRoll = s.rollNo.includes(q);
      if (!matchName && !matchReg && !matchRoll) return false;
    }

    // Filter tab
    if (filterTab === 'SHORTAGE') {
      return s.totalSessions > 0 && s.attendancePercentage < 75;
    }
    if (filterTab === 'REGULAR') {
      return s.totalSessions === 0 || (s.attendancePercentage >= 75 && s.attendancePercentage < 90);
    }
    if (filterTab === 'EXEMPLARY') {
      return s.totalSessions > 0 && s.attendancePercentage >= 90;
    }

    return true;
  });

  // Calculate Metrics
  const totalCount = students.length;
  const shortageCount = students.filter((s) => s.totalSessions > 0 && s.attendancePercentage < 75).length;
  const exemplaryCount = students.filter((s) => s.totalSessions > 0 && s.attendancePercentage >= 90).length;
  const regularCount = students.filter((s) => s.totalSessions === 0 || (s.attendancePercentage >= 75 && s.attendancePercentage < 90)).length;
  const studentsWithSessions = students.filter((s) => s.totalSessions > 0);
  const avgAttendance = studentsWithSessions.length > 0
    ? Math.round(studentsWithSessions.reduce((acc, s) => acc + s.attendancePercentage, 0) / studentsWithSessions.length)
    : 0;
  const boysCount = students.filter((s) => s.gender === 'Male').length;
  const girlsCount = students.filter((s) => s.gender === 'Female').length;

  const handleExportCSV = () => {
    Alert.alert(
      'Export Class Roster',
      `Roster for ${classItem.label} (${students.length} students) has been exported to CSV format with complete attendance history.`,
      [{ text: 'OK' }]
    );
  };

  const handleNotifyShortage = () => {
    if (shortageCount === 0) {
      Alert.alert('No Shortage', 'All students in this class maintain required attendance threshold (≥75%).');
      return;
    }
    Alert.alert(
      'Attendance Warning Notice',
      `Send automated SMS and email alerts to parents/guardians of ${shortageCount} students with attendance below 75%?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Dispatch Alerts',
          style: 'default',
          onPress: () => {
            Alert.alert('Alerts Sent', `Automated attendance shortage notices dispatched to ${shortageCount} student guardians.`);
          },
        },
      ]
    );
  };

  const toggleExpand = (id: string) => {
    setExpandedStudentId((prev) => (prev === id ? null : id));
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalCard, { maxHeight: height * 0.92, width: isDesktop ? 780 : '95%' }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.titleBadgeRow}>
                <Text style={styles.classTitle}>{classItem.label}</Text>
                <Badge label={`Year ${classItem.year}`} variant="primary" size="sm" />
                <Badge label={`Sec ${classItem.section}`} variant="purple" size="sm" />
              </View>
              <Text style={styles.classMeta}>
                {classItem.departmentName} • Room: {classItem.room}
              </Text>
              <View style={styles.coordinatorRow}>
                <Ionicons name="ribbon-outline" size={14} color={Colors.primary} />
                <Text style={styles.coordinatorText}>
                  Class Coordinator:{' '}
                  <Text style={{ fontWeight: '700', color: Colors.text }}>
                    {classItem.classCoordinatorName || 'Unassigned'}
                  </Text>
                </Text>
              </View>
            </View>

            <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          {/* Quick Metrics Bar */}
          <View style={styles.metricsBar}>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{totalCount}</Text>
              <Text style={styles.metricLabel}>Enrolled</Text>
            </View>
            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <Text style={[styles.metricValue, { color: avgAttendance >= 75 ? Colors.presentDark : Colors.absentDark }]}>
                {avgAttendance}%
              </Text>
              <Text style={styles.metricLabel}>Class Avg</Text>
            </View>
            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <Text style={[styles.metricValue, { color: Colors.absentDark }]}>{shortageCount}</Text>
              <Text style={styles.metricLabel}>Shortage (&lt;75%)</Text>
            </View>
            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <Text style={[styles.metricValue, { color: Colors.presentDark }]}>{exemplaryCount}</Text>
              <Text style={styles.metricLabel}>Exemplary (≥90%)</Text>
            </View>
            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{boysCount}B / {girlsCount}G</Text>
              <Text style={styles.metricLabel}>Gender</Text>
            </View>
          </View>

          {/* Search & Actions Row */}
          <View style={styles.controlsRow}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by student name, roll no, reg no..."
                placeholderTextColor={Colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.actionButtonsRow}>
              <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV} activeOpacity={0.8}>
                <Ionicons name="download-outline" size={15} color={Colors.primary} style={{ marginRight: 4 }} />
                <Text style={styles.exportBtnText}>CSV</Text>
              </TouchableOpacity>

              {shortageCount > 0 && (
                <TouchableOpacity style={styles.alertBtn} onPress={handleNotifyShortage} activeOpacity={0.8}>
                  <Ionicons name="notifications-outline" size={15} color={Colors.absentDark} style={{ marginRight: 4 }} />
                  <Text style={styles.alertBtnText}>Alert ({shortageCount})</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Filter Tabs */}
          <View style={styles.filterTabsRow}>
            <TouchableOpacity
              style={[styles.tabBtn, filterTab === 'ALL' && styles.tabBtnActive]}
              onPress={() => setFilterTab('ALL')}
            >
              <Text style={[styles.tabText, filterTab === 'ALL' && styles.tabTextActive]}>
                All ({totalCount})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, filterTab === 'REGULAR' && styles.tabBtnActive]}
              onPress={() => setFilterTab('REGULAR')}
            >
              <Text style={[styles.tabText, filterTab === 'REGULAR' && styles.tabTextActive]}>
                Regular ({regularCount})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, filterTab === 'SHORTAGE' && styles.tabBtnActive]}
              onPress={() => setFilterTab('SHORTAGE')}
            >
              <Text style={[styles.tabText, filterTab === 'SHORTAGE' && styles.tabTextActive, { color: filterTab === 'SHORTAGE' ? Colors.absentDark : Colors.textSecondary }]}>
                Shortage ({shortageCount})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, filterTab === 'EXEMPLARY' && styles.tabBtnActive]}
              onPress={() => setFilterTab('EXEMPLARY')}
            >
              <Text style={[styles.tabText, filterTab === 'EXEMPLARY' && styles.tabTextActive, { color: filterTab === 'EXEMPLARY' ? Colors.presentDark : Colors.textSecondary }]}>
                Exemplary ({exemplaryCount})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Student List */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.loadingText}>Fetching student register for {classItem.label}...</Text>
            </View>
          ) : filteredStudents.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>No Students Found</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery ? 'No student matches your search query.' : 'No students found in this category.'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredStudents}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={true}
              renderItem={({ item, index }) => {
                const isExpanded = expandedStudentId === item.id;
                const isShortage = item.totalSessions > 0 && item.attendancePercentage < 75;
                const isExemplary = item.totalSessions > 0 && item.attendancePercentage >= 90;

                const statusColor = item.totalSessions === 0
                  ? Colors.textMuted
                  : isShortage
                  ? Colors.absentDark
                  : isExemplary
                  ? Colors.presentDark
                  : Colors.primaryLight;

                const statusBg = item.totalSessions === 0
                  ? Colors.surfaceSubtle
                  : isShortage
                  ? Colors.absentSoft
                  : isExemplary
                  ? Colors.presentSoft
                  : Colors.primarySoft;

                return (
                  <View style={[styles.studentCard, isExpanded && styles.studentCardExpanded]}>
                    <TouchableOpacity
                      style={styles.studentCardHeader}
                      onPress={() => toggleExpand(item.id)}
                      activeOpacity={0.7}
                    >
                      {/* First Letter Avatar / Roll No */}
                      <View style={styles.avatarSection}>
                        <View style={styles.avatarFallback}>
                          <Text style={styles.avatarFallbackText}>
                            {(item.fullName || 'S').trim().charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.rollBadge}>
                          <Text style={styles.rollBadgeText}>#{item.rollNo}</Text>
                        </View>
                      </View>

                      {/* Main Info */}
                      <View style={styles.studentMainInfo}>
                        <View style={styles.nameRow}>
                          <Text style={styles.studentName} numberOfLines={1}>
                            {item.fullName}
                          </Text>
                          <View style={[styles.categoryPill, { backgroundColor: item.category === 'Hosteler' ? '#FEF3C7' : '#F1F5F9' }]}>
                            <Text style={[styles.categoryPillText, { color: item.category === 'Hosteler' ? '#B45309' : '#475569' }]}>
                              {item.category === 'Hosteler' ? '🏠 Hosteler' : '🚌 Day Scholar'}
                            </Text>
                          </View>
                        </View>

                        <Text style={styles.studentRegNo}>Reg No: {item.regNo}</Text>

                        {/* Attendance Progress Bar */}
                        <View style={styles.attendanceBarRow}>
                          <View style={styles.progressBarTrack}>
                            <View
                              style={[
                                styles.progressBarFill,
                                {
                                  width: `${item.attendancePercentage}%`,
                                  backgroundColor: statusColor,
                                },
                              ]}
                            />
                          </View>
                          <Text style={styles.sessionsCountText}>
                            {item.attendedSessions}/{item.totalSessions} Sessions
                          </Text>
                        </View>
                      </View>

                      {/* Percentage Badge */}
                      <View style={styles.percentageColumn}>
                        <View style={[styles.percentBadge, { backgroundColor: statusBg }]}>
                          <Text style={[styles.percentText, { color: statusColor }]}>
                            {item.totalSessions > 0 ? `${item.attendancePercentage}%` : '—'}
                          </Text>
                        </View>
                        <Ionicons
                          name={isExpanded ? 'chevron-up' : 'chevron-down'}
                          size={18}
                          color={Colors.textMuted}
                          style={{ marginTop: 6 }}
                        />
                      </View>
                    </TouchableOpacity>

                    {/* Expanded Detail Panel */}
                    {isExpanded && (
                      <View style={styles.expandedPanel}>
                        <View style={styles.expandedDivider} />

                        {/* Detailed Metrics Row */}
                        <View style={styles.detailStatsRow}>
                          <View style={styles.detailStatBox}>
                            <Text style={[styles.detailStatVal, { color: Colors.presentDark }]}>
                              {item.attendedSessions - item.odSessions}
                            </Text>
                            <Text style={styles.detailStatLbl}>Present</Text>
                          </View>
                          <View style={styles.detailStatBox}>
                            <Text style={[styles.detailStatVal, { color: Colors.odDark }]}>
                              {item.odSessions}
                            </Text>
                            <Text style={styles.detailStatLbl}>On Duty</Text>
                          </View>
                          <View style={styles.detailStatBox}>
                            <Text style={[styles.detailStatVal, { color: Colors.absentDark }]}>
                              {item.absentSessions}
                            </Text>
                            <Text style={styles.detailStatLbl}>Absent</Text>
                          </View>
                          <View style={styles.detailStatBox}>
                            <Text style={styles.detailStatVal}>{item.admissionQuota}</Text>
                            <Text style={styles.detailStatLbl}>Quota</Text>
                          </View>
                        </View>

                        {/* Contact & Bio Info */}
                        <View style={styles.contactDetailsList}>
                          <View style={styles.contactItem}>
                            <Ionicons name="mail-outline" size={15} color={Colors.primary} />
                            <Text style={styles.contactLabel}>Email:</Text>
                            <Text style={styles.contactVal} numberOfLines={1}>{item.email}</Text>
                          </View>

                          <View style={styles.contactItem}>
                            <Ionicons name="call-outline" size={15} color={Colors.primary} />
                            <Text style={styles.contactLabel}>Student Phone:</Text>
                            <Text style={styles.contactVal}>{item.phone}</Text>
                          </View>

                          <View style={styles.contactItem}>
                            <Ionicons name="people-outline" size={15} color="#D97706" />
                            <Text style={styles.contactLabel}>Parent/Guardian:</Text>
                            <Text style={[styles.contactVal, { color: '#B45309', fontWeight: '600' }]}>
                              {item.parentPhone}
                            </Text>
                          </View>

                          {item.address ? (
                            <View style={styles.contactItem}>
                              <Ionicons name="location-outline" size={15} color="#059669" />
                              <Text style={styles.contactLabel}>Address:</Text>
                              <Text style={styles.contactVal} numberOfLines={2}>{item.address}</Text>
                            </View>
                          ) : null}
                        </View>

                        {/* HOD Quick Actions for Student */}
                        <View style={styles.studentActionRow}>
                          <TouchableOpacity
                            style={styles.studentActionBtn}
                            onPress={() =>
                              Alert.alert(
                                'Guardian Contact',
                                `Parent Phone: ${item.parentPhone}\nStudent Phone: ${item.phone}\n\nInitiate call or SMS dispatch?`,
                                [{ text: 'Close' }, { text: 'Send SMS Alert', onPress: () => Alert.alert('SMS Sent', `Notification dispatched to ${item.parentPhone}.`) }]
                              )
                            }
                          >
                            <Ionicons name="call" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
                            <Text style={styles.studentActionText}>Contact Guardian</Text>
                          </TouchableOpacity>

                          {isShortage && (
                            <TouchableOpacity
                              style={[styles.studentActionBtn, { borderColor: Colors.absentBorder, backgroundColor: Colors.absentSoft }]}
                              onPress={() =>
                                Alert.alert(
                                  'Issue Shortage Warning Letter',
                                  `Generate official departmental attendance shortage notice for ${item.fullName} (${item.regNo}) with ${item.attendancePercentage}% attendance?`,
                                  [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Generate Letter',
                                      onPress: () =>
                                        Alert.alert('Notice Generated', `Official warning notice generated for ${item.fullName}. Ready for HOD signature.`),
                                    },
                                  ]
                                )
                              }
                            >
                              <Ionicons name="document-text-outline" size={14} color={Colors.absentDark} style={{ marginRight: 4 }} />
                              <Text style={[styles.studentActionText, { color: Colors.absentDark }]}>
                                Warning Notice
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    )}
                  </View>
                );
              }}
            />
          )}

          {/* Modal Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Department of {classItem.departmentName} • Academic Roll Call Register
            </Text>
            <TouchableOpacity style={styles.footerDoneBtn} onPress={onClose} activeOpacity={0.8}>
              <Text style={styles.footerDoneBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  headerLeft: {
    flex: 1,
    marginRight: 12,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  classTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  classMeta: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  coordinatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  coordinatorText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  closeBtn: {
    padding: 4,
  },
  metricsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.border,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
    marginLeft: 6,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
  },
  exportBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  alertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
  },
  alertBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.absentDark,
  },
  filterTabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: Colors.surfaceSubtle,
  },
  tabBtnActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.textInverse,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  studentCard: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  studentCardExpanded: {
    borderColor: Colors.primaryLight,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  studentCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  avatarSection: {
    position: 'relative',
    marginRight: 12,
  },
  avatarImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceSubtle,
  },
  avatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  avatarFallbackText: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.primary,
  },
  rollBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: Colors.primaryDark,
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  rollBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  studentMainInfo: {
    flex: 1,
    marginRight: 8,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  studentName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    flexShrink: 1,
  },
  categoryPill: {
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  categoryPillText: {
    fontSize: 9,
    fontWeight: '600',
  },
  studentRegNo: {
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: 6,
  },
  attendanceBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressBarTrack: {
    flex: 1,
    height: 5,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  sessionsCountText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  percentageColumn: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  percentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  percentText: {
    fontSize: 13,
    fontWeight: '800',
  },
  expandedPanel: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    backgroundColor: Colors.surfaceSubtle,
  },
  expandedDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginBottom: 12,
  },
  detailStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: Colors.surface,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 6,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  detailStatBox: {
    alignItems: 'center',
  },
  detailStatVal: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  detailStatLbl: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  contactDetailsList: {
    gap: 6,
    marginBottom: 12,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  contactLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    width: 100,
  },
  contactVal: {
    fontSize: 12,
    color: Colors.text,
    flex: 1,
  },
  studentActionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  studentActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    borderRadius: 6,
    paddingVertical: 8,
  },
  studentActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  footerText: {
    fontSize: 11,
    color: Colors.textMuted,
    flex: 1,
    marginRight: 10,
  },
  footerDoneBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
  },
  footerDoneBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
  },
});
