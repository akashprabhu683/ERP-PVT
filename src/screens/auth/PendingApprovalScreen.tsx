import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { PageContainer } from '../../components/common/PageContainer';

interface PendingApprovalScreenProps {
  onApprovalCompleted: () => void;
  onLogout: () => void;
}

export const PendingApprovalScreen: React.FC<PendingApprovalScreenProps> = ({
  onApprovalCompleted,
  onLogout,
}) => {
  const { currentUser, simulateHODApproval, refreshSession, logout } = useAuth();
  const [checking, setChecking] = useState(false);
  const [approving, setApproving] = useState(false);

  const isRejected = currentUser?.membershipStatus === 'REJECTED';

  const handleCheckStatus = async () => {
    try {
      setChecking(true);
      await refreshSession();
      if (currentUser?.membershipStatus === 'APPROVED') {
        onApprovalCompleted();
      }
    } finally {
      setChecking(false);
    }
  };

  const handleSimulateApproval = async () => {
    try {
      setApproving(true);
      await simulateHODApproval();
      Alert.alert(
        'Department Membership Approved! 🎉',
        `HOD has approved ${currentUser?.fullName} for the Department of ${currentUser?.departmentName}.\n\nYou now have full departmental attendance permissions.`,
        [{ text: 'Enter Workspace', onPress: onApprovalCompleted }]
      );
    } catch (e: any) {
      Alert.alert('Approval Simulation Error', e.message);
    } finally {
      setApproving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    onLogout();
  };

  return (
    <PageContainer maxWidth={500}>
      <View style={styles.header}>
        <View
          style={[
            styles.iconCircle,
            isRejected ? styles.iconCircleRejected : styles.iconCirclePending,
          ]}
        >
          <Ionicons
            name={isRejected ? 'close-circle' : 'hourglass-outline'}
            size={36}
            color={isRejected ? Colors.absentDark : Colors.pending}
          />
        </View>

        <Text style={styles.title}>
          {isRejected
            ? 'Department Membership Rejected'
            : 'Department Membership Pending'}
        </Text>
        <Text style={styles.subtitle}>
          {isRejected
            ? 'Your faculty membership application was declined by the Department Head.'
            : 'Your credentials have been submitted and are awaiting HOD verification.'}
        </Text>
      </View>

      {/* Main Status Card */}
      <Card style={styles.card}>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Verification Status:</Text>
          <Badge
            label={isRejected ? 'REJECTED' : 'PENDING HOD REVIEW'}
            variant={isRejected ? 'danger' : 'warning'}
          />
        </View>

        {isRejected && currentUser?.rejectionReason && (
          <View style={styles.rejectionBox}>
            <Ionicons name="alert-circle" size={18} color={Colors.absentDark} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rejectionTitle}>Reason for Rejection:</Text>
              <Text style={styles.rejectionBody}>{currentUser.rejectionReason}</Text>
            </View>
          </View>
        )}

        {/* Applicant Details */}
        <View style={styles.detailsBlock}>
          <View style={styles.detailItem}>
            <Text style={styles.detailKey}>Applicant Name:</Text>
            <Text style={styles.detailVal}>{currentUser?.fullName || '—'}</Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailKey}>Staff ID / Reg No:</Text>
            <Text style={styles.detailValBold}>{currentUser?.staffId || '—'}</Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailKey}>Applied Role:</Text>
            <Text style={styles.detailVal}>{currentUser?.role || 'FACULTY'}</Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailKey}>Department:</Text>
            <Text style={styles.detailVal}>{currentUser?.departmentName || '—'}</Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailKey}>Designation:</Text>
            <Text style={styles.detailVal}>{currentUser?.designation || '—'}</Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailKey}>Qualification:</Text>
            <Text style={styles.detailVal}>{currentUser?.qualification || '—'}</Text>
          </View>
        </View>

        {/* Informational Guidance */}
        {!isRejected && (
          <View style={styles.guidanceBox}>
            <Ionicons name="shield-outline" size={16} color={Colors.primary} />
            <Text style={styles.guidanceText}>
              Security Policy: Unapproved staff cannot access student rosters or conduct attendance sessions until department clearance is granted.
            </Text>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.buttonGroup}>
          {!isRejected ? (
            <>
              <Button
                title={checking ? 'Checking Status...' : 'Check Approval Status'}
                onPress={handleCheckStatus}
                loading={checking}
                variant="primary"
                icon="refresh"
              />

              {/* SIMULATION HELPER FOR EVALUATION / PROTOTYPE */}
              <View style={styles.demoSimBox}>
                <View style={styles.simLabelRow}>
                  <Ionicons name="construct-outline" size={14} color={Colors.primary} />
                  <Text style={styles.simHeading}>Prototype Simulation Tool</Text>
                </View>
                <Text style={styles.simDesc}>
                  Test the transition without switching to HOD account:
                </Text>
                <Button
                  title={approving ? 'Simulating...' : '⚡ Simulate HOD Approval Now'}
                  onPress={handleSimulateApproval}
                  loading={approving}
                  variant="secondary"
                  size="sm"
                  style={{ marginTop: 8 }}
                />
              </View>
            </>
          ) : (
            <Button
              title="Apply Again with New Details"
              onPress={handleSignOut}
              variant="primary"
              icon="create-outline"
            />
          )}

          <Button
            title="Log Out & Switch User"
            onPress={handleSignOut}
            variant="outline"
            style={{ marginTop: 10 }}
          />
        </View>
      </Card>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  iconCirclePending: {
    backgroundColor: Colors.pendingSoft,
    borderWidth: 1.5,
    borderColor: Colors.pendingBorder,
  },
  iconCircleRejected: {
    backgroundColor: Colors.absentSoft,
    borderWidth: 1.5,
    borderColor: Colors.absentBorder,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
    maxWidth: 360,
  },
  card: {
    padding: 20,
    width: '100%',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  rejectionBox: {
    flexDirection: 'row',
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    padding: 12,
    borderRadius: 8,
    marginTop: 14,
    gap: 8,
  },
  rejectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.absentDark,
  },
  rejectionBody: {
    fontSize: 12,
    color: Colors.absentDark,
    marginTop: 2,
    lineHeight: 16,
  },
  detailsBlock: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 10,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailKey: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  detailVal: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  detailValBold: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
  },
  guidanceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: 10,
    borderRadius: 8,
    marginTop: 14,
    gap: 8,
  },
  guidanceText: {
    fontSize: 11,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 15,
  },
  buttonGroup: {
    marginTop: 18,
  },
  demoSimBox: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    padding: 12,
    marginTop: 16,
  },
  simLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  simHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  simDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
