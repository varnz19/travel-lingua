import React from 'react';
import { Tabs } from 'expo-router';
import { Compass, GraduationCap, Languages, User } from 'lucide-react-native';
import { Platform, StyleSheet, TouchableOpacity, View, Text } from 'react-native';
import { TravelTheme } from '../../constants/TravelTheme';
import { HapticsManager } from '../../utils/HapticsManager';
import { useDeviceMedia } from '../../utils/deviceMedia';

const T = TravelTheme.colors;

const PRIMARY_TABS = [
  {
    name: 'index',
    label: 'Home',
    accentBg: T.yellow,
    lightIcon: false,
    icon: (props: any) => <Compass {...props} />,
  },
  {
    name: 'survival',
    label: 'Learn',
    accentBg: T.mint,
    lightIcon: false,
    icon: (props: any) => <GraduationCap {...props} />,
  },
  {
    name: 'practice',
    label: 'Translate',
    accentBg: T.violet,
    lightIcon: true,
    icon: (props: any) => <Languages {...props} />,
  },
  {
    name: 'profile',
    label: 'Profile',
    accentBg: T.pink,
    lightIcon: false,
    icon: (props: any) => <User {...props} />,
  },
];

function PlayfulGeometricDock({ state, navigation }: any) {
  const currentRouteName = state.routes[state.index]?.name;
  const deviceMedia = useDeviceMedia();

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <View
        style={[
          styles.bar,
          {
            maxWidth: deviceMedia.tabBarMaxWidth,
          },
        ]}
      >
        {PRIMARY_TABS.map((tab) => {
          const isFocused = currentRouteName === tab.name;
          const iconColor = isFocused
            ? tab.lightIcon
              ? '#FFFFFF'
              : T.slate
            : T.slateMuted;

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
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
            >
              <View
                style={[
                  styles.iconPill,
                  isFocused && [
                    styles.iconPillActive,
                    { backgroundColor: tab.accentBg },
                  ],
                ]}
              >
                {tab.icon({
                  size: 19,
                  color: iconColor,
                  strokeWidth: isFocused ? 2.5 : 2.1,
                })}
              </View>
              <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <PlayfulGeometricDock {...props} />}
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
  wrapper: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 20 : 14,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    flexDirection: 'row',
    backgroundColor: T.white,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 10,
    justifyContent: 'space-around',
    alignItems: 'center',
    borderColor: T.slate,
    borderWidth: 2,
    ...TravelTheme.shadows.popMd,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconPill: {
    width: 46,
    height: 33,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  iconPillActive: {
    borderColor: T.slate,
    ...TravelTheme.shadows.popXs,
  },
  tabLabel: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
  },
  tabLabelActive: {
    color: T.slate,
    fontFamily: 'Outfit_800ExtraBold',
  },
});
