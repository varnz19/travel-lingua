import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { View, Platform, StyleSheet } from 'react-native';
import { ProfileProvider } from '../context/ProfileContext';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import {
  Spectral_400Regular,
  Spectral_600SemiBold,
  Spectral_700Bold,
  Spectral_800ExtraBold,
} from '@expo-google-fonts/spectral';
import {
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
} from '@expo-google-fonts/outfit';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { TravelTheme } from '../constants/TravelTheme';

SplashScreen.preventAutoHideAsync();

const T = TravelTheme.colors;

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Spectral_400Regular,
    Spectral_600SemiBold,
    Spectral_700Bold,
    Spectral_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ProfileProvider>
      <View style={styles.root}>
        {Platform.OS === 'web' && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <View style={styles.webCircleViolet} />
            <View style={styles.webDiamondYellow} />
            <View style={styles.webPillPink} />
            <View style={styles.webCircleMint} />
          </View>
        )}
        <View style={styles.mobileFrame}>
          <Stack screenOptions={{ headerShown: false }} />
        </View>
      </View>
    </ProfileProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: T.cream,
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage: 'radial-gradient(#CBD5E1 1.5px, transparent 1.5px)',
          backgroundSize: '24px 24px',
          paddingVertical: 12,
        } as any)
      : {}),
  },
  mobileFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: T.cream,
    ...Platform.select({
      web: {
        borderRadius: 28,
        borderWidth: 2.5,
        borderColor: T.slate,
        boxShadow: '8px 8px 0px 0px #1E293B' as any,
        height: '100%' as any,
        overflow: 'hidden',
      },
    }),
  },
  webCircleViolet: {
    position: 'absolute',
    top: 48,
    left: '8%',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: T.violetSoft,
    borderWidth: 2.5,
    borderColor: T.slate,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px 0px #1E293B' } as any) : {}),
  },
  webDiamondYellow: {
    position: 'absolute',
    bottom: 84,
    left: '12%',
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: T.yellow,
    borderWidth: 2.5,
    borderColor: T.slate,
    transform: [{ rotate: '20deg' }],
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px 0px #1E293B' } as any) : {}),
  },
  webPillPink: {
    position: 'absolute',
    top: 110,
    right: '9%',
    width: 110,
    height: 44,
    borderRadius: 999,
    backgroundColor: T.pink,
    borderWidth: 2.5,
    borderColor: T.slate,
    transform: [{ rotate: '-14deg' }],
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px 0px #1E293B' } as any) : {}),
  },
  webCircleMint: {
    position: 'absolute',
    bottom: 64,
    right: '10%',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: T.mint,
    borderWidth: 2.5,
    borderColor: T.slate,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px 0px #1E293B' } as any) : {}),
  },
});
