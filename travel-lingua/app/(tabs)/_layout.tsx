import React from 'react';
import { Tabs } from 'expo-router';
import { Home, BookOpen, Languages, User } from 'lucide-react-native';
import { Platform, StyleSheet, TouchableOpacity, View, Text } from 'react-native';
import { TravelTheme } from '../../constants/TravelTheme';
import { HapticsManager } from '../../utils/HapticsManager';

const T = TravelTheme.colors;

const PRIMARY_TABS = [
  {
    name: 'index',
    label: 'Home',
    pillBg: T.violetSoft,
    activeColor: T.violetDark,
    icon: (props: any) => <Home {...props} />,
  },
  {
    name: 'survival',
    label: 'Learn',
    pillBg: T.mintSoft,
    activeColor: T.mintDark,
    icon: (props: any) => <BookOpen {...props} />,
  },
  {
    name: 'practice',
    label: 'Translate',
    pillBg: T.yellowSoft,
    activeColor: T.slate,
    icon: (props: any) => <Languages {...props} />,
  },
  {
    name: 'profile',
    label: 'Profile',
    pillBg: T.pinkSoft,
    activeColor: T.pinkDark,
    icon: (props: any) => <User {...props} />,
  },
];

function MobileGeometricTabBar({ state, navigation }: any) {
  const currentRouteName = state.routes[state.index]?.name;

  return (
    <View style={styles.bar}>
      {PRIMARY_TABS.map((tab) => {
        const isFocused = currentRouteName === tab.name;
        const iconColor = isFocused ? T.slate : T.slateMuted;

        const onPress = () => {
          HapticsManager.light();
          if (!isFocused) {
            navigation.navigate(tab.name);
          }
        };

        return (
          <TouchableOpacity
            key={tab.name}
            onPress={onPress}
            style={styles.tab}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
          >
            <View
              style={[
                styles.iconPill,
                isFocused && [
                  styles.iconPillActive,
                  { backgroundColor: tab.pillBg },
                ],
              ]}
            >
              {tab.icon({
                size: 20,
                color: iconColor,
                strokeWidth: isFocused ? 2.5 : 2,
              })}
            </View>
            <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <MobileGeometricTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="survival" options={{ title: 'Learn' }} />
      <Tabs.Screen name="practice" options={{ title: 'Translate' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      <Tabs.Screen name="simulate" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: T.white,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 22 : 10,
    paddingHorizontal: 10,
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1.5,
    borderTopColor: T.slate,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconPill: {
    width: 48,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  iconPillActive: {
    borderColor: T.slate,
  },
  tabLabel: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
  },
  tabLabelActive: {
    color: T.slate,
    fontFamily: 'Outfit_700Bold',
  },
});
