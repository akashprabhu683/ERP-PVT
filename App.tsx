import React from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { AttendanceProvider } from './src/context/AttendanceContext';
import { Colors } from './src/theme/colors';
import { HomeScreen } from './src/screens/HomeScreen';
import { AttendanceScreen } from './src/screens/AttendanceScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { UpdateBanner } from './src/components/update/UpdateBanner';
import { AuthNavigator } from './src/navigation/AuthNavigator';
import { RoleIdentityBar } from './src/components/common/RoleIdentityBar';

const Tab = createBottomTabNavigator();

const MainAppContent: React.FC = () => {
  const { currentUser } = useAuth();

  // If not logged in or membership is pending/rejected, present AuthNavigator
  if (!currentUser || currentUser.membershipStatus !== 'APPROVED') {
    return <AuthNavigator onAuthenticated={() => {}} />;
  }

  // Approved authenticated session
  return (
    <View style={styles.mainContainer}>
      <RoleIdentityBar />
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: Colors.primary,
            tabBarInactiveTintColor: Colors.textMuted,
            tabBarStyle: styles.tabBar,
            tabBarLabelStyle: styles.tabBarLabel,
            tabBarIcon: ({ focused, color }) => {
              let iconName: any = 'home';
              if (route.name === 'Home') {
                iconName = focused ? 'home' : 'home-outline';
              } else if (route.name === 'Attendance') {
                iconName = focused ? 'checkbox' : 'checkbox-outline';
              } else if (route.name === 'History') {
                iconName = focused ? 'time' : 'time-outline';
              } else if (route.name === 'Profile') {
                iconName = focused ? 'person' : 'person-outline';
              }
              return <Ionicons name={iconName} size={22} color={color} />;
            },
          })}
        >
          <Tab.Screen name="Home">
            {(props) => (
              <HomeScreen
                onNavigateToAttendance={() => props.navigation.navigate('Attendance')}
              />
            )}
          </Tab.Screen>
          <Tab.Screen name="Attendance">
            {(props) => (
              <AttendanceScreen
                onSessionSubmitted={() => props.navigation.navigate('Home')}
              />
            )}
          </Tab.Screen>
          <Tab.Screen name="History" component={HistoryScreen} />
          <Tab.Screen name="Profile" component={ProfileScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </View>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AttendanceProvider>
          <SafeAreaView style={styles.safeArea} edges={['top']}>
            <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />
            <UpdateBanner />
            <MainAppContent />
          </SafeAreaView>
        </AttendanceProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  mainContainer: {
    flex: 1,
  },
  tabBar: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    height: 64,
    paddingBottom: 8,
    paddingTop: 8,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 8,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
});
