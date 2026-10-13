import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { NavItemConfig, ScreenId } from '../../utils/permissions';
import { NotificationBadge } from './NotificationBadge';
import { getMobileBottomInset } from '../../utils/safeArea';

interface BottomNavProps {
  navItems: NavItemConfig[];
  activeScreen: ScreenId;
  onSelectScreen: (screenId: ScreenId) => void;
  onOpenProfileMenu: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  navItems,
  activeScreen,
  onSelectScreen,
  onOpenProfileMenu,
}) => {
  const [moreModalVisible, setMoreModalVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const bottomInset = getMobileBottomInset(insets.bottom);

  // If items > 5 (like HOD with 8 items), split into primary (first 4) + 'More'
  const hasMore = navItems.length > 5;
  const primaryItems = hasMore ? navItems.slice(0, 4) : navItems;
  const overflowItems = hasMore ? navItems.slice(4) : [];

  const isOverflowActive = overflowItems.some((item) => item.id === activeScreen);

  return (
    <>
      <View style={[styles.bar, { paddingBottom: bottomInset, height: 48 + bottomInset }]}>
        <View style={styles.tabsRow}>
          {primaryItems.map((item) => {
            const isActive = activeScreen === item.id;
            const icon = isActive ? item.activeIconName : item.iconName;

            return (
              <TouchableOpacity
                key={item.id}
                style={styles.tab}
                onPress={() => onSelectScreen(item.id)}
                activeOpacity={0.7}
              >
                <View style={styles.iconContainer}>
                  <Ionicons
                    name={icon as any}
                    size={20}
                    color={isActive ? Colors.primary : Colors.textMuted}
                  />
                  {item.badgeCount && item.badgeCount > 0 ? (
                    <View style={styles.badgeWrapper}>
                      <NotificationBadge count={item.badgeCount} size="sm" />
                    </View>
                  ) : null}
                </View>
                <Text
                  style={[styles.label, isActive && styles.labelActive]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}

          {/* 'More' tab for roles with > 5 destinations (e.g. HOD) */}
          {hasMore && (
            <TouchableOpacity
              style={styles.tab}
              onPress={() => setMoreModalVisible(true)}
              activeOpacity={0.7}
            >
              <View style={styles.iconContainer}>
                <Ionicons
                  name={isOverflowActive ? 'grid' : 'grid-outline'}
                  size={20}
                  color={isOverflowActive ? Colors.primary : Colors.textMuted}
                />
                {overflowItems.some((i) => (i.badgeCount || 0) > 0) && (
                  <View style={styles.badgeWrapper}>
                    <NotificationBadge dotOnly size="sm" />
                  </View>
                )}
              </View>
              <Text
                style={[styles.label, isOverflowActive && styles.labelActive]}
                numberOfLines={1}
              >
                More
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Overflow Bottom Sheet Modal for Mobile */}
      {hasMore && (
        <Modal
          visible={moreModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setMoreModalVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setMoreModalVisible(false)}
          >
            <View style={styles.sheet} onStartShouldSetResponder={() => true}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Additional Modules</Text>
                <TouchableOpacity
                  onPress={() => setMoreModalVisible(false)}
                  style={styles.sheetCloseBtn}
                >
                  <Ionicons name="close" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.sheetList}>
                {overflowItems.map((item) => {
                  const isActive = activeScreen === item.id;
                  const icon = isActive ? item.activeIconName : item.iconName;

                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[styles.sheetItem, isActive && styles.sheetItemActive]}
                      onPress={() => {
                        onSelectScreen(item.id);
                        setMoreModalVisible(false);
                      }}
                      activeOpacity={0.7}
                    >
                      <View style={styles.sheetItemLeft}>
                        <View
                          style={[
                            styles.sheetIconBox,
                            isActive && { backgroundColor: Colors.primarySoft },
                          ]}
                        >
                          <Ionicons
                            name={icon as any}
                            size={20}
                            color={isActive ? Colors.primary : Colors.textSecondary}
                          />
                        </View>
                        <Text
                          style={[
                            styles.sheetItemLabel,
                            isActive && styles.sheetItemLabelActive,
                          ]}
                        >
                          {item.label}
                        </Text>
                      </View>

                      {item.badgeCount && item.badgeCount > 0 ? (
                        <NotificationBadge count={item.badgeCount} size="sm" />
                      ) : (
                        <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                      )}
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  style={styles.accountAction}
                  onPress={() => {
                    setMoreModalVisible(false);
                    onOpenProfileMenu();
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="swap-horizontal" size={18} color={Colors.primary} />
                  <Text style={styles.accountActionText}>Switch Role or Log Out</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 8,
    justifyContent: 'flex-start',
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: 48,
    width: '100%',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 3,
    paddingBottom: 2,
    position: 'relative',
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    height: 22,
  },
  badgeWrapper: {
    position: 'absolute',
    top: -4,
    right: -10,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 1.5,
    letterSpacing: 0.1,
  },
  labelActive: {
    color: '#1D4ED8',
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
    maxHeight: '60%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderDark,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  sheetCloseBtn: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: Colors.surfaceSubtle,
  },
  sheetList: {
    flexGrow: 0,
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 6,
    backgroundColor: Colors.surfaceSubtle,
  },
  sheetItemActive: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sheetItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sheetIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetItemLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  sheetItemLabelActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  accountAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 8,
    borderRadius: 10,
    backgroundColor: Colors.surfaceSubtle,
    gap: 8,
  },
  accountActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
});
