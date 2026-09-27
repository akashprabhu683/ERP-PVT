import React, { ReactNode } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ViewStyle,
} from 'react-native';
import { Colors } from '../../theme/colors';

interface PageContainerProps {
  children: ReactNode;
  scrollable?: boolean;
  maxWidth?: number;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
}

export const PageContainer: React.FC<PageContainerProps> = ({
  children,
  scrollable = true,
  maxWidth = 560,
  style,
  contentContainerStyle,
}) => {
  const content = (
    <View style={[styles.innerWrapper, { maxWidth }]}>
      {children}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.outerContainer, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {scrollable ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      ) : (
        <View style={[styles.scrollContent, contentContainerStyle]}>{content}</View>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    width: '100%',
  },
  scroll: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  innerWrapper: {
    width: '100%',
  },
});
