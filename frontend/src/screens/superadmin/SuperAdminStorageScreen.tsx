import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { PageContainer } from '../../components/common/PageContainer';
import { StorageKeyInfo } from '../../types/superadmin';
import { superAdminService } from '../../services/superadmin/superAdminService';
import { googleSheetService } from '../../services/googleSheetService';

export const SuperAdminStorageScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [storageKeys, setStorageKeys] = useState<StorageKeyInfo[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const loadStorage = async () => {
    try {
      setLoading(true);
      const data = await superAdminService.getStorageInspectorDetails();
      setStorageKeys(data);
    } catch (e) {
      console.error('Failed to load storage inspector', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStorage();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadStorage();
  };

  const handleForceGoogleSheetSync = async () => {
    try {
      setSyncLoading(true);
      const res = await googleSheetService.syncGoogleSheet();
      Alert.alert(
        'Google Sheet Sync Complete',
        `Allocated ${res.validStudents} students across ${res.allocatedClasses.length} class batches.`
      );
      loadStorage();
    } catch (e: any) {
      Alert.alert('Sync Error', e.message || 'Failed to sync Google Sheet');
    } finally {
      setSyncLoading(false);
    }
  };

  const handleExportJson = async () => {
    try {
      const dump = await superAdminService.exportFullERPBackup();
      if (Platform.OS === 'web') {
        const blob = new Blob([dump], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `campus_erp_backup_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        Alert.alert('Download Started', 'ERP JSON backup has been downloaded.');
      } else {
        Alert.alert('JSON Export Dump Ready', dump.slice(0, 500) + '...');
      }
    } catch (e: any) {
      Alert.alert('Export Error', e.message);
    }
  };

  const handleResetData = () => {
    Alert.alert(
      'Reset All ERP Storage',
      'Are you sure you want to reset all accounts, sessions, and students to seed defaults?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset to Defaults',
          style: 'destructive',
          onPress: async () => {
            try {
              setResetLoading(true);
              await superAdminService.resetAllERPData();
              Alert.alert('Success', 'Storage reset to initial state.');
              loadStorage();
            } catch (e: any) {
              Alert.alert('Error', e.message);
            } finally {
              setResetLoading(false);
            }
          },
        },
      ]
    );
  };

  const totalBytes = storageKeys.reduce((acc, k) => acc + k.sizeBytes, 0);
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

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
            <Text style={styles.title}>ERP Storage Engines & Architecture</Text>
            <Text style={styles.subtitle}>
              Complete breakdown of client AsyncStorage, Google Sheet CSV Live Sync, and Supabase cloud cache
            </Text>
          </View>
          <Badge label={`EST. TOTAL: ${formatBytes(totalBytes)}`} variant="purple" size="md" />
        </View>

        {/* ── Storage Architecture Breakdown Card ── */}
        <Card style={styles.archCard}>
          <Text style={styles.sectionTitle}>Storage Layers in this Application</Text>
          <Text style={styles.sectionSubtitle}>
            This Campus ERP system operates on an offline-first hybrid storage architecture:
          </Text>

          <View style={styles.layerGrid}>
            {/* Layer 1: Client AsyncStorage */}
            <View style={styles.layerBox}>
              <View style={styles.layerTop}>
                <View style={[styles.iconCircle, { backgroundColor: '#EFF6FF' }]}>
                  <Ionicons name="hardware-chip-outline" size={22} color="#2563EB" />
                </View>
                <Badge label="LOCAL PERSISTENCE" variant="primary" size="sm" />
              </View>
              <Text style={styles.layerName}>React Native AsyncStorage</Text>
              <Text style={styles.layerDesc}>
                Persistent key-value storage engine on device (SQLite on native iOS/Android, IndexedDB/LocalStorage on Web). Stores all users, departments, sessions, and student allocations.
              </Text>
              <View style={styles.layerFooter}>
                <Text style={styles.layerStat}>Total Keys: {storageKeys.length}</Text>
                <Badge label="ACTIVE" variant="success" size="sm" />
              </View>
            </View>

            {/* Layer 2: Google Sheets CSV Sync */}
            <View style={styles.layerBox}>
              <View style={styles.layerTop}>
                <View style={[styles.iconCircle, { backgroundColor: '#FEF2F2' }]}>
                  <Ionicons name="logo-google" size={22} color="#DC2626" />
                </View>
                <Badge label="LIVE SHEET INGEST" variant="error" size="sm" />
              </View>
              <Text style={styles.layerName}>Google Sheets Live Sync</Text>
              <Text style={styles.layerDesc}>
                Direct real-time CSV pipeline connected to institutional Google Sheet. Dynamically ingests student rosters and allocates them into academic year & section buckets.
              </Text>
              <View style={styles.layerFooter}>
                <Button
                  title="Sync Sheet Now"
                  size="sm"
                  variant="outline"
                  icon="sync-outline"
                  loading={syncLoading}
                  onPress={handleForceGoogleSheetSync}
                />
              </View>
            </View>

            {/* Layer 3: Remote Supabase Cloud */}
            <View style={styles.layerBox}>
              <View style={styles.layerTop}>
                <View style={[styles.iconCircle, { backgroundColor: '#ECFDF5' }]}>
                  <Ionicons name="cloud-upload-outline" size={22} color="#059669" />
                </View>
                <Badge label="CLOUD SYNC" variant="success" size="sm" />
              </View>
              <Text style={styles.layerName}>Supabase PostgreSQL</Text>
              <Text style={styles.layerDesc}>
                Enterprise cloud database connector configured in `src/config/supabase.ts`. Offline attendance submissions queue up and auto-sync when online connectivity is restored.
              </Text>
              <View style={styles.layerFooter}>
                <Text style={styles.layerStat}>Sync Mode: Offline Queue</Text>
                <Badge label="CONNECTED" variant="info" size="sm" />
              </View>
            </View>
          </View>
        </Card>

        {/* ── Storage Key Inspector ── */}
        <Card style={styles.inspectorCard}>
          <View style={styles.inspectorHeader}>
            <View>
              <Text style={styles.sectionTitle}>AsyncStorage Key Inspector</Text>
              <Text style={styles.sectionSubtitle}>
                Live inspection of all key-value pairs stored in the client database
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                title="Export JSON"
                variant="outline"
                size="sm"
                icon="download-outline"
                onPress={handleExportJson}
              />
              <Button
                title="Reset Storage"
                variant="danger"
                size="sm"
                icon="trash-outline"
                loading={resetLoading}
                onPress={handleResetData}
              />
            </View>
          </View>

          {loading && !refreshing ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.loadingText}>Reading storage keys...</Text>
            </View>
          ) : (
            <View style={styles.keysList}>
              {storageKeys.map((item) => {
                const isSelected = selectedKey === item.key;

                return (
                  <View key={item.key} style={styles.keyItem}>
                    <TouchableOpacity
                      style={styles.keyItemHeader}
                      onPress={() => setSelectedKey(isSelected ? null : item.key)}
                      activeOpacity={0.7}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.keyCodeText}>{item.key}</Text>
                        <Text style={styles.keyDescText}>{item.description}</Text>
                      </View>
                      <View style={styles.keyStats}>
                        <Badge label={`${item.itemCount} records`} variant="info" size="sm" />
                        <Badge label={item.formattedSize} variant="purple" size="sm" />
                        <Ionicons
                          name={isSelected ? 'chevron-up' : 'chevron-down'}
                          size={18}
                          color={Colors.textMuted}
                        />
                      </View>
                    </TouchableOpacity>

                    {isSelected && (
                      <View style={styles.jsonPreviewBox}>
                        <View style={styles.jsonHeader}>
                          <Text style={styles.jsonTitle}>RAW JSON PAYLOAD PREVIEW</Text>
                          <Text style={styles.jsonSize}>{item.sizeBytes} bytes</Text>
                        </View>
                        <ScrollView horizontal style={styles.rawScroll}>
                          <Text style={styles.jsonText}>{item.rawJsonPreview}</Text>
                        </ScrollView>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </Card>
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
  archCard: {
    padding: 20,
    borderRadius: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  layerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 6,
  },
  layerBox: {
    flex: 1,
    minWidth: 280,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 16,
    justifyContent: 'space-between',
    gap: 10,
  },
  layerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  layerName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  layerDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  layerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 8,
  },
  layerStat: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  inspectorCard: {
    padding: 20,
    borderRadius: 16,
    gap: 14,
  },
  inspectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  centerBox: {
    padding: 30,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  keysList: {
    gap: 10,
  },
  keyItem: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  keyItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  keyCodeText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  keyDescText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  keyStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  jsonPreviewBox: {
    backgroundColor: '#0F172A',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  jsonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  jsonTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.8,
  },
  jsonSize: {
    fontSize: 10,
    color: '#64748B',
  },
  rawScroll: {
    maxHeight: 180,
  },
  jsonText: {
    color: '#38BDF8',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
});
