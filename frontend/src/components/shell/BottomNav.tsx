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
import { Colors, Typography, Spacing, Radius, RowHeight } from '../../theme/colors';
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
              onPress={() => onSelectScreen(item.id)}
              activeOpacity={0.75}
            >
              {/* Active indicator dot above icon */}
              <View style={styles.iconContainer}>
                {isActive && <View style={styles.activeDot} />}
                <Ionicons
                  name={icon as any}
                  size={21}
                  color={isActive ? Colors.primary : Colors.textMuted}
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
          );
        })}

        {/* 'More' tab for roles with > 5 destinations (e.g. HOD) */}
        {hasMore && (
          <TouchableOpacity
            style={styles.tab}
            onPress={() => setMoreModalVisible(true)}
            activeOpacity={0.75}
          >
            <View style={styles.iconContainer}>
              {isOverflowActive && <View style={styles.activeDot} />}
              <Ionicons
                name={isOverflowActive ? 'grid' : 'grid-outline'}
                size={21}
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
                  <Ionicons name="close" size={18} color={Colors.textMuted} />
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
                      activeOpacity={0.75}
                    >
                      <View style={styles.sheetItemLeft}>
                        <View
                          style={[
                            styles.sheetIconBox,
                            isActive && { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryBorder },
                          ]}
                        >
                          <Ionicons
                            name={icon as any}
                            size={18}
                            color={isActive ? Colors.primary : Colors.textMuted}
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
                        <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} />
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
                  activeOpacity={0.75}
                >
                  <Ionicons name="swap-horizontal" size={16} color={Colors.primary} />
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
    height: RowHeight.bottomNav,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: 4,
    // No shadow — hairline only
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
  activeDot: {
    position: 'absolute',
    top: -6,
    width: 4,
    height: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
  },
  badgeWrapper: {
    position: 'absolute',
    top: -4,
    right: -10,
  },
  label: {
    fontSize: 10,
    fontWeight: Typography.medium,
    color: Colors.textMuted,
    marginTop: 3,
    letterSpacing: 0.1,
  },
  labelActive: {
    color: Colors.primary,
    fontWeight: Typography.semibold,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 20, 23, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 32,
    maxHeight: '60%',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.border,
  },
  sheetHandle: {
    width: 36,
    height: 3,
    borderRadius: Radius.full,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sheetTitle: {
    fontSize: Typography.md,
    fontWeight: Typography.semibold,
    color: Colors.text,
    letterSpacing: -0.2,
  },
  sheetCloseBtn: {
    padding: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sheetList: {
    flexGrow: 0,
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sheetItemActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryBorder,
    borderWidth: 1,
    borderBottomWidth: 1,
  },
  sheetItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sheetIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetItemLabel: {
    fontSize: Typography.base,
    fontWeight: Typography.medium,
    color: Colors.text,
  },
  sheetItemLabelActive: {
    color: Colors.primary,
    fontWeight: Typography.semibold,
  },
  accountAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    marginTop: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.primarySoft,
    gap: Spacing.sm,
  },
  accountActionText: {
    fontSize: Typography.sm,
    fontWeight: Typography.semibold,
    color: Colors.primary,
  },
});
