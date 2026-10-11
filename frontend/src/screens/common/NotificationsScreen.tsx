import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/shell/EmptyState';
import { isActiveClassCoordinator, ScreenId } from '../../utils/permissions';
import { ReadOnlyBanner } from '../../components/shell/ReadOnlyBanner';
import { Badge } from '../../components/common/Badge';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'attendance' | 'announcement' | 'alert' | 'review' | 'transfer' | 'registration';
  isUnread: boolean;
  roleScope: 'ALL' | 'CC' | 'HOD' | 'PRINCIPAL' | 'FACULTY';
  screenTarget?: ScreenId;
}

interface NotificationsScreenProps {
  onNavigateTo?: (screenId: ScreenId) => void;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({ onNavigateTo }) => {
  const { currentUser } = useAuth();
  const isCC = isActiveClassCoordinator(currentUser);
  const isPrincipal = currentUser?.role === 'PRINCIPAL';

  const [activeFilter, setActiveFilter] = useState<'all' | 'unread'>('all');

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    // HOD Notifications
    {
      id: 'notif-hod-1',
      title: 'New Faculty Registration',
      message: 'Dr. M. Vignesh (PEND001) has registered claiming affiliation with CSE. Review and approve credentials.',
      timestamp: '25 mins ago',
      type: 'registration',
      isUnread: true,
      roleScope: 'HOD',
      screenTarget: 'MembershipApproval',
    },
    {
      id: 'notif-hod-2',
      title: 'Faculty Teaching Unavailability & Relief Gap',
      message: 'Prof. V. Divya has declared medical leave for morning sessions. Period 2 (CSE III-A) requires relief assignment.',
      timestamp: '40 mins ago',
      type: 'alert',
      isUnread: true,
      roleScope: 'HOD',
      screenTarget: 'Substitution',
    },
    {
      id: 'notif-hod-3',
      title: 'Attendance Submitted for Verification',
      message: 'Prof. S. Arun Kumar has submitted Period 1 attendance for CSE III-A (Database Systems) awaiting HOD sign-off.',
      timestamp: '1 hour ago',
      type: 'review',
      isUnread: true,
      roleScope: 'HOD',
      screenTarget: 'AttendanceReviews',
    },
    {
      id: 'notif-hod-4',
      title: 'CC Attendance Adjustment Logged',
      message: 'Prof. T. Priya (Class Coordinator) updated student tallies for CSE III-A (Roll 005 marked OD). Audit logged.',
      timestamp: '1.5 hours ago',
      type: 'attendance',
      isUnread: false,
      roleScope: 'HOD',
      screenTarget: 'AttendanceReviews',
    },
    {
      id: 'notif-hod-5',
      title: 'Timetable Slot Modification Request',
      message: 'Prof. S. Arun Kumar requested to swap Monday Period 1 (CS8492) with Period 4 for an industry guest lecture.',
      timestamp: '2 hours ago',
      type: 'review',
      isUnread: true,
      roleScope: 'HOD',
      screenTarget: 'Timetable',
    },
    {
      id: 'notif-hod-6',
      title: 'Student Section-Transfer Request',
      message: 'Class Coordinator requested section transfer for Arun Raj P. (CSE III-A ➔ CSE III-B). HOD effective date required.',
      timestamp: '3 hours ago',
      type: 'transfer',
      isUnread: true,
      roleScope: 'HOD',
      screenTarget: 'TransferApproval',
    },

    // Faculty & CC Notifications
    {
      id: 'notif-1',
      title: 'HOD Session Verification',
      message: 'Attendance for CSE Year III Section A submitted by faculty has been approved.',
      timestamp: '15 mins ago',
      type: 'attendance',
      isUnread: true,
      roleScope: 'FACULTY',
    },
    {
      id: 'notif-2',
      title: `CC Alert: ${currentUser?.ccClassId || 'CSE III-A'} Roll Call`,
      message: 'Daily first-period attendance roster has been recorded for your coordinated section.',
      timestamp: '1 hour ago',
      type: 'attendance',
      isUnread: true,
      roleScope: 'CC',
    },
    {
      id: 'notif-4',
      title: 'Institutional Daily Attendance Milestone',
      message: 'College-wide attendance today stands at 94.2% across all 10 departments.',
      timestamp: '2 hours ago',
      type: 'alert',
      isUnread: true,
      roleScope: 'PRINCIPAL',
      screenTarget: 'PrincipalAttendance',
    },
    {
      id: 'notif-p-2',
      title: 'Accreditation Condonation Review',
      message: '42 students flagged across 10 departments below 75% semester threshold. Audit report prepared.',
      timestamp: '3 hours ago',
      type: 'review',
      isUnread: true,
      roleScope: 'PRINCIPAL',
      screenTarget: 'PrincipalReports',
    },
    {
      id: 'notif-p-3',
      title: 'Department Sync & Completion Audit',
      message: '8 of 10 departments have achieved 100% attendance session completion for the current cycle.',
      timestamp: '4 hours ago',
      type: 'attendance',
      isUnread: false,
      roleScope: 'PRINCIPAL',
      screenTarget: 'Departments',
    },
    {
      id: 'notif-5',
      title: 'Academic Council Briefing',
      message: 'Quarterly academic review and curriculum feedback meeting scheduled for Friday 3:00 PM.',
      timestamp: 'Yesterday',
      type: 'announcement',
      isUnread: false,
      roleScope: 'ALL',
    },
  ]);

  // Filter notifications relevant to current role
  const relevantNotifications = notifications.filter((n) => {
    if (n.roleScope === 'ALL') return true;
    if (n.roleScope === 'PRINCIPAL' && currentUser?.role === 'PRINCIPAL') return true;
    if (n.roleScope === 'HOD' && currentUser?.role === 'HOD') return true;
    if (n.roleScope === 'CC' && isCC) return true;
    if (n.roleScope === 'FACULTY' && currentUser?.role === 'FACULTY') return true;
    return false;
  });

  const displayedNotifications = relevantNotifications.filter((n) => {
    if (activeFilter === 'unread') return n.isUnread;
    return true;
  });

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isUnread: false } : n))
    );
  };

  const handleNotificationPress = (notif: NotificationItem) => {
    markAsRead(notif.id);
    if (notif.screenTarget && onNavigateTo) {
      onNavigateTo(notif.screenTarget);
    }
  };

  const getTypeIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'attendance':
        return { name: 'checkbox', color: Colors.presentDark, bg: Colors.presentSoft };
      case 'review':
        return { name: 'document-text', color: Colors.purple, bg: Colors.purpleSoft };
      case 'registration':
        return { name: 'person-add', color: Colors.primaryDark, bg: Colors.primarySoft };
      case 'transfer':
        return { name: 'git-branch', color: '#7C3AED', bg: '#EDE9FE' };
      case 'alert':
        return { name: 'alert-circle', color: Colors.amber, bg: Colors.amberSoft };
      case 'announcement':
      default:
        return { name: 'megaphone', color: Colors.primary, bg: Colors.primarySoft };
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {isPrincipal && <ReadOnlyBanner />}

      {/* Screen Title & Subtitle */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Notifications & Department Alerts</Text>
          <Text style={styles.subtitle}>
            Important operational notices, pending approvals, and schedule circulars
          </Text>
        </View>

        {/* Filters */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterBtn, activeFilter === 'all' && styles.filterBtnActive]}
            onPress={() => setActiveFilter('all')}
          >
            <Text style={[styles.filterBtnText, activeFilter === 'all' && styles.filterBtnTextActive]}>
              All ({relevantNotifications.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterBtn, activeFilter === 'unread' && styles.filterBtnActive]}
            onPress={() => setActiveFilter('unread')}
          >
            <Text style={[styles.filterBtnText, activeFilter === 'unread' && styles.filterBtnTextActive]}>
              Unread ({relevantNotifications.filter((n) => n.isUnread).length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Notification List */}
      {displayedNotifications.length === 0 ? (
        <EmptyState
          icon="notifications-off-outline"
          title="No Notifications Found"
          description="You are completely caught up with all academic circulars and roll call notices."
          isReadOnly={isPrincipal}
        />
      ) : (
        displayedNotifications.map((notif) => {
          const typeStyle = getTypeIcon(notif.type);
          return (
            <TouchableOpacity
              key={notif.id}
              style={[styles.itemCard, notif.isUnread && styles.itemCardUnread]}
              onPress={() => handleNotificationPress(notif)}
              activeOpacity={0.7}
            >
              <View style={[styles.iconBox, { backgroundColor: typeStyle.bg }]}>
                <Ionicons name={typeStyle.name as any} size={20} color={typeStyle.color} />
              </View>

              <View style={styles.cardContent}>
                <View style={styles.cardHeader}>
                  <Text style={styles.itemTitle}>{notif.title}</Text>
                  {notif.isUnread && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.itemMessage}>{notif.message}</Text>
                <View style={styles.cardFooter}>
                  <Text style={styles.itemTimestamp}>⏱ {notif.timestamp}</Text>
                  {notif.screenTarget && (
                    <Badge label="Open Module ➔" variant="primary" size="sm" />
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    maxWidth: 800,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    marginBottom: 16,
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterBtnTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  itemCardUnread: {
    borderColor: Colors.primaryBorder,
    backgroundColor: '#F8FAFF',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  itemMessage: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 6,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemTimestamp: {
    fontSize: 11,
    color: Colors.textMuted,
  },
});
