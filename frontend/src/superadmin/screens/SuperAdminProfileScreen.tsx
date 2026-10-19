import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SuperAdminTheme } from '../theme';
import { useAuth } from '../../context/AuthContext';
import { useNow } from '../../utils/dateTime';
import { googleSheetService } from '../../services/googleSheetService';

export const SuperAdminProfileScreen: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const { now } = useNow();
  const [syncLoading, setSyncLoading] = useState(false);
  const [lastSyncText, setLastSyncText] = useState('Last sync 2 min ago');

  // Format signed-in timestamp: e.g. "Mon 19 Oct 2026, 09:12"
  const formattedSignIn = React.useMemo(() => {
    try {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const dName = days[now.getDay()];
      const day = now.getDate();
      const mName = months[now.getMonth()];
      const year = now.getFullYear();
      const hours = String(now.getHours()).padStart(2, '0');
      const mins = String(now.getMinutes()).padStart(2, '0');
      return `${dName} ${day} ${mName} ${year}, ${hours}:${mins}`;
    } catch {
      return 'Mon 19 Oct 2026, 09:12';
    }
  }, [now]);

  const handleSyncNow = async () => {
    try {
      setSyncLoading(true);
      await googleSheetService.syncGoogleSheet();
      setLastSyncText('Just now');
      Alert.alert('Sync Successful', 'Device storage and roster allocations are fully synchronized.');
    } catch (e: any) {
      Alert.alert('Sync Error', e.message || 'Failed to complete cloud synchronization.');
    } finally {
      setSyncLoading(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out from the Super Admin portal?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
            } catch (e: any) {
              Alert.alert('Logout Error', e.message || 'Failed to sign out.');
            }
          },
        },
      ]
    );
  };

  const staffId = currentUser?.staffId || 'SUPER001';
  const designation = currentUser?.designation || 'Super Administrator';
  const name = currentUser?.fullName || 'Super Administrator';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.gridRow}>
        {/* Left Column: Profile Card + Sign Out Button */}
        <View style={styles.leftCol}>
          <View style={styles.card}>
            {/* Top row with avatar & title */}
            <View style={styles.avatarRow}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>SA</Text>
              </View>
              <View style={styles.nameBlock}>
                <Text style={styles.profileName}>{name}</Text>
                <View style={styles.badgePill}>
                  <Text style={styles.badgeText}>SUPER ADMIN</Text>
                </View>
              </View>
            </View>

            {/* Field rows with dividers */}
            <View style={styles.fieldList}>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Staff ID</Text>
                <Text style={styles.fieldValue}>{staffId}</Text>
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Designation</Text>
                <Text style={styles.fieldValue}>{designation}</Text>
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Signed in</Text>
                <Text style={styles.fieldValue}>{formattedSignIn}</Text>
              </View>
            </View>
          </View>

          {/* Sign Out Button matching 13-Admin-profile.png */}
          <TouchableOpacity
            style={styles.signOutBtn}
            onPress={handleSignOut}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
          >
            <Text style={styles.signOutBtnText}>Sign out</Text>
          </TouchableOpacity>
        </View>

        {/* Right Column: Sync Card matching 13-Admin-profile.png */}
        <View style={styles.rightCol}>
          <View style={[styles.card, styles.syncCard]}>
            <Text style={styles.cardHeading}>Sync</Text>

            <View style={styles.syncStatusRow}>
              <View style={styles.syncedPill}>
                <Text style={styles.syncedPillText}>All synced</Text>
              </View>
              <Text style={styles.syncTimeText}>{lastSyncText}</Text>
            </View>

            <TouchableOpacity
              style={styles.syncBtn}
              onPress={handleSyncNow}
              disabled={syncLoading}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Sync now"
            >
              {syncLoading ? (
                <ActivityIndicator size="small" color={SuperAdminTheme.ink} />
              ) : (
                <Text style={styles.syncBtnText}>Sync now</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SuperAdminTheme.paper,
  },
  content: {
    padding: 32,
    paddingTop: 12,
    paddingBottom: 60,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 24,
    alignItems: 'flex-start',
  },
  leftCol: {
    flex: 1.4,
    minWidth: 360,
    gap: 16,
  },
  rightCol: {
    flex: 1.2,
    minWidth: 320,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 14,
    padding: 24,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: SuperAdminTheme.sand,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: SuperAdminTheme.sidebarGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: SuperAdminTheme.fontHeading,
  },
  nameBlock: {
    gap: 6,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    letterSpacing: -0.3,
  },
  badgePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#D5E4DC',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: SuperAdminTheme.successGreen,
    letterSpacing: 0.5,
  },
  fieldList: {
    paddingTop: 8,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: SuperAdminTheme.sand,
  },
  fieldLabel: {
    fontSize: 14,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  fieldValue: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
  signOutBtn: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.brick,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  signOutBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.brick,
    fontFamily: SuperAdminTheme.fontBody,
  },
  syncCard: {
    minHeight: 180,
  },
  cardHeading: {
    fontSize: 20,
    fontWeight: '600',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontHeading,
    marginBottom: 16,
  },
  syncStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  syncedPill: {
    backgroundColor: '#D5E4DC',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  syncedPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: SuperAdminTheme.successGreen,
  },
  syncTimeText: {
    fontSize: 13,
    color: SuperAdminTheme.muted,
    fontFamily: SuperAdminTheme.fontBody,
  },
  syncBtn: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: SuperAdminTheme.border,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  syncBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: SuperAdminTheme.ink,
    fontFamily: SuperAdminTheme.fontBody,
  },
});
