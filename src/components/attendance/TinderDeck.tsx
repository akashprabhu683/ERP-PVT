import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  Dimensions,
  Image,
  TouchableOpacity,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Student, AttendanceStatus } from '../../types/attendance';
import { ThumbControls } from './ThumbControls';
import { JumpToRollModal } from './JumpToRollModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.28;

interface TinderDeckProps {
  students: Student[];
  className: string;
  onFinish: (statuses: Record<string, AttendanceStatus>, remarks: Record<string, string>) => void;
  onClose: () => void;
}

export const TinderDeck: React.FC<TinderDeckProps> = ({
  students,
  className,
  onFinish,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [showJumpModal, setShowJumpModal] = useState(false);

  // Position animated value
  const position = useRef(new Animated.ValueXY()).current;

  const currentStudent = students[currentIndex];
  const nextStudent = students[currentIndex + 1];

  // Present/Absent counts
  const presentCount = Object.values(statuses).filter((s) => s === 'P').length;
  const absentCount = Object.values(statuses).filter((s) => s === 'A').length;

  const triggerHaptic = (type: 'present' | 'absent') => {
    try {
      if (type === 'present') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    } catch {
      // Haptics fallback on web / simulators
    }
  };

  const handleCardSwipe = (direction: 'right' | 'left', studentId: string) => {
    const status: AttendanceStatus = direction === 'right' ? 'P' : 'A';
    triggerHaptic(direction === 'right' ? 'present' : 'absent');

    const nextStatuses = { ...statuses, [studentId]: status };
    setStatuses(nextStatuses);

    if (currentIndex + 1 >= students.length) {
      // Finished all cards -> open review sheet
      onFinish(nextStatuses, remarks);
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
    position.setValue({ x: 0, y: 0 });
  };

  const forceSwipe = (direction: 'right' | 'left') => {
    if (!currentStudent) return;
    const x = direction === 'right' ? SCREEN_WIDTH + 100 : -SCREEN_WIDTH - 100;
    Animated.timing(position, {
      toValue: { x, y: 0 },
      duration: 220,
      useNativeDriver: false,
    }).start(() => {
      handleCardSwipe(direction, currentStudent.id);
    });
  };

  const handleUndo = () => {
    if (currentIndex > 0) {
      const prevIndex = currentIndex - 1;
      const prevStudent = students[prevIndex];
      const updatedStatuses = { ...statuses };
      delete updatedStatuses[prevStudent.id];
      setStatuses(updatedStatuses);
      setCurrentIndex(prevIndex);
      position.setValue({ x: 0, y: 0 });
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {}
    }
  };

  // PanResponder
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gesture) => {
        position.setValue({ x: gesture.dx, y: gesture.dy });
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > SWIPE_THRESHOLD) {
          Animated.spring(position, {
            toValue: { x: SCREEN_WIDTH + 100, y: gesture.dy },
            useNativeDriver: false,
          }).start(() => {
            if (currentStudent) handleCardSwipe('right', currentStudent.id);
          });
        } else if (gesture.dx < -SWIPE_THRESHOLD) {
          Animated.spring(position, {
            toValue: { x: -SCREEN_WIDTH - 100, y: gesture.dy },
            useNativeDriver: false,
          }).start(() => {
            if (currentStudent) handleCardSwipe('left', currentStudent.id);
          });
        } else {
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            friction: 5,
            useNativeDriver: false,
          }).start();
        }
      },
    })
  ).current;

  // Rotation physics based on X
  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH * 1.5, 0, SCREEN_WIDTH * 1.5],
    outputRange: ['-18deg', '0deg', '18deg'],
  });

  // Stamp opacities
  const presentStampOpacity = position.x.interpolate({
    inputRange: [10, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const absentStampOpacity = position.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, -10],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const cardStyle = {
    transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }],
  };

  return (
    <View style={styles.container}>
      {/* Top Header Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
          <Ionicons name="close" size={22} color={Colors.text} />
        </TouchableOpacity>

        <View style={styles.progressCenter}>
          <Text style={styles.className}>{className}</Text>
          <Text style={styles.counterText}>
            Student {Math.min(currentIndex + 1, students.length)} of {students.length}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => setShowJumpModal(true)}
          style={styles.searchBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="search" size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Live Tally Bar */}
      <View style={styles.tallyBar}>
        <View style={styles.tallyPillPresent}>
          <Ionicons name="checkmark-circle" size={14} color={Colors.presentDark} />
          <Text style={styles.tallyTextPresent}>{presentCount} Present</Text>
        </View>
        <View style={styles.tallyPillAbsent}>
          <Ionicons name="close-circle" size={14} color={Colors.absentDark} />
          <Text style={styles.tallyTextAbsent}>{absentCount} Absent</Text>
        </View>
      </View>

      {/* Card Deck Area */}
      <View style={styles.deckContainer}>
        {/* Next Card in Stack (Preview underneath) */}
        {nextStudent && (
          <View style={[styles.card, styles.nextCard]}>
            <View style={styles.cardAvatarHero}>
              <View style={styles.avatarLargeCircle}>
                <Text style={styles.avatarLargeLetter}>
                  {(nextStudent.fullName || 'S').trim().charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.cardRollPill}>
                <Text style={styles.cardRollPillText}>Roll #{nextStudent.regNo.slice(-3)}</Text>
              </View>
            </View>
            <View style={styles.cardInfo}>
              <View style={styles.studentTextGroup}>
                <Text style={styles.studentName} numberOfLines={1}>{nextStudent.fullName}</Text>
                <View style={styles.rollBadge}>
                  <Ionicons name="id-card-outline" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
                  <Text style={styles.rollText}>Reg No: {nextStudent.regNo}</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Current Active Swiping Card */}
        {currentStudent ? (
          <Animated.View style={[styles.card, cardStyle]} {...panResponder.panHandlers}>
            {/* Green Present Stamp */}
            <Animated.View style={[styles.stamp, styles.presentStamp, { opacity: presentStampOpacity }]}>
              <Text style={styles.presentStampText}>PRESENT</Text>
            </Animated.View>

            {/* Red Absent Stamp */}
            <Animated.View style={[styles.stamp, styles.absentStamp, { opacity: absentStampOpacity }]}>
              <Text style={styles.absentStampText}>ABSENT</Text>
            </Animated.View>

            {/* Student Initial Letter Avatar Hero */}
            <View style={styles.cardAvatarHero}>
              <View style={styles.avatarLargeCircle}>
                <Text style={styles.avatarLargeLetter}>
                  {(currentStudent.fullName || 'S').trim().charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.cardRollPill}>
                <Text style={styles.cardRollPillText}>Roll #{currentStudent.regNo.slice(-3)}</Text>
              </View>
            </View>

            {/* Student Info */}
            <View style={styles.cardInfo}>
              <View style={styles.studentTextGroup}>
                <Text style={styles.studentName} numberOfLines={1}>{currentStudent.fullName}</Text>
                <View style={styles.rollBadge}>
                  <Ionicons name="id-card-outline" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
                  <Text style={styles.rollText}>Reg No: {currentStudent.regNo}</Text>
                </View>
              </View>

              <View style={styles.gestureHintRow}>
                <Text style={styles.hintLeft}>👈 Swipe Absent</Text>
                <Text style={styles.hintRight}>Swipe Present 👉</Text>
              </View>
            </View>
          </Animated.View>
        ) : (
          <View style={styles.emptyDeck}>
            <Ionicons name="checkmark-done-circle" size={64} color={Colors.present} />
            <Text style={styles.emptyTitle}>Deck Complete!</Text>
            <Text style={styles.emptySubtitle}>All students have been marked.</Text>
            <TouchableOpacity
              style={styles.reviewBtn}
              onPress={() => onFinish(statuses, remarks)}
              activeOpacity={0.8}
            >
              <Text style={styles.reviewBtnText}>Go to Review & Submit</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Bottom 3-Button Thumb Controls */}
      <ThumbControls
        canUndo={currentIndex > 0}
        onUndo={handleUndo}
        onSwipeLeft={() => forceSwipe('left')}
        onSwipeRight={() => forceSwipe('right')}
        disabled={!currentStudent}
      />

      {/* Jump to Student Modal */}
      <JumpToRollModal
        visible={showJumpModal}
        onClose={() => setShowJumpModal(false)}
        students={students}
        studentStatuses={statuses}
        onSelectStudent={(targetIdx, newStatus) => {
          if (newStatus && students[targetIdx]) {
            setStatuses((prev) => ({ ...prev, [students[targetIdx].id]: newStatus }));
          }
          setCurrentIndex(targetIdx);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
    backgroundColor: Colors.surface,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressCenter: {
    alignItems: 'center',
  },
  className: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  counterText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  searchBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tallyBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tallyPillPresent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.presentSoft,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 5,
  },
  tallyTextPresent: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.presentDark,
  },
  tallyPillAbsent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.absentSoft,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 5,
  },
  tallyTextAbsent: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.absentDark,
  },
  deckContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  card: {
    position: 'absolute',
    width: SCREEN_WIDTH - 44,
    height: '88%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  nextCard: {
    transform: [{ scale: 0.94 }, { translateY: 14 }],
    opacity: 0.7,
  },
  cardAvatarHero: {
    width: '100%',
    height: '62%',
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  avatarLargeCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.primarySoft,
    borderWidth: 3,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  avatarLargeLetter: {
    fontSize: 58,
    fontWeight: '900',
    color: Colors.primary,
  },
  cardRollPill: {
    position: 'absolute',
    bottom: 12,
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 14,
  },
  cardRollPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  cardInfo: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  studentTextGroup: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingTop: 6,
  },
  studentName: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
    textAlign: 'center',
    marginBottom: 8,
  },
  rollBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
  },
  rollText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.6,
  },
  prnText: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  gestureHintRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 8,
    marginTop: 4,
  },
  hintLeft: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.absentDark,
  },
  hintRight: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.presentDark,
  },
  stamp: {
    position: 'absolute',
    top: 30,
    zIndex: 100,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 3,
  },
  presentStamp: {
    left: 24,
    borderColor: Colors.present,
    transform: [{ rotate: '-16deg' }],
    backgroundColor: 'rgba(236, 253, 245, 0.9)',
  },
  presentStampText: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.present,
    letterSpacing: 2,
  },
  absentStamp: {
    right: 24,
    borderColor: Colors.absent,
    transform: [{ rotate: '16deg' }],
    backgroundColor: 'rgba(254, 242, 242, 0.9)',
  },
  absentStampText: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.absent,
    letterSpacing: 2,
  },
  emptyDeck: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 14,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
  reviewBtn: {
    marginTop: 20,
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
  },
  reviewBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.surface,
  },
});
