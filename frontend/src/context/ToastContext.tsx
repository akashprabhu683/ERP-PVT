import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
  ReactNode,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';

export type ToastType = 'error' | 'warning' | 'success' | 'info';

let toastSeqCounter = 0;

export interface ToastOptions {
  message: string;
  type?: ToastType;
  title?: string;
  duration?: number; // milliseconds, default 4500
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastItem extends ToastOptions {
  id: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (options: ToastOptions) => void;
  showError: (message: string, title?: string, options?: Partial<ToastOptions>) => void;
  showWarning: (message: string, title?: string, options?: Partial<ToastOptions>) => void;
  showSuccess: (message: string, title?: string, options?: Partial<ToastOptions>) => void;
  showInfo: (message: string, title?: string, options?: Partial<ToastOptions>) => void;
  hideToast: () => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const DEBOUNCE_DUPLICATE_MS = 2500;
const DEFAULT_DURATION_MS = 4500;

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastRef = useRef<ToastItem | null>(null);
  toastRef.current = toast;

  const lastShownRef = useRef<{ message: string; type: string; timestamp: number } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const animOpacity = useRef(new Animated.Value(0)).current;
  const animTranslateY = useRef(new Animated.Value(40)).current;

  const insets = useSafeAreaInsets();

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hideToast = useCallback(() => {
    clearTimer();
    Animated.parallel([
      Animated.timing(animOpacity, {
        toValue: 0,
        duration: 220,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(animTranslateY, {
        toValue: 30,
        duration: 220,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start(() => {
      setToast(null);
    });
  }, [animOpacity, animTranslateY, clearTimer]);

  const showToast = useCallback(
    (options: ToastOptions) => {
      const now = Date.now();
      const type: ToastType = options.type || 'info';
      const message = options.message?.trim() || '';

      if (!message) return;

      // Prevent duplicate identical error toasts from spamming or stacking
      if (
        lastShownRef.current &&
        lastShownRef.current.message === message &&
        lastShownRef.current.type === type &&
        now - lastShownRef.current.timestamp < DEBOUNCE_DUPLICATE_MS
      ) {
        // Reset dismiss timer if duplicate is triggered again
        clearTimer();
        const duration = options.duration ?? (type === 'error' ? 5500 : DEFAULT_DURATION_MS);
        timerRef.current = setTimeout(hideToast, duration);
        return;
      }

      lastShownRef.current = { message, type, timestamp: now };
      clearTimer();

      const item: ToastItem = {
        ...options,
        id: `toast-${now}-${++toastSeqCounter}`,
        type,
        message,
      };

      setToast(item);

      // Start entrance animation
      animOpacity.setValue(0);
      animTranslateY.setValue(35);

      Animated.parallel([
        Animated.timing(animOpacity, {
          toValue: 1,
          duration: 260,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.spring(animTranslateY, {
          toValue: 0,
          friction: 8,
          tension: 60,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();

      const duration = options.duration ?? (type === 'error' ? 5500 : DEFAULT_DURATION_MS);
      timerRef.current = setTimeout(hideToast, duration);
    },
    [animOpacity, animTranslateY, clearTimer, hideToast]
  );

  const showError = useCallback(
    (message: string, title?: string, options?: Partial<ToastOptions>) => {
      showToast({ message, title: title || 'Error', type: 'error', ...options });
    },
    [showToast]
  );

  const showWarning = useCallback(
    (message: string, title?: string, options?: Partial<ToastOptions>) => {
      showToast({ message, title: title || 'Notice', type: 'warning', ...options });
    },
    [showToast]
  );

  const showSuccess = useCallback(
    (message: string, title?: string, options?: Partial<ToastOptions>) => {
      showToast({ message, title: title || 'Success', type: 'success', ...options });
    },
    [showToast]
  );

  const showInfo = useCallback(
    (message: string, title?: string, options?: Partial<ToastOptions>) => {
      showToast({ message, title: title || 'Information', type: 'info', ...options });
    },
    [showToast]
  );

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer]);

  // Variant styling helpers
  const getVariantStyles = (type: ToastType) => {
    switch (type) {
      case 'error':
        return {
          backgroundColor: '#FFF5F5',
          borderColor: '#FEB2B2',
          iconName: 'alert-circle' as const,
          iconColor: Colors.absentDark,
          titleColor: Colors.absentDark,
          textColor: '#742A2A',
        };
      case 'warning':
        return {
          backgroundColor: '#FFFBEB',
          borderColor: '#FDE68A',
          iconName: 'warning' as const,
          iconColor: '#D97706',
          titleColor: '#B45309',
          textColor: '#78350F',
        };
      case 'success':
        return {
          backgroundColor: '#F0FDF4',
          borderColor: '#BBF7D0',
          iconName: 'checkmark-circle' as const,
          iconColor: Colors.presentDark,
          titleColor: Colors.presentDark,
          textColor: '#14532D',
        };
      case 'info':
      default:
        return {
          backgroundColor: '#EFF6FF',
          borderColor: '#BFDBFE',
          iconName: 'information-circle' as const,
          iconColor: Colors.primaryLight,
          titleColor: Colors.primary,
          textColor: '#1E3A8A',
        };
    }
  };

  const currentVariant = toast ? getVariantStyles(toast.type) : null;
  const { width } = useWindowDimensions();

  // Responsive Layout:
  // Desktop Web (width > 768px): Position toast aside in the bottom-right corner, clear of centered cards.
  // Mobile (width <= 768px): Position toast centered at the bottom, respecting safe-area insets.
  const isDesktopWeb = width > 768;
  const bottomInset = isDesktopWeb ? 28 : Math.max(insets.bottom, 14) + 12;

  return (
    <ToastContext.Provider
      value={{
        showToast,
        showError,
        showWarning,
        showSuccess,
        showInfo,
        hideToast,
      }}
    >
      {children}
      {toast && currentVariant && (
        <View
          style={[
            styles.overlayContainer,
            {
              pointerEvents: 'box-none' as any,
              bottom: bottomInset,
              alignItems: isDesktopWeb ? 'flex-end' : 'center',
              paddingRight: isDesktopWeb ? 28 : 16,
              paddingLeft: isDesktopWeb ? 28 : 16,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.toastCard,
              {
                width: isDesktopWeb ? 390 : Math.min(width - 32, 440),
                backgroundColor: currentVariant.backgroundColor,
                borderColor: currentVariant.borderColor,
                opacity: animOpacity,
                transform: [{ translateY: animTranslateY }],
              },
            ]}
          >
            <View style={styles.contentRow}>
              <View style={styles.iconContainer}>
                <Ionicons
                  name={currentVariant.iconName}
                  size={22}
                  color={currentVariant.iconColor}
                />
              </View>
              <View style={styles.textContainer}>
                {toast.title ? (
                  <Text style={[styles.title, { color: currentVariant.titleColor }]}>
                    {toast.title}
                  </Text>
                ) : null}
                <Text style={[styles.message, { color: currentVariant.textColor }]}>
                  {toast.message}
                </Text>
              </View>
              {toast.actionLabel && toast.onAction ? (
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => {
                    toast.onAction?.();
                    hideToast();
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.actionText, { color: currentVariant.titleColor }]}>
                    {toast.actionLabel}
                  </Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={hideToast}
                hitSlop={{ top: 12, right: 12, bottom: 12, left: 12 }}
                accessibilityLabel="Dismiss notification"
              >
                <Ionicons name="close" size={18} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

const styles = StyleSheet.create({
  overlayContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 99999,
    elevation: 99999,
  },
  toastCard: {
    borderRadius: 12,
    borderWidth: 1.2,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 8,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  message: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '500',
  },
  actionBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 2,
    marginLeft: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
