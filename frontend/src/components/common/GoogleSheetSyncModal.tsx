import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAttendance } from '../../context/AttendanceContext';
import {
  googleSheetService,
  DEFAULT_SHEET_URL,
  AllocatedClassSummary,
  SheetParseResult,
} from '../../services/googleSheetService';
import { Student } from '../../types/attendance';

interface GoogleSheetSyncModalProps {
  visible: boolean;
  onClose: () => void;
}

export const GoogleSheetSyncModal: React.FC<GoogleSheetSyncModalProps> = ({ visible, onClose }) => {
  const { syncGoogleSheet, googleSheetConfig, isSheetSyncing, lastSheetSyncResult } = useAttendance();

  const [sheetUrl, setSheetUrl] = useState<string>('');
  const [autoSync, setAutoSync] = useState<boolean>(true);
  const [selectedClass, setSelectedClass] = useState<AllocatedClassSummary | null>(null);
  const [rosterModalVisible, setRosterModalVisible] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (googleSheetConfig) {
      setSheetUrl(googleSheetConfig.sheetUrl || DEFAULT_SHEET_URL);
      setAutoSync(googleSheetConfig.autoSyncOnLaunch);
    }
  }, [googleSheetConfig]);

  const handleSync = async (overrideUrl?: string) => {
    const target = overrideUrl || sheetUrl;
    if (!target.trim()) {
      Alert.alert('Sheet URL Required', 'Please enter or paste your Google Sheet or Google Form responses link.');
      return;
    }

    setSyncFeedback(null);
    try {
      const res = await syncGoogleSheet(target.trim());
      if (res.success) {
        setSyncFeedback(`✅ ${res.message}`);
      } else {
        setSyncFeedback(`⚠️ ${res.message}`);
      }
    } catch (e: any) {
      Alert.alert('Sync Error', e?.message || 'Failed to sync with Google Sheet.');
    }
  };

  const handleToggleAutoSync = async () => {
    const nextVal = !autoSync;
    setAutoSync(nextVal);
    await googleSheetService.saveConfig({ autoSyncOnLaunch: nextVal });
  };

  const handleOpenRoster = (cls: AllocatedClassSummary) => {
    setSelectedClass(cls);
    setRosterModalVisible(true);
  };

  const allocatedClasses = lastSheetSyncResult?.allocatedClasses || [];
  const totalStudents = lastSheetSyncResult?.validStudents || googleSheetConfig?.totalSyncedStudents || 0;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="logo-google" size={20} color="#10B981" />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.title}>Google Sheets Live Sync</Text>
                <Text style={styles.subtitle}>Auto-allocate students to classes & sections</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Sheet Link Input Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Google Sheet / Form Responses Link</Text>
              <Text style={styles.cardDescription}>
                Paste the URL of your Google Form responses spreadsheet. Any new submissions will automatically be allocated.
              </Text>

              <View style={styles.inputContainer}>
                <Ionicons name="link-outline" size={20} color={Colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={sheetUrl}
                  onChangeText={setSheetUrl}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  placeholderTextColor={Colors.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {sheetUrl.length > 0 && (
                  <TouchableOpacity onPress={() => setSheetUrl('')} style={{ padding: 6 }}>
                    <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Action Buttons */}
              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={[styles.primarySyncButton, isSheetSyncing && styles.buttonDisabled]}
                  onPress={() => handleSync()}
                  disabled={isSheetSyncing}
                >
                  {isSheetSyncing ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="cloud-download-outline" size={18} color="#FFFFFF" />
                  )}
                  <Text style={styles.primarySyncButtonText}>
                    {isSheetSyncing ? 'Syncing Live Sheet...' : 'Sync Live Sheet Now'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.sampleButton}
                  onPress={() => {
                    setSheetUrl(DEFAULT_SHEET_URL);
                    handleSync(DEFAULT_SHEET_URL);
                  }}
                  disabled={isSheetSyncing}
                >
                  <Ionicons name="refresh-outline" size={16} color={Colors.primary} />
                  <Text style={styles.sampleButtonText}>Reset to Default URL</Text>
                </TouchableOpacity>
              </View>

              {syncFeedback && (
                <View style={styles.feedbackBanner}>
                  <Text style={styles.feedbackText}>{syncFeedback}</Text>
                </View>
              )}

              {/* Auto Sync Toggle */}
              <TouchableOpacity style={styles.toggleRow} onPress={handleToggleAutoSync} activeOpacity={0.7}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.toggleLabel}>Auto-Sync on App Launch</Text>
                  <Text style={styles.toggleSubtext}>Pulls latest Google Form responses whenever app opens</Text>
                </View>
                <Ionicons
                  name={autoSync ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={autoSync ? Colors.primary : Colors.textMuted}
                />
              </TouchableOpacity>
            </View>

            {/* Sync Summary Card */}
            <View style={styles.card}>
              <View style={styles.summaryHeaderRow}>
                <Text style={styles.cardTitle}>Allocated Class Rosters</Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{totalStudents} Students</Text>
                </View>
              </View>

              <Text style={styles.cardDescription}>
                Students are automatically parsed and allocated into their exact Academic Year, Department, and Section.
              </Text>

              {/* Classes Grid */}
              <View style={styles.classesList}>
                {allocatedClasses.length > 0 ? (
                  allocatedClasses.map((cls) => (
                    <TouchableOpacity
                      key={cls.classId}
                      style={styles.classCard}
                      onPress={() => handleOpenRoster(cls)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.classCardHeader}>
                        <View style={styles.classTag}>
                          <Text style={styles.classTagText}>{cls.classLabel}</Text>
                        </View>
                        <View style={styles.studentCountPill}>
                          <Ionicons name="people" size={14} color={Colors.primary} />
                          <Text style={styles.studentCountText}>{cls.studentCount} students</Text>
                        </View>
                      </View>

                      <Text style={styles.deptSubname} numberOfLines={1}>
                        {cls.departmentName} • Year {cls.year}
                      </Text>

                      <View style={styles.studentPreviewRow}>
                        {cls.students.slice(0, 3).map((stu, i) => (
                          <View key={stu.id} style={[styles.avatarBubble, { zIndex: 10 - i, marginLeft: i > 0 ? -8 : 0 }]}>
                            <Text style={styles.avatarBubbleLetter}>{(stu.fullName || 'S').trim().charAt(0).toUpperCase()}</Text>
                          </View>
                        ))}
                        <Text style={styles.studentPreviewNames} numberOfLines={1}>
                          {cls.students.map((s) => s.fullName).join(', ')}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="information-circle-outline" size={32} color={Colors.textMuted} />
                    <Text style={styles.emptyStateText}>
                      Click "Sync Live Sheet Now" above to load and allocate students from your sheet.
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Google Sheets Setup Instructions */}
            <View style={[styles.card, styles.instructionCard]}>
              <View style={styles.instructionHeader}>
                <Ionicons name="bulb-outline" size={20} color="#D97706" />
                <Text style={styles.instructionTitle}>How to connect your Google Sheet</Text>
              </View>
              <View style={styles.instructionStep}>
                <Text style={styles.stepNum}>1</Text>
                <Text style={styles.stepText}>Open your Google Sheet or Google Form responses sheet.</Text>
              </View>
              <View style={styles.instructionStep}>
                <Text style={styles.stepNum}>2</Text>
                <Text style={styles.stepText}>Click <Text style={{ fontWeight: '700' }}>Share</Text> (top right) → Change to <Text style={{ fontWeight: '700' }}>"Anyone with the link can view"</Text>.</Text>
              </View>
              <View style={styles.instructionStep}>
                <Text style={styles.stepNum}>3</Text>
                <Text style={styles.stepText}>Click <Text style={{ fontWeight: '700' }}>Copy link</Text>, paste it above and tap <Text style={{ fontWeight: '700' }}>Sync Live Sheet Now</Text>.</Text>
              </View>
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.doneButton} onPress={onClose}>
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Roster Drilldown Modal */}
      {selectedClass && (
        <Modal visible={rosterModalVisible} animationType="slide" transparent onRequestClose={() => setRosterModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '85%' }]}>
              <View style={styles.header}>
                <View>
                  <Text style={styles.title}>{selectedClass.classLabel} Roster</Text>
                  <Text style={styles.subtitle}>
                    {selectedClass.departmentName} • {selectedClass.studentCount} Students
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setRosterModalVisible(false)} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
                {selectedClass.students.map((stu, idx) => (
                  <View key={stu.id} style={styles.studentCard}>
                    <View style={styles.studentCardAvatarLetter}>
                      <Text style={styles.studentCardAvatarLetterText}>
                        {(stu.fullName || 'S').trim().charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.studentCardInfo}>
                      <View style={styles.studentCardTopRow}>
                        <Text style={styles.studentCardName}>{stu.fullName}</Text>
                        <Text style={styles.studentCardReg}>{stu.regNo}</Text>
                      </View>

                      <View style={styles.studentDetailRow}>
                        <Ionicons name="call-outline" size={13} color={Colors.textSecondary} />
                        <Text style={styles.studentDetailText}>Student: {stu.phone}</Text>
                        <Text style={styles.separator}>•</Text>
                        <Text style={styles.studentDetailText}>Parent: {stu.parentPhone}</Text>
                      </View>

                      {stu.email ? (
                        <View style={styles.studentDetailRow}>
                          <Ionicons name="mail-outline" size={13} color={Colors.textSecondary} />
                          <Text style={styles.studentDetailText} numberOfLines={1}>{stu.email}</Text>
                        </View>
                      ) : null}

                      {stu.address ? (
                        <View style={styles.studentDetailRow}>
                          <Ionicons name="location-outline" size={13} color={Colors.textSecondary} />
                          <Text style={styles.studentDetailText} numberOfLines={1}>{stu.address}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                ))}
              </ScrollView>

              <View style={styles.footer}>
                <TouchableOpacity style={styles.doneButton} onPress={() => setRosterModalVisible(false)}>
                  <Text style={styles.doneButtonText}>Close Roster</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeButton: {
    padding: 6,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  card: {
    backgroundColor: Colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 44,
    fontSize: 13,
    color: Colors.text,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  primarySyncButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primarySyncButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  sampleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    gap: 6,
  },
  sampleButtonText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  feedbackBanner: {
    backgroundColor: '#ECFDF5',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    marginBottom: 10,
  },
  feedbackText: {
    fontSize: 12,
    color: '#065F46',
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  toggleSubtext: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  badge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  classesList: {
    gap: 10,
  },
  classCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  classCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  classTag: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },
  classTagText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4F46E5',
  },
  studentCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  studentCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },
  deptSubname: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  studentPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBubble: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarBubbleLetter: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primary,
  },
  studentPreviewNames: {
    fontSize: 11,
    color: Colors.textMuted,
    marginLeft: 8,
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  emptyStateText: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  instructionCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  instructionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  instructionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
  },
  instructionStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 6,
  },
  stepNum: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#F59E0B',
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 18,
  },
  stepText: {
    fontSize: 12,
    color: '#78350F',
    flex: 1,
    lineHeight: 16,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  doneButton: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  doneButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  studentCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
    alignItems: 'center',
  },
  studentCardAvatarLetter: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentCardAvatarLetterText: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.primary,
  },
  studentCardInfo: {
    flex: 1,
  },
  studentCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  studentCardName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  studentCardReg: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },
  studentDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  studentDetailText: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  separator: {
    fontSize: 11,
    color: Colors.textMuted,
    marginHorizontal: 2,
  },
});
