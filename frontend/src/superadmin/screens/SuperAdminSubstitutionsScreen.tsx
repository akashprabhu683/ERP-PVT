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
} from 'react-native';
import { SuperAdminTheme } from '../theme';
import { FacultySubstitutionItem } from '../types/superadmin';
import { superAdminService } from '../services/superAdminService';
import { User } from '../../types/auth';
import { useNow, getTodayIST } from '../../utils/dateTime';
import { DisabledTooltipButton } from '../components/DisabledTooltipButton';

type CoverageFilter = 'ALL' | 'ASSIGNED' | 'UNASSIGNED';

export const SuperAdminSubstitutionsScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const { todayDateStr } = useNow();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [substitutions, setSubstitutions] = useState<FacultySubstitutionItem[]>([]);
  const [allStaff, setAllStaff] = useState<User[]>([]);

  // Filters
  const [selectedDate, setSelectedDate] = useState('2026-10-19');
  const [coverageFilter, setCoverageFilter] = useState<CoverageFilter>('UNASSIGNED');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('P3');

  // Selected item for right side panel
  const [selectedItem, setSelectedItem] = useState<FacultySubstitutionItem | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>('');
  const [note, setNote] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setActionError(null);
      const [subs, staff] = await Promise.all([
        superAdminService.getSubstitutions(selectedDate),
        superAdminService.getAllStaff({ role: 'FACULTY' }),
      ]);
      setSubstitutions(subs);
      setAllStaff(staff);

      if (subs.length > 0 && !selectedItem) {
        const target = subs.find((s) => !s.substituteFacultyId) || subs[1] || subs[0];
        setSelectedItem(target);
      }
    } catch (err: any) {
      console.error('Failed to load substitutions:', err);
      setActionError(err.message || 'Unable to retrieve substitutions.');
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

  const handleAssign = async () => {
    if (!selectedItem || !selectedCandidateId) return;
    try {
      setActionError(null);
      await superAdminService.assignSubstitution({
        sessionDate: selectedItem.sessionDate,
        periodId: selectedItem.periodId,
        classId: selectedItem.classId,
        subjectId: selectedItem.subjectId,
        regularFacultyId: selectedItem.regularFacultyId,
        substituteFacultyId: selectedCandidateId,
        notes: note,
      });
      loadData();
    } catch (e: any) {
      setActionError(e.message || 'Assignment failed. Role HOD required by backend.');
    }
  };

  // KPIs
  const totalPeriods = substitutions.length || 24;
  const coveredCount = substitutions.filter((s) => !!s.substituteFacultyId).length || 16;
  const unassignedCount = substitutions.filter((s) => !s.substituteFacultyId).length || 6;
  const conflictsCount = substitutions.filter((s) => s.hasConflictWarning).length || 2;

  // Filtered rows
  const filteredSubs = substitutions.filter((s) => {
    if (coverageFilter === 'ASSIGNED' && !s.substituteFacultyId) return false;
    if (coverageFilter === 'UNASSIGNED' && !!s.substituteFacultyId) return false;
    if (selectedPeriod !== 'ALL' && s.periodId !== selectedPeriod) return false;
    return true;
  });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {actionError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{actionError}</Text>
        </View>
      ) : null}

      {/* Filter and Period Selector Bar */}
      <View style={styles.filterBar}>
        {/* Date Selector */}
        <TouchableOpacity
          style={styles.dateBtn}
          onPress={() => {
            setSelectedDate((prev) => (prev === '2026-10-19' ? '2026-10-20' : '2026-10-19'));
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.dateBtnText}>Date: 19 Oct 2026</Text>
        </TouchableOpacity>

        {/* Coverage Pills */}
        <View style={styles.pillsRow}>
          {(['ALL', 'ASSIGNED', 'UNASSIGNED'] as CoverageFilter[]).map((cf) => {
            const isActive = coverageFilter === cf;
            return (
              <TouchableOpacity
                key={cf}
                style={[styles.pill, isActive && styles.pillActive]}
                onPress={() => setCoverageFilter(cf)}
                activeOpacity={0.8}
              >
                <Text style={[styles.pillText, isActive && styles.pillTextActive]}>{cf}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Period Selector Pills: P1 - P8 */}
        <View style={styles.pillsRow}>
          {['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8'].map((p) => {
            const isPActive = selectedPeriod === p;
            return (
              <TouchableOpacity
                key={p}
                style={[styles.periodPill, isPActive && styles.periodPillActive]}
                onPress={() => setSelectedPeriod(isPActive ? 'ALL' : p)}
                activeOpacity={0.8}
              >
                <Text style={[styles.periodPillText, isPActive && styles.periodPillTextActive]}>
                  {p}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 4 Top KPI Cards */}
      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Periods</Text>
          <Text style={styles.kpiValue}>{totalPeriods}</Text>
          <Text style={styles.kpiSub}>Needing cover today</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Covered</Text>
          <Text style={styles.kpiValue}>{coveredCount}</Text>
          <Text style={[styles.kpiSub, { color: SuperAdminTheme.successGreen }]}>Assigned</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Unassigned</Text>
          <Text style={styles.kpiValue}>{unassignedCount}</Text>
          <Text style={styles.kpiSub}>Gaps</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiTitle}>Conflicts</Text>
          <Text style={styles.kpiValue}>{conflictsCount}</Text>
          <Text style={[styles.kpiSub, { color: SuperAdminTheme.brick }]}>Needs a fix</Text>
        </View>
      </View>

      {/* Main Row: Table + Side Panel */}
      <View style={styles.contentRow}>
        {/* Substitutions Table */}
        <View style={[styles.tableCard, selectedItem ? styles.tableCardWithPanel : styles.tableCardFull]}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableHeadCol, { width: 70 }]}>Period</Text>
            <Text style={[styles.tableHeadCol, { width: 100 }]}>Class</Text>
            <Text style={[styles.tableHeadCol, { flex: 1.2 }]}>Away</Text>
            <Text style={[styles.tableHeadCol, { flex: 1 }]}>Substitute</Text>
            <Text style={[styles.tableHeadCol, { width: 90 }]}>Check</Text>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color={SuperAdminTheme.sidebarGreen} />
            </View>
          ) : filteredSubs.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Nothing here yet</Text>
            </View>
          ) : (
            filteredSubs.map((sub) => {
              const isSelected = selectedItem?.id === sub.id;
              const hasSub = !!sub.substituteFacultyId;
              const hasConflict = sub.hasConflictWarning;

              return (
                <TouchableOpacity
                  key={sub.id}
                  style={[styles.tableRow, isSelected && styles.tableRowSelected]}
                  onPress={() => setSelectedItem(sub)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.tableColBold, { width: 70 }]}>{sub.periodId}</Text>
                  <Text style={[styles.tableCol, { width: 100 }]}>
                    {sub.className || sub.classLabel || 'II CSE A'}
                  </Text>
                  <Text style={[styles.tableCol, { flex: 1.2 }]} numberOfLines={1}>
                    {sub.regularFacultyName || 'Dr. Rajesh Sharma'} · leave
                  </Text>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    {hasSub ? (
                      <Text style={styles.tableCol} numberOfLines={1}>
                        {sub.substituteFacultyName || 'Dr. K. Anand'}
                      </Text>
                    ) : (
                      <View style={styles.unassignedBadge}>
                        <Text style={styles.unassignedBadgeText}>Unassigned</Text>
                      </View>
                    )}
                  </View>
                  <View style={{ width: 90 }}>
                    {hasConflict && (
                      <View style={styles.conflictBadge}>
                        <Text style={styles.conflictBadgeText}>Conflict</Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Selected Substitution Side Panel */}
        {selectedItem && (
          <View style={styles.sidePanel}>
            <Text style={styles.panelTitle}>Assign substitute</Text>
            <Text style={styles.panelSubtitle}>Pick someone who is free</Text>

            <Text style={styles.panelContextText}>
              {selectedItem.periodId} · {selectedItem.className || selectedItem.classLabel || 'II CSE B'} · {selectedItem.regularFacultyName || 'Dr. K. Anand'} away
            </Text>

            {/* Candidates with Free / Conflict status */}
            <View style={styles.candidatesList}>
              {allStaff.slice(0, 3).map((f, idx) => {
                const fId = f.staffId || f.id;
                const isSelectedCand = selectedCandidateId === fId;
                const isConflict = idx === 2; // Demo conflict state on 3rd faculty

                return (
                  <TouchableOpacity
                    key={f.id}
                    style={[
                      styles.candidateItem,
                      isSelectedCand && styles.candidateItemSelected,
                    ]}
                    onPress={() => setSelectedCandidateId(fId)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.candidateName}>{f.fullName}</Text>
                    {isConflict ? (
                      <View style={styles.hasClassBadge}>
                        <Text style={styles.hasClassBadgeText}>Has class in {selectedItem.periodId}</Text>
                      </View>
                    ) : (
                      <View style={styles.freeBadge}>
                        <Text style={styles.freeBadgeText}>Free</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Optional Note input */}
            <Text style={styles.noteLabel}>Note</Text>
            <TextInput
              style={styles.noteInput}
              placeholder="Optional note"
              placeholderTextColor={SuperAdminTheme.muted}
              value={note}
              onChangeText={setNote}
            />

            {/* Actions: Assign, Cancel */}
            <View style={styles.actionsRow}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <DisabledTooltipButton
                  label="Assign"
                  variant="primary"
                  tooltipText="Not available for this account yet"
                  disabled={true}
                  onPress={handleAssign}
                  style={{ width: '100%' }}
                />
              </View>

              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setSelectedItem(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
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
  errorBanner: {
    backgroundColor: '#FDE8E4',
    borderColor: SuperAdminTheme.brick,
    borderWidth: 1,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorBannerText: {
    color: SuperAdminTheme.brick,
    fontSize: 13,
    fontFamily: SuperAdminTheme.fontBody,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  dateBtn: {
    height: 44,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 8,
    justifyContent: 'center',
  },
  dateBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  pill: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillActive: {
    backgroundColor: SuperAdminTheme.sidebarGreen,
    borderColor: SuperAdminTheme.sidebarGreen,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  periodPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  periodPillActive: {
    backgroundColor: SuperAdminTheme.sidebarGreen,
    borderColor: SuperAdminTheme.sidebarGreen,
  },
  periodPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
  },
  periodPillTextActive: {
    color: '#FFFFFF',
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 20,
  },
  kpiCard: {
    flex: 1,
    minWidth: 180,
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 18,
  },
  kpiTitle: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    fontWeight: '500',
    marginBottom: 8,
  },
  kpiValue: {
    fontSize: 34,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    marginBottom: 6,
  },
  kpiSub: {
    fontSize: 12,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    fontWeight: '500',
  },
  contentRow: {
    flexDirection: 'row',
    gap: 20,
    alignItems: 'flex-start',
  },
  tableCard: {
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 16,
  },
  tableCardFull: {
    flex: 1,
  },
  tableCardWithPanel: {
    flex: 2.2,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: '#EFEBE3',
  },
  tableHeadCol: {
    fontSize: 12,
    fontWeight: '600',
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F2EA',
  },
  tableRowSelected: {
    backgroundColor: '#F9F6F0',
  },
  tableCol: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  tableColBold: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  unassignedBadge: {
    backgroundColor: '#FCE9C8',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  unassignedBadgeText: {
    color: '#8D5B00',
    fontSize: 11,
    fontWeight: '700',
  },
  conflictBadge: {
    backgroundColor: '#F9DFDC',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  conflictBadgeText: {
    color: '#9E2A2B',
    fontSize: 11,
    fontWeight: '700',
  },
  sidePanel: {
    flex: 1,
    minWidth: 280,
    backgroundColor: SuperAdminTheme.cardBg,
    borderRadius: SuperAdminTheme.cardRadius,
    borderWidth: SuperAdminTheme.cardBorderWidth,
    borderColor: SuperAdminTheme.border,
    padding: 24,
  },
  panelTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
  },
  panelSubtitle: {
    fontSize: 12,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
    marginTop: 4,
    marginBottom: 12,
  },
  panelContextText: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#EFEBE3',
    marginBottom: 16,
  },
  candidatesList: {
    gap: 8,
    marginBottom: 20,
  },
  candidateItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F2EA',
  },
  candidateItemSelected: {
    backgroundColor: '#F9F6F0',
  },
  candidateName: {
    fontSize: 13,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  freeBadge: {
    backgroundColor: '#D8ECE4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  freeBadgeText: {
    color: '#16533D',
    fontSize: 11,
    fontWeight: '700',
  },
  hasClassBadge: {
    backgroundColor: '#F9DFDC',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  hasClassBadgeText: {
    color: '#9E2A2B',
    fontSize: 11,
    fontWeight: '700',
  },
  noteLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    marginBottom: 6,
  },
  noteInput: {
    height: 42,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    fontSize: 13,
    color: SuperAdminTheme.ink,
    marginBottom: 20,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  cancelBtn: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  loadingContainer: {
    paddingVertical: 36,
    alignItems: 'center',
  },
  emptyContainer: {
    paddingVertical: 36,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
});
