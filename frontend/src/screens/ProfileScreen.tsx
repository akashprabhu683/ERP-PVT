import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '../theme/colors';
import { useAttendance } from '../context/AttendanceContext';
import { useAuth } from '../context/AuthContext';
import { AttendanceStorage } from '../services/attendanceStorage';
import { mockTeachingService } from '../services/mock/mockTeachingService';
import { mockHODService } from '../services/mock/mockHODService';
import { Badge } from '../components/common/Badge';
import { ReadOnlyBanner } from '../components/shell/ReadOnlyBanner';
import { HODClassStudentsModal } from '../components/hod/HODClassStudentsModal';
import { DepartmentClassItem } from '../types/hod';
import { GoogleSheetSyncModal } from '../components/common/GoogleSheetSyncModal';

interface ProfileScreenProps {
  onNavigateToAvailability?: () => void;
}

const AVATAR_OPTIONS = [
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
];

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ onNavigateToAvailability }) => {
  const { currentUser, updateProfile, logout } = useAuth();
  const isPrincipal = currentUser?.role === 'PRINCIPAL';
  const isHOD = currentUser?.role === 'HOD';
  const {
    faculty,
    pendingSyncCount,
    isSyncing,
    syncNow,
    otaStatus,
    triggerMockUpdate,
    refreshData,
    googleSheetConfig,
    isSheetSyncing,
    syncGoogleSheet,
  } = useAttendance();

  const [availabilityType, setAvailabilityType] = useState<string>('AVAILABLE');
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [sheetModalVisible, setSheetModalVisible] = useState<boolean>(false);

  // HOD Classes & Students Modal State
  const [hodClasses, setHodClasses] = useState<DepartmentClassItem[]>([]);
  const [hodClassesLoading, setHodClassesLoading] = useState(false);
  const [studentsModalVisible, setStudentsModalVisible] = useState(false);
  const [selectedClassForStudents, setSelectedClassForStudents] = useState<DepartmentClassItem | null>(null);

  // Edit form state
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    designation: '',
    qualification: '',
    officeRoom: '',
    consultationHours: '',
    specialization: '',
    avatarUrl: '',
  });

  useEffect(() => {
    if (currentUser?.staffId) {
      mockTeachingService.getAvailability(currentUser.staffId).then((avail) => {
        setAvailabilityType(avail.type);
      });
    }
  }, [currentUser?.staffId]);

  useEffect(() => {
    if (isHOD && currentUser?.departmentId) {
      setHodClassesLoading(true);
      mockHODService.getDepartmentClasses(currentUser.departmentId).then((cls) => {
        setHodClasses(cls);
        setHodClassesLoading(false);
      });
    }
  }, [isHOD, currentUser?.departmentId]);

  const handleOpenEditModal = () => {
    setFormData({
      fullName: currentUser?.fullName || faculty.fullName || '',
      email: currentUser?.email || '',
      phone: currentUser?.phone || '',
      designation: currentUser?.designation || faculty.title || '',
      qualification: currentUser?.qualification || '',
      officeRoom: currentUser?.officeRoom || '',
      consultationHours: currentUser?.consultationHours || '',
      specialization: currentUser?.specialization || '',
      avatarUrl: currentUser?.avatarUrl || faculty.avatarUrl || AVATAR_OPTIONS[0],
    });
    setIsEditModalOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!formData.fullName.trim()) {
      Alert.alert('Required Field', 'Please enter your Full Name.');
      return;
    }
    if (!formData.email.trim()) {
      Alert.alert('Required Field', 'Please enter your Email Address.');
      return;
    }

    try {
      setIsSaving(true);
      await updateProfile({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        designation: formData.designation.trim(),
        qualification: formData.qualification.trim(),
        officeRoom: formData.officeRoom.trim(),
        consultationHours: formData.consultationHours.trim(),
        specialization: formData.specialization.trim(),
        avatarUrl: formData.avatarUrl,
      });

      setIsSaving(false);
      setIsEditModalOpen(false);
      setSuccessBanner('Profile updated successfully! Your campus directory listing is up to date.');
      setTimeout(() => {
        setSuccessBanner(null);
      }, 5000);
    } catch (e: any) {
      setIsSaving(false);
      Alert.alert('Update Failed', e.message || 'Unable to save profile changes.');
    }
  };

  const handleSyncPress = async () => {
    const res = await syncNow();
    Alert.alert(res.success ? 'Sync Completed' : 'Sync Status', res.message);
  };

  const handleResetData = () => {
    Alert.alert(
      'Reset Demo Data',
      'This will reset all attendance records to the initial demo state. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await AttendanceStorage.resetData();
            await refreshData();
            Alert.alert('Reset Complete', 'Demo data has been restored.');
          },
        },
      ]
    );
  };

  const fullName = currentUser?.fullName || faculty.fullName;
  const designation = currentUser?.designation || faculty.title;
  const departmentName = currentUser?.departmentName || faculty.department;
  const staffId = currentUser?.staffId || faculty.employeeId;
  const currentAvatar = currentUser?.avatarUrl || faculty.avatarUrl || AVATAR_OPTIONS[0];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {isPrincipal && <ReadOnlyBanner />}

      {/* Success Notification Banner */}
      {successBanner && (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={20} color={Colors.presentDark} />
          <Text style={styles.successBannerText}>{successBanner}</Text>
          <TouchableOpacity onPress={() => setSuccessBanner(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close" size={16} color={Colors.presentDark} />
          </TouchableOpacity>
        </View>
      )}

      {/* Faculty Profile Hero Card */}
      <View style={styles.profileCard}>
        <TouchableOpacity
          style={styles.avatarWrapper}
          onPress={handleOpenEditModal}
          activeOpacity={0.8}
        >
          <Image source={{ uri: currentAvatar }} style={styles.avatar} />
          <View style={styles.avatarEditBadge}>
            <Ionicons name="pencil" size={12} color={Colors.surface} />
          </View>
        </TouchableOpacity>

        <View style={styles.profileInfo}>
          <View style={styles.nameHeaderRow}>
            <Text style={styles.name}>{fullName}</Text>
          </View>
          <Text style={styles.title}>{designation}</Text>
          <Text style={styles.dept}>{departmentName}</Text>
          
          <View style={styles.empBadgeRow}>
            <View style={styles.empBadge}>
              <Text style={styles.empText}>ID: {staffId}</Text>
            </View>
            {currentUser?.isCC ? (
              <Badge label={`CC • ${currentUser.ccClassId || 'III CSE A'}`} variant="success" size="sm" />
            ) : (
              <Badge label={currentUser?.role || 'FACULTY'} variant="primary" size="sm" />
            )}
          </View>
        </View>

        {/* Edit Profile Button */}
        <TouchableOpacity
          style={styles.editProfileBtn}
          onPress={handleOpenEditModal}
          activeOpacity={0.8}
        >
          <Ionicons name="create-outline" size={16} color={Colors.primary} />
          <Text style={styles.editProfileBtnText}>Edit</Text>
        </TouchableOpacity>
      </View>

      {/* Contact & Academic Credentials Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="person-circle-outline" size={20} color={Colors.primary} />
            <Text style={styles.cardTitle}>Contact & Academic Profile</Text>
          </View>
          <TouchableOpacity
            style={styles.cardHeaderAction}
            onPress={handleOpenEditModal}
            activeOpacity={0.7}
          >
            <Ionicons name="pencil-outline" size={14} color={Colors.primary} />
            <Text style={styles.cardHeaderActionText}>Update</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.detailGrid}>
          {/* Email */}
          <View style={styles.detailItem}>
            <View style={styles.detailIconBox}>
              <Ionicons name="mail-outline" size={16} color={Colors.primary} />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Email Address</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {currentUser?.email || 'Not specified'}
              </Text>
            </View>
          </View>

          {/* Phone */}
          <View style={styles.detailItem}>
            <View style={styles.detailIconBox}>
              <Ionicons name="call-outline" size={16} color={Colors.primary} />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Phone Number</Text>
              <Text style={styles.detailValue}>
                {currentUser?.phone || 'Not specified'}
              </Text>
            </View>
          </View>

          {/* Qualification */}
          <View style={styles.detailItem}>
            <View style={styles.detailIconBox}>
              <Ionicons name="school-outline" size={16} color="#8B5CF6" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Highest Qualification</Text>
              <Text style={styles.detailValue}>
                {currentUser?.qualification || 'Not specified'}
              </Text>
            </View>
          </View>

          {/* Office / Cabin */}
          <View style={styles.detailItem}>
            <View style={styles.detailIconBox}>
              <Ionicons name="business-outline" size={16} color="#059669" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Office / Cabin</Text>
              <Text style={styles.detailValue} numberOfLines={2}>
                {currentUser?.officeRoom || 'Cabin 304, CS Block'}
              </Text>
            </View>
          </View>

          {/* Consultation Hours */}
          <View style={[styles.detailItem, { width: '100%' }]}>
            <View style={styles.detailIconBox}>
              <Ionicons name="time-outline" size={16} color="#D97706" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Office & Consultation Hours</Text>
              <Text style={styles.detailValue}>
                {currentUser?.consultationHours || 'Mon–Thu • 3:30 PM – 5:00 PM'}
              </Text>
            </View>
          </View>

          {/* Specialization / Research */}
          <View style={[styles.detailItem, { width: '100%' }]}>
            <View style={styles.detailIconBox}>
              <Ionicons name="bulb-outline" size={16} color="#2563EB" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Specialization & Focus Areas</Text>
              <Text style={styles.detailValue}>
                {currentUser?.specialization || 'Data Structures, Software Engineering, Mobile Computing'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Class Coordinator Authority Card if CC */}
      {currentUser?.isCC && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="shield-checkmark" size={20} color={Colors.presentDark} />
              <Text style={styles.cardTitle}>Class Coordinator Assignment</Text>
            </View>
            <Badge label={currentUser.ccClassId || 'III CSE A'} variant="success" size="sm" />
          </View>
          <Text style={styles.cardDesc}>
            Assigned Class: <Text style={{ fontWeight: '800', color: Colors.text }}>{currentUser.ccClassId || 'III CSE A'}</Text> (45 Enrolled Students • Batch 2024-2028). You hold full oversight to review period roll calls, sanction Leave & On-Duty permissions, edit records (up to 2 times), and submit verified class reports directly to HOD.
          </Text>
        </View>
      )}

      {/* HOD Departmental Classes & Student Registers Card */}
      {isHOD && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="school" size={20} color={Colors.primary} />
              <Text style={styles.cardTitle}>Department Classes & Student Registers</Text>
            </View>
            <Badge label="HOD OVERSIGHT" variant="purple" size="sm" />
          </View>
          <Text style={styles.cardDesc}>
            Select any class batch below to inspect the live student register, attendance percentages, contact directory, and shortage alert status:
          </Text>

          {hodClassesLoading ? (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={{ fontSize: 12, color: Colors.textMuted, marginTop: 6 }}>Loading classes...</Text>
            </View>
          ) : (
            <View style={styles.hodClassList}>
              {hodClasses.map((cls) => (
                <TouchableOpacity
                  key={cls.id}
                  style={styles.hodClassItem}
                  onPress={() => {
                    setSelectedClassForStudents(cls);
                    setStudentsModalVisible(true);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.hodClassInfo}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                      <Text style={styles.hodClassLabel}>{cls.label}</Text>
                      <Badge label={`Year ${cls.year}`} variant="primary" size="sm" />
                    </View>
                    <Text style={styles.hodClassMeta}>
                      Coordinator: {cls.classCoordinatorName || 'Unassigned'} • Room: {cls.room}
                    </Text>
                  </View>
                  <View style={styles.hodClassRight}>
                    <View style={styles.hodStudentCountBadge}>
                      <Ionicons name="people" size={13} color={Colors.primary} style={{ marginRight: 4 }} />
                      <Text style={styles.hodStudentCountText}>{cls.enrolledStudentsCount} Students</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={Colors.primary} />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Executive Oversight Section for Principal or Teaching Availability for Faculty */}
      {isPrincipal ? (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="shield-checkmark-outline" size={20} color={Colors.primary} />
              <Text style={styles.cardTitle}>Institutional Leadership Authority</Text>
            </View>
            <Badge label="READ-ONLY OVERSIGHT" variant="primary" size="sm" />
          </View>
          <Text style={styles.cardDesc}>
            As Principal / Institutional Head, your profile grants read-only governance and accreditation oversight across all 10 academic departments, classes, and student registers. Departmental mutations and roll call submissions remain with assigned Faculty and HODs.
          </Text>
        </View>
      ) : (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
              <Text style={styles.cardTitle}>Daily Teaching Availability</Text>
            </View>
            <Badge
              label={
                availabilityType === 'AVAILABLE'
                  ? 'AVAILABLE'
                  : availabilityType === 'FULL_DAY_UNAVAILABLE'
                  ? 'ON LEAVE'
                  : 'PARTIAL LEAVE'
              }
              variant={
                availabilityType === 'AVAILABLE'
                  ? 'success'
                  : availabilityType === 'FULL_DAY_UNAVAILABLE'
                  ? 'danger'
                  : 'warning'
              }
              size="sm"
            />
          </View>

          <Text style={styles.cardDesc}>
            {availabilityType === 'AVAILABLE'
              ? 'You are active for all scheduled teaching slots today. No relief substitution needed.'
              : 'You have declared unavailability for today. Department HOD has been notified to assign substitute coverage.'}
          </Text>

          {onNavigateToAvailability && (
            <TouchableOpacity
              style={styles.availabilityBtn}
              onPress={onNavigateToAvailability}
              activeOpacity={0.8}
            >
              <Ionicons name="settings-outline" size={16} color={Colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.availabilityBtnText}>Manage Teaching Availability & Leave</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Google Sheets Live Sync Card */}
      <View style={[styles.card, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', borderWidth: 1.5 }]}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="logo-google" size={20} color="#16A34A" />
            <Text style={[styles.cardTitle, { color: '#15803D' }]}>Google Sheets Form Sync</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: '#DCFCE7', borderColor: '#86EFAC' }]}>
            <Text style={[styles.statusBadgeText, { color: '#166534' }]}>
              {googleSheetConfig?.totalSyncedStudents || 10} Students
            </Text>
          </View>
        </View>

        <Text style={[styles.cardDesc, { color: '#166534' }]}>
          Auto-allocate Google Form response submissions into class rosters (MECH IV-A, MECH III-A, MECH III-E, MECH II-A, MECH II-E, CSE III-A).
        </Text>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#16A34A', flex: 1 }]}
            onPress={() => setSheetModalVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="sync-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.actionBtnText}>Manage Sheet Sync</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Cloud & Supabase Sync Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="cloud-done-outline" size={20} color={Colors.primary} />
            <Text style={styles.cardTitle}>Supabase Cloud Sync</Text>
          </View>
          <View style={[styles.statusBadge, pendingSyncCount > 0 ? styles.statusBadgePending : styles.statusBadgeSynced]}>
            <Text style={[styles.statusBadgeText, pendingSyncCount > 0 ? styles.statusBadgeTextPending : styles.statusBadgeTextSynced]}>
              {pendingSyncCount > 0 ? `${pendingSyncCount} Pending` : 'Synced'}
            </Text>
          </View>
        </View>

        <Text style={styles.cardDesc}>
          Attendance records are cached locally for offline reliability. Simulated sync queue demonstrates local, pending-sync, and synced states.
        </Text>

        <TouchableOpacity
          style={[styles.actionBtn, isSyncing && styles.btnDisabled]}
          onPress={handleSyncPress}
          disabled={isSyncing}
          activeOpacity={0.8}
        >
          {isSyncing ? (
            <ActivityIndicator size="small" color={Colors.surface} />
          ) : (
            <>
              <Ionicons name="sync-outline" size={18} color={Colors.surface} style={{ marginRight: 6 }} />
              <Text style={styles.actionBtnText}>Run Sync Simulation</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Dual-Mode OTA Updates Panel */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="phone-portrait-outline" size={20} color="#8B5CF6" />
          <Text style={styles.cardTitle}>Over-The-Air (OTA) Updates</Text>
        </View>

        <View style={styles.versionRow}>
          <Text style={styles.versionLabel}>Current App Version:</Text>
          <Text style={styles.versionVal}>v{otaStatus.version}</Text>
        </View>

        <Text style={styles.cardDesc}>
          Test the Dual-Mode update workflows without rebuilding native mobile packages:
        </Text>

        {/* Normal Update Trigger */}
        <TouchableOpacity
          style={styles.otaTestBtnNormal}
          onPress={() => triggerMockUpdate(false)}
          activeOpacity={0.8}
        >
          <Ionicons name="sparkles-outline" size={16} color="#6B21A8" style={{ marginRight: 6 }} />
          <Text style={styles.otaTestBtnTextNormal}>Simulate Normal Update (Silent Background)</Text>
        </TouchableOpacity>

        {/* Critical Update Trigger */}
        <TouchableOpacity
          style={styles.otaTestBtnCritical}
          onPress={() => triggerMockUpdate(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="alert-circle-outline" size={16} color={Colors.absentDark} style={{ marginRight: 6 }} />
          <Text style={styles.otaTestBtnTextCritical}>Simulate Critical Update (Forced Reload)</Text>
        </TouchableOpacity>
      </View>

      {/* Reset & Maintenance */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="construct-outline" size={20} color={Colors.textSecondary} />
          <Text style={styles.cardTitle}>Data Maintenance</Text>
        </View>

        <TouchableOpacity style={styles.resetBtn} onPress={handleResetData} activeOpacity={0.8}>
          <Ionicons name="trash-outline" size={18} color={Colors.absentDark} style={{ marginRight: 6 }} />
          <Text style={styles.resetBtnText}>Reset Demo Data to Initial</Text>
        </TouchableOpacity>
      </View>

      {/* Log out Button (Matches 10-Profile-and-sync.png) */}
      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={() => {
          Alert.alert('Confirm Sign Out', 'Are you sure you want to log out of your session?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log out', style: 'destructive', onPress: () => logout() },
          ]);
        }}
        activeOpacity={0.8}
      >
        <Ionicons name="log-out-outline" size={18} color={Colors.absent} style={{ marginRight: 8 }} />
        <Text style={styles.logoutBtnText}>Log out</Text>
      </TouchableOpacity>

      {/* Edit Profile Modal */}
      <Modal
        visible={isEditModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (!isSaving) setIsEditModalOpen(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContainer}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <View style={styles.modalHeaderIcon}>
                  <Ionicons name="person" size={18} color={Colors.primary} />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Update Profile</Text>
                  <Text style={styles.modalSubtitle}>Edit your faculty and directory information</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setIsEditModalOpen(false)}
                disabled={isSaving}
              >
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Modal Body / Scroll Form */}
            <ScrollView
              style={styles.modalBody}
              contentContainerStyle={styles.modalFormContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Avatar Selector Gallery */}
              <View style={styles.formSection}>
                <Text style={styles.formSectionTitle}>Choose Profile Avatar</Text>
                <View style={styles.avatarPickerRow}>
                  {AVATAR_OPTIONS.map((uri, idx) => {
                    const isSelected = formData.avatarUrl === uri;
                    return (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.avatarOptionWrapper,
                          isSelected && styles.avatarOptionSelected,
                        ]}
                        onPress={() => setFormData({ ...formData, avatarUrl: uri })}
                        activeOpacity={0.8}
                      >
                        <Image source={{ uri }} style={styles.avatarOptionImg} />
                        {isSelected && (
                          <View style={styles.avatarCheckBadge}>
                            <Ionicons name="checkmark" size={10} color={Colors.surface} />
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Personal Details */}
              <View style={styles.formSection}>
                <Text style={styles.formSectionTitle}>Personal & Contact Details</Text>

                {/* Full Name */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    Full Name <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="person-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={formData.fullName}
                      onChangeText={(text) => setFormData({ ...formData, fullName: text })}
                      placeholder="e.g. Prof. Punitha"
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>
                </View>

                {/* Academic Title / Designation */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Designation / Title</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="ribbon-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={formData.designation}
                      onChangeText={(text) => setFormData({ ...formData, designation: text })}
                      placeholder="e.g. Assistant Professor & Class Coordinator"
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>
                </View>

                {/* Email Address */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    Official Email <Text style={styles.requiredStar}>*</Text>
                  </Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="mail-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={formData.email}
                      onChangeText={(text) => setFormData({ ...formData, email: text })}
                      placeholder="e.g. punitha.cse@college.edu"
                      placeholderTextColor={Colors.textMuted}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>
                </View>

                {/* Phone Number */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Contact Phone</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="call-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={formData.phone}
                      onChangeText={(text) => setFormData({ ...formData, phone: text })}
                      placeholder="e.g. +91 98404 56789"
                      placeholderTextColor={Colors.textMuted}
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>
              </View>

              {/* Academic & Office Details */}
              <View style={styles.formSection}>
                <Text style={styles.formSectionTitle}>Academic & Campus Office</Text>

                {/* Highest Qualification */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Highest Qualification</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="school-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={formData.qualification}
                      onChangeText={(text) => setFormData({ ...formData, qualification: text })}
                      placeholder="e.g. M.Tech., Ph.D."
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>
                </View>

                {/* Office / Cabin Location */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Office / Cabin Location</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="business-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={formData.officeRoom}
                      onChangeText={(text) => setFormData({ ...formData, officeRoom: text })}
                      placeholder="e.g. Cabin 304, CSE Block 3rd Floor"
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>
                </View>

                {/* Consultation Hours */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Student Consultation Hours</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="time-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={formData.consultationHours}
                      onChangeText={(text) => setFormData({ ...formData, consultationHours: text })}
                      placeholder="e.g. Mon–Thu • 3:30 PM – 5:00 PM"
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>
                </View>

                {/* Research Specialization */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Specialization & Areas of Expertise</Text>
                  <View style={[styles.inputWrapper, { alignItems: 'flex-start', paddingTop: 10 }]}>
                    <Ionicons name="bulb-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={[styles.textInput, { minHeight: 60, textAlignVertical: 'top' }]}
                      value={formData.specialization}
                      onChangeText={(text) => setFormData({ ...formData, specialization: text })}
                      placeholder="e.g. Data Structures, Cloud Computing, Distributed Systems"
                      placeholderTextColor={Colors.textMuted}
                      multiline
                    />
                  </View>
                </View>
              </View>
            </ScrollView>

            {/* Modal Footer Actions */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsEditModalOpen(false)}
                disabled={isSaving}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSaveBtn, isSaving && styles.btnDisabled]}
                onPress={handleSaveProfile}
                disabled={isSaving}
                activeOpacity={0.8}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color={Colors.surface} />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle-outline" size={18} color={Colors.surface} style={{ marginRight: 6 }} />
                    <Text style={styles.modalSaveBtnText}>Save Changes</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* HOD Student Details Modal */}
      <HODClassStudentsModal
        visible={studentsModalVisible}
        classItem={selectedClassForStudents}
        onClose={() => setStudentsModalVisible(false)}
      />

      {/* Google Sheets Live Sync Modal */}
      <GoogleSheetSyncModal
        visible={sheetModalVisible}
        onClose={() => setSheetModalVisible(false)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.presentSoft,
    borderWidth: 1,
    borderColor: Colors.presentBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
    gap: 10,
  },
  successBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.presentDark,
  },
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
  },
  nameHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 21,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
    marginTop: 2,
  },
  dept: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  empBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  empBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  empText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 4,
    marginLeft: 8,
  },
  editProfileBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontFamily: Typography.fontFamilySerif,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  cardHeaderAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSubtle,
  },
  cardHeaderActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '48%',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 10,
    gap: 10,
  },
  detailIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 2,
    lineHeight: 16,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeSynced: {
    backgroundColor: Colors.presentSoft,
  },
  statusBadgePending: {
    backgroundColor: Colors.amberSoft,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadgeTextSynced: {
    color: Colors.presentDark,
  },
  statusBadgeTextPending: {
    color: Colors.amber,
  },
  cardDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 14,
  },
  versionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  versionLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  versionVal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  actionBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.surface,
  },
  otaTestBtnNormal: {
    backgroundColor: '#FAF5FF',
    borderWidth: 1,
    borderColor: '#E9D5FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 10,
    marginBottom: 8,
  },
  otaTestBtnTextNormal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B21A8',
  },
  otaTestBtnCritical: {
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 10,
  },
  otaTestBtnTextCritical: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.absentDark,
  },
  availabilityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceSubtle,
    marginTop: 4,
  },
  availabilityBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  resetBtn: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  resetBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.absentDark,
  },

  /* Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 540,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: Colors.surface,
  },
  modalBody: {
    flex: 1,
  },
  modalFormContent: {
    padding: 20,
    gap: 20,
  },
  formSection: {
    gap: 12,
  },
  formSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  avatarPickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingVertical: 4,
  },
  avatarOptionWrapper: {
    position: 'relative',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 2,
  },
  avatarOptionSelected: {
    borderColor: Colors.primary,
  },
  avatarOptionImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceSubtle,
  },
  avatarCheckBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  requiredStar: {
    color: Colors.absentDark,
    fontWeight: '800',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
    paddingVertical: 10,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    gap: 10,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  modalSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  modalSaveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.surface,
  },
  hodClassList: {
    gap: 8,
    marginTop: 8,
  },
  hodClassItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  hodClassInfo: {
    flex: 1,
    marginRight: 10,
  },
  hodClassLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  hodClassMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  hodClassRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hodStudentCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  hodStudentCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.absent,
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 6,
    marginBottom: 20,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.absent,
  },
});
