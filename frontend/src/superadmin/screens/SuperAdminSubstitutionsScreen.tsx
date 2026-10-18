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
  Alert,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../theme/colors';
import { FacultySubstitutionItem } from '../types/superadmin';
import { superAdminService } from '../services/superAdminService';
import { User } from '../../types/auth';

export const SuperAdminSubstitutionsScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [substitutions, setSubstitutions] = useState<FacultySubstitutionItem[]>([]);
  const [allStaff, setAllStaff] = useState<User[]>([]);

  // Filters
  const [selectedDate, setSelectedDate] = useState('2026-10-13');
  const [coverageFilter, setCoverageFilter] = useState<'ALL' | 'ASSIGNED' | 'UNASSIGNED'>('ALL');
  const [periodFilter, setPeriodFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Assign Modal State
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [selectedSubItem, setSelectedSubItem] = useState<FacultySubstitutionItem | null>(null);
  const [selectedSubstituteId, setSelectedSubstituteId] = useState('');
  const [assignmentNotes, setAssignmentNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [conflictWarningNotice, setConflictWarningNotice] = useState<string | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setActionErrorMessage(null);
      const [subs, staff] = await Promise.all([
        superAdminService.getSubstitutions(selectedDate),
        superAdminService.getAllStaff({ role: 'FACULTY' }),
      ]);
      setSubstitutions(subs);
      setAllStaff(staff);
    } catch (err: any) {
      console.error('Failed to load substitutions:', err);
      setActionErrorMessage(err.message || 'Unable to retrieve substitution schedule.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleOpenAssignModal = (item: FacultySubstitutionItem) => {
    setSelectedSubItem(item);
    setSelectedSubstituteId(item.substituteFacultyId || '');
    setAssignmentNotes(item.notes || '');
    setConflictWarningNotice(item.hasConflictWarning ? item.conflictReason || 'Conflict detected' : null);
    setActionSuccessMessage(null);
    setActionErrorMessage(null);
    setAssignModalVisible(true);
  };

  const handleExecuteAssign = async () => {
    if (!selectedSubItem) return;
    if (!selectedSubstituteId.trim()) {
      setActionErrorMessage('Please select a substitute faculty member.');
      return;
    }

    try {
      setActionLoading(true);
      setActionErrorMessage(null);

      const res = await superAdminService.assignSubstitution({
        sessionDate: selectedSubItem.sessionDate,
        periodId: selectedSubItem.periodId,
        classId: selectedSubItem.classId,
        subjectId: selectedSubItem.subjectId,
        regularFacultyId: selectedSubItem.regularFacultyId,
        substituteFacultyId: selectedSubstituteId,
        notes: assignmentNotes,
      });

      if (res.warning) {
        setConflictWarningNotice(res.warning);
      }
      setActionSuccessMessage(res.message || 'Substitute faculty assigned successfully.');
      await loadData();
      setTimeout(() => {
        setAssignModalVisible(false);
        setActionSuccessMessage(null);
      }, 1500);
    } catch (err: any) {
      setActionErrorMessage(err.message || 'Failed to assign substitute faculty.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredSubs = substitutions.filter((s) => {
    if (coverageFilter !== 'ALL' && s.coverageStatus !== coverageFilter) return false;
    if (periodFilter !== 'ALL' && s.periodId !== periodFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        (s.regularFacultyName && s.regularFacultyName.toLowerCase().includes(q)) ||
        (s.substituteFacultyName && s.substituteFacultyName.toLowerCase().includes(q)) ||
        (s.subjectName && s.subjectName.toLowerCase().includes(q)) ||
        (s.classLabel && s.classLabel.toLowerCase().includes(q)) ||
        s.periodId.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const totalCount = substitutions.length;
  const assignedCount = substitutions.filter((s) => s.coverageStatus === 'ASSIGNED').length;
  const unassignedCount = substitutions.filter((s) => s.coverageStatus === 'UNASSIGNED').length;
  const conflictCount = substitutions.filter((s) => s.hasConflictWarning).length;

  return (
    <ScrollView
      style={styles.mainContainer}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* ── Page Header ── */}
      <View style={styles.header}>
        <View style={styles.headerTextGroup}>
          <Text style={styles.pageTitle}>Faculty substitutions & coverage</Text>
          <Text style={styles.pageSubtitle}>
            Daily academic period cover allocations, substitute conflicts, and teacher leave management.
          </Text>
        </View>
        <TouchableOpacity
          style={styles.syncBtn}
          onPress={onRefresh}
          activeOpacity={0.75}
          accessibilityLabel="Refresh substitutions"
        >
          <Ionicons name="refresh-outline" size={16} color={Colors.ink} />
          <Text style={styles.syncBtnText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {/* ── Metric Cards ── */}
      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>TOTAL PERIODS NEEDING COVER</Text>
          <Text style={styles.metricValue}>{totalCount}</Text>
          <Text style={styles.metricSub}>{selectedDate} Schedule</Text>
        </View>

        <View style={[styles.metricCard, { borderLeftColor: Colors.linkGreen, borderLeftWidth: 4 }]}>
          <Text style={[styles.metricLabel, { color: Colors.linkGreen }]}>ASSIGNED COVERAGE</Text>
          <Text style={styles.metricValue}>{assignedCount}</Text>
          <Text style={styles.metricSub}>Teaching faculty allocated</Text>
        </View>

        <View style={[styles.metricCard, { borderLeftColor: Colors.marigold, borderLeftWidth: 4 }]}>
          <Text style={[styles.metricLabel, { color: Colors.marigold }]}>UNASSIGNED PERIODS</Text>
          <Text style={styles.metricValue}>{unassignedCount}</Text>
          <Text style={styles.metricSub}>Requires substitute allocation</Text>
        </View>

        <View style={[styles.metricCard, { borderLeftColor: Colors.brick, borderLeftWidth: 4 }]}>
          <Text style={[styles.metricLabel, { color: Colors.brick }]}>CONFLICT WARNINGS</Text>
          <Text style={styles.metricValue}>{conflictCount}</Text>
          <Text style={styles.metricSub}>Leave or clash flagged</Text>
        </View>
      </View>

      {/* ── Date & Filter Bar ── */}
      <View style={styles.filterCard}>
        {/* Date Selector */}
        <View style={styles.dateSelectorRow}>
          <Text style={styles.dateSelectLabel}>Active Date (Asia/Kolkata):</Text>
          <View style={styles.dateButtonsRow}>
            {['2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15'].map((dt) => {
              const isSelected = selectedDate === dt;
              return (
                <TouchableOpacity
                  key={dt}
                  style={[styles.datePill, isSelected && styles.datePillActive]}
                  onPress={() => setSelectedDate(dt)}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={`Select date ${dt}`}
                >
                  <Text style={[styles.datePillText, isSelected && styles.datePillTextActive]}>
                    {dt === '2026-10-13' ? `${dt} (Today)` : dt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Coverage Status Filters */}
        <View style={styles.pillRow}>
          {(['ALL', 'ASSIGNED', 'UNASSIGNED'] as const).map((cov) => {
            const isActive = coverageFilter === cov;
            return (
              <TouchableOpacity
                key={cov}
                style={[styles.statusPill, isActive && styles.statusPillActive]}
                onPress={() => setCoverageFilter(cov)}
                activeOpacity={0.75}
                accessibilityRole="button"
              >
                <Text style={[styles.statusPillText, isActive && styles.statusPillTextActive]}>
                  {cov === 'ALL' ? 'All Periods' : cov.charAt(0) + cov.slice(1).toLowerCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Period P1-P8 Selector */}
        <View style={styles.periodRow}>
          <Text style={styles.periodRowLabel}>Filter Period:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {['ALL', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8'].map((p) => {
              const isActive = periodFilter === p;
              return (
                <TouchableOpacity
                  key={p}
                  style={[styles.periodBtn, isActive && styles.periodBtnActive]}
                  onPress={() => setPeriodFilter(p)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.periodBtnText, isActive && styles.periodBtnTextActive]}>{p}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Search */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={17} color={Colors.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by faculty name, subject, or class..."
            placeholderTextColor={Colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            accessibilityLabel="Search faculty substitutions"
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearBtn}>
              <Ionicons name="close-circle" size={16} color={Colors.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* ── Table Container ── */}
      <View style={styles.tableCard}>
        {loading && !refreshing ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color={Colors.chalkboardGreen} />
            <Text style={styles.stateTitle}>Loading substitutions schedule...</Text>
            <Text style={styles.stateSubtitle}>Retrieving period coverage records from backend.</Text>
          </View>
        ) : filteredSubs.length === 0 ? (
          <View style={styles.stateBox}>
            <Ionicons name="checkmark-done-circle-outline" size={44} color={Colors.linkGreen} />
            <Text style={styles.stateTitle}>No substitutions required</Text>
            <Text style={styles.stateSubtitle}>
              {searchQuery
                ? `No sessions match "${searchQuery}".`
                : `All timetabled periods for ${selectedDate} have assigned teachers.`}
            </Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.horizontalScroll}>
            <View style={styles.tableContent}>
              {/* Header */}
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.thCell, { width: 70 }]}>PERIOD</Text>
                <Text style={[styles.thCell, { width: 110 }]}>CLASS</Text>
                <Text style={[styles.thCell, { width: 180 }]}>SUBJECT</Text>
                <Text style={[styles.thCell, { width: 160 }]}>REGULAR FACULTY</Text>
                <Text style={[styles.thCell, { width: 160 }]}>SUBSTITUTE FACULTY</Text>
                <Text style={[styles.thCell, { width: 110 }]}>STATUS</Text>
                <Text style={[styles.thCell, { width: 110, textAlign: 'right' }]}>ACTION</Text>
              </View>

              {/* Data Rows */}
              {filteredSubs.map((item, idx) => {
                const isAssigned = item.coverageStatus === 'ASSIGNED';
                const hasWarning = item.hasConflictWarning;

                return (
                  <View
                    key={item.id}
                    style={[styles.tableDataRow, idx % 2 === 1 && styles.tableDataRowAlt]}
                  >
                    {/* Period Slot */}
                    <View style={[{ width: 70 }]}>
                      <View style={styles.periodPill}>
                        <Text style={styles.periodPillText}>{item.periodId}</Text>
                      </View>
                    </View>

                    {/* Class */}
                    <View style={[{ width: 110 }]}>
                      <Text style={styles.tdPrimaryText}>{item.classLabel || item.classId}</Text>
                    </View>

                    {/* Subject */}
                    <View style={[{ width: 180, paddingRight: Spacing.sm }]}>
                      <Text style={styles.tdPrimaryText} numberOfLines={1}>
                        {item.subjectName || item.subjectId}
                      </Text>
                      <Text style={styles.tdSubText}>{item.subjectId}</Text>
                    </View>

                    {/* Regular Faculty */}
                    <View style={[{ width: 160, paddingRight: Spacing.sm }]}>
                      <Text style={styles.tdCellText} numberOfLines={1}>
                        {item.regularFacultyName || item.regularFacultyId}
                      </Text>
                      <Text style={styles.tdSubText}>Timetabled</Text>
                    </View>

                    {/* Substitute Faculty */}
                    <View style={[{ width: 160, paddingRight: Spacing.sm }]}>
                      {isAssigned ? (
                        <>
                          <Text
                            style={[
                              styles.tdPrimaryText,
                              hasWarning && { color: Colors.brick },
                            ]}
                            numberOfLines={1}
                          >
                            {item.substituteFacultyName || item.substituteFacultyId}
                          </Text>
                          {hasWarning ? (
                            <View style={styles.warningTag}>
                              <Ionicons name="warning" size={10} color={Colors.brick} />
                              <Text style={styles.warningTagText}>Conflict Flag</Text>
                            </View>
                          ) : (
                            <Text style={styles.tdSubText}>Assigned Cover</Text>
                          )}
                        </>
                      ) : (
                        <Text style={[styles.tdCellText, { color: Colors.muted, fontStyle: 'italic' }]}>
                          Unassigned
                        </Text>
                      )}
                    </View>

                    {/* Status Badge */}
                    <View style={[{ width: 110 }]}>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: isAssigned ? '#D8ECE4' : '#FCE9C8',
                            borderColor: isAssigned ? Colors.linkGreen : Colors.marigold,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            { color: isAssigned ? Colors.linkGreen : '#7D4E00' },
                          ]}
                        >
                          {item.coverageStatus}
                        </Text>
                      </View>
                    </View>

                    {/* Action */}
                    <View style={[{ width: 110, alignItems: 'flex-end' }]}>
                      <TouchableOpacity
                        style={styles.assignBtn}
                        onPress={() => handleOpenAssignModal(item)}
                        activeOpacity={0.75}
                        accessibilityLabel={`Assign substitute for period ${item.periodId}`}
                      >
                        <Text style={styles.assignBtnText}>{isAssigned ? 'Reassign' : 'Assign'}</Text>
                        <Ionicons name="swap-horizontal" size={13} color={Colors.ink} />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        )}
      </View>

      {/* ── Assign Substitute Modal ── */}
      <Modal
        visible={assignModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAssignModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Substitute allocation</Text>
                <Text style={styles.modalSubtitle}>
                  {selectedSubItem?.classLabel} • {selectedSubItem?.periodId} ({selectedSubItem?.sessionDate})
                </Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setAssignModalVisible(false)}
                accessibilityLabel="Close substitute modal"
              >
                <Ionicons name="close" size={20} color={Colors.ink} />
              </TouchableOpacity>
            </View>

            {selectedSubItem ? (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {/* Banners */}
                {actionSuccessMessage ? (
                  <View style={styles.successBanner}>
                    <Ionicons name="checkmark-circle" size={18} color={Colors.linkGreen} />
                    <Text style={styles.successBannerText}>{actionSuccessMessage}</Text>
                  </View>
                ) : null}

                {actionErrorMessage ? (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color={Colors.brick} />
                    <Text style={styles.errorBannerText}>{actionErrorMessage}</Text>
                  </View>
                ) : null}

                {conflictWarningNotice ? (
                  <View style={styles.warningBanner}>
                    <Ionicons name="warning" size={18} color={Colors.brick} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.warningBannerTitle}>Conflict Warning Detected</Text>
                      <Text style={styles.warningBannerText}>{conflictWarningNotice}</Text>
                    </View>
                  </View>
                ) : null}

                {/* Session Card */}
                <View style={styles.sessionMetaCard}>
                  <View style={styles.sessionMetaRow}>
                    <Text style={styles.metaLabel}>Subject:</Text>
                    <Text style={styles.metaVal}>{selectedSubItem.subjectName || selectedSubItem.subjectId}</Text>
                  </View>
                  <View style={styles.sessionMetaRow}>
                    <Text style={styles.metaLabel}>Regular Faculty:</Text>
                    <Text style={styles.metaVal}>
                      {selectedSubItem.regularFacultyName || selectedSubItem.regularFacultyId}
                    </Text>
                  </View>
                  <View style={styles.sessionMetaRow}>
                    <Text style={styles.metaLabel}>Schedule Slot:</Text>
                    <Text style={styles.metaVal}>
                      {selectedSubItem.sessionDate} • Period {selectedSubItem.periodId}
                    </Text>
                  </View>
                </View>

                {/* Select Substitute Faculty */}
                <View style={styles.formSection}>
                  <Text style={styles.formSectionTitle}>Choose Substitute Faculty:</Text>
                  <View style={styles.facultySelectionList}>
                    {allStaff
                      .filter((s) => s.id !== selectedSubItem.regularFacultyId)
                      .slice(0, 6)
                      .map((fac) => {
                        const isChosen = selectedSubstituteId === fac.id || selectedSubstituteId === fac.staffId;
                        return (
                          <TouchableOpacity
                            key={fac.id}
                            style={[styles.facultyPickRow, isChosen && styles.facultyPickRowActive]}
                            onPress={() => setSelectedSubstituteId(fac.id)}
                            activeOpacity={0.75}
                          >
                            <View style={styles.facultyPickLeft}>
                              <Ionicons
                                name={isChosen ? 'radio-button-on' : 'radio-button-off'}
                                size={18}
                                color={isChosen ? Colors.linkGreen : Colors.muted}
                              />
                              <View>
                                <Text style={styles.facultyPickName}>{fac.fullName}</Text>
                                <Text style={styles.facultyPickSub}>
                                  {fac.departmentName || fac.departmentId} • {fac.staffId}
                                </Text>
                              </View>
                            </View>
                            {isChosen && (
                              <View style={styles.chosenBadge}>
                                <Text style={styles.chosenBadgeText}>SELECTED</Text>
                              </View>
                            )}
                          </TouchableOpacity>
                        );
                      })}
                  </View>
                </View>

                {/* Optional Allocation Notes */}
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>Administrative Notes (Optional):</Text>
                  <TextInput
                    style={styles.textInput}
                    value={assignmentNotes}
                    onChangeText={setAssignmentNotes}
                    placeholder="Enter any instructions or coverage remarks..."
                    placeholderTextColor={Colors.muted}
                    accessibilityLabel="Substitution notes"
                  />
                </View>

                {/* Submit Action */}
                <TouchableOpacity
                  style={[styles.saveBtn, actionLoading && styles.btnDisabled]}
                  onPress={handleExecuteAssign}
                  disabled={actionLoading}
                  accessibilityLabel="Save substitute assignment"
                >
                  {actionLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle-outline" size={17} color="#FFFFFF" />
                      <Text style={styles.saveBtnText}>Save Allocation</Text>
                    </>
                  )}
                </TouchableOpacity>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: Colors.paper,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    gap: Spacing.md,
    flexWrap: 'wrap',
  },
  headerTextGroup: {
    flex: 1,
    minWidth: 260,
  },
  pageTitle: {
    fontSize: Typography.headline,
    fontWeight: '700',
    fontFamily: Typography.fontFamilyHeading,
    color: Colors.ink,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: Typography.sm,
    color: Colors.muted,
    fontFamily: Typography.fontFamilyBody,
    marginTop: 4,
    lineHeight: 20,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.sand,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.landingBorder,
  },
  syncBtnText: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.ink,
    fontFamily: Typography.fontFamilyBody,
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  metricCard: {
    flex: 1,
    minWidth: 160,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.muted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 26,
    fontWeight: '800',
    fontFamily: Typography.fontFamilyHeading,
    color: Colors.ink,
    marginTop: 4,
  },
  metricSub: {
    fontSize: 11,
    color: Colors.muted,
    marginTop: 2,
  },
  filterCard: {
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  dateSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  dateSelectLabel: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.ink,
  },
  dateButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  datePill: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.sand,
    justifyContent: 'center',
  },
  datePillActive: {
    backgroundColor: Colors.chalkboardGreen,
    borderColor: Colors.chalkboardGreen,
  },
  datePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.ink,
  },
  datePillTextActive: {
    color: '#FFFFFF',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  statusPill: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.sand,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusPillActive: {
    backgroundColor: Colors.chalkboardGreen,
    borderColor: Colors.chalkboardGreen,
  },
  statusPillText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.ink,
  },
  statusPillTextActive: {
    color: '#FFFFFF',
  },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  periodRowLabel: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.ink,
  },
  periodBtn: {
    minHeight: 38,
    minWidth: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodBtnActive: {
    backgroundColor: Colors.marigold,
    borderColor: Colors.marigold,
  },
  periodBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.ink,
  },
  periodBtnTextActive: {
    color: '#132B23',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: Typography.sm,
    color: Colors.ink,
    marginLeft: Spacing.sm,
    paddingVertical: 8,
  },
  clearBtn: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  stateBox: {
    padding: Spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  stateTitle: {
    fontSize: Typography.md,
    fontWeight: '700',
    color: Colors.ink,
  },
  stateSubtitle: {
    fontSize: Typography.xs,
    color: Colors.muted,
    textAlign: 'center',
    maxWidth: 360,
  },
  horizontalScroll: {
    width: '100%',
  },
  tableContent: {
    minWidth: 900,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.sand,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  thCell: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: 0.6,
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    minHeight: 52,
  },
  tableDataRowAlt: {
    backgroundColor: '#FCFAF6',
  },
  tdPrimaryText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.ink,
  },
  tdSubText: {
    fontSize: 10,
    color: Colors.muted,
  },
  tdCellText: {
    fontSize: Typography.xs,
    color: Colors.ink,
  },
  periodPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: Colors.sand,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    alignSelf: 'flex-start',
  },
  periodPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.ink,
  },
  warningTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  warningTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.brick,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  assignBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.sand,
  },
  assignBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.ink,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(31, 42, 39, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 580,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.sand,
  },
  modalTitle: {
    fontSize: Typography.md,
    fontWeight: '700',
    fontFamily: Typography.fontFamilyHeading,
    color: Colors.ink,
  },
  modalSubtitle: {
    fontSize: Typography.xs,
    color: Colors.muted,
  },
  modalCloseBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    padding: Spacing.lg,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    backgroundColor: '#D8ECE4',
    borderWidth: 1,
    borderColor: Colors.linkGreen,
    borderRadius: Radius.xs,
    marginBottom: Spacing.md,
  },
  successBannerText: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.linkGreen,
    flex: 1,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    backgroundColor: '#FCE8E2',
    borderWidth: 1,
    borderColor: Colors.brick,
    borderRadius: Radius.xs,
    marginBottom: Spacing.md,
  },
  errorBannerText: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.brick,
    flex: 1,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.sm,
    backgroundColor: '#FCE8E2',
    borderWidth: 1,
    borderColor: Colors.brick,
    borderRadius: Radius.xs,
    marginBottom: Spacing.md,
  },
  warningBannerTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.brick,
  },
  warningBannerText: {
    fontSize: Typography.xs,
    color: Colors.ink,
    marginTop: 2,
  },
  sessionMetaCard: {
    padding: Spacing.md,
    backgroundColor: Colors.sand,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    gap: 4,
  },
  sessionMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaLabel: {
    fontSize: Typography.xs,
    color: Colors.muted,
  },
  metaVal: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.ink,
  },
  formSection: {
    marginBottom: Spacing.md,
  },
  formSectionTitle: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.ink,
    marginBottom: Spacing.xs,
  },
  facultySelectionList: {
    gap: Spacing.xs,
  },
  facultyPickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.sm,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.paper,
    minHeight: 48,
  },
  facultyPickRowActive: {
    borderColor: Colors.linkGreen,
    backgroundColor: '#E2F2E9',
  },
  facultyPickLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  facultyPickName: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: Colors.ink,
  },
  facultyPickSub: {
    fontSize: 10,
    color: Colors.muted,
  },
  chosenBadge: {
    backgroundColor: Colors.linkGreen,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  chosenBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  formGroup: {
    marginBottom: Spacing.md,
  },
  inputLabel: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.ink,
    marginBottom: 4,
  },
  textInput: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.xs,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.paper,
    fontSize: Typography.xs,
    color: Colors.ink,
  },
  saveBtn: {
    minHeight: 44,
    backgroundColor: Colors.marigold,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  saveBtnText: {
    fontSize: Typography.xs,
    fontWeight: '800',
    color: '#132B23',
  },
  btnDisabled: {
    opacity: 0.5,
  },
});
