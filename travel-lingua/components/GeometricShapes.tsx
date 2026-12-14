import React from 'react';
import { View, Text, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { TravelTheme } from '../constants/TravelTheme';

const T = TravelTheme.colors;

/**
 * Clean Cream-White Mobile Screen Container:
 * Pure calm cream-white (#FFFDF8) native app canvas — no web dot-grids or distracting edge clutter.
 */
export function GeometricCanvas({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.canvas, style]}>{children}</View>;
}

interface StickerBadgeProps {
  label: string;
  bg?: string;
  textColor?: string;
  tilt?: number;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Clean Mobile Geometric Pill Tag (aligned cleanly to the horizontal app grid — 0deg).
 */
export function StickerBadge({
  label,
  bg = T.creamWell,
  textColor = T.slate,
  icon,
  style,
}: StickerBadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      {icon}
      <Text style={[styles.badgeText, { color: textColor }]}>{label}</Text>
    </View>
  );
}

/**
 * Contained geometric shape accents used strictly inside Hero Cards for subtle playful depth.
 */
export function GeoDecorator({ variant = 'hero' }: { variant?: 'hero' | 'auth' | 'card' }) {
  if (variant !== 'hero') {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.heroGeoWrap}>
      <View style={styles.heroCircle} />
      <View style={styles.heroDiamond} />
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
    backgroundColor: T.cream,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 5,
  },
  badgeText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 10,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  heroGeoWrap: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  heroCircle: {
    position: 'absolute',
    right: -24,
    top: -24,
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: T.yellowSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  heroDiamond: {
    position: 'absolute',
    right: 64,
    top: 18,
    width: 18,
    height: 18,
    borderRadius: 5,
    backgroundColor: T.mintSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    transform: [{ rotate: '45deg' }],
  },
});
