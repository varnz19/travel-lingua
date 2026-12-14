import React from 'react';
import { View, Text, StyleSheet, Platform, ViewStyle, StyleProp } from 'react-native';
import { TravelTheme } from '../constants/TravelTheme';

const T = TravelTheme.colors;

export function GeometricCanvas({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.canvas, style]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.topRightCircle} />
        <View style={styles.topLeftDiamond} />
        <View style={styles.midRightPill} />
        <View style={styles.bottomLeftHalf} />
      </View>
      {children}
    </View>
  );
}

interface StickerBadgeProps {
  label: string;
  bg?: string;
  textColor?: string;
  tilt?: number;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function StickerBadge({
  label,
  bg = T.yellow,
  textColor = T.slate,
  tilt = -2,
  icon,
  style,
}: StickerBadgeProps) {
  return (
    <View
      style={[
        styles.sticker,
        {
          backgroundColor: bg,
          transform: [{ rotate: `${tilt}deg` }],
        },
        style,
      ]}
    >
      {icon}
      <Text style={[styles.stickerText, { color: textColor }]}>{label}</Text>
    </View>
  );
}

export function GeoDecorator({ variant = 'hero' }: { variant?: 'hero' | 'auth' | 'card' }) {
  if (variant === 'auth') {
    return (
      <View pointerEvents="none" style={styles.authGeoWrap}>
        <View style={[styles.geoShapeCircle, { backgroundColor: T.yellow, top: -6, left: 18 }]} />
        <View style={[styles.geoShapeDiamond, { backgroundColor: T.pink, top: 8, right: 22 }]} />
        <View style={[styles.geoShapePill, { backgroundColor: T.mint, bottom: -4, right: 44 }]} />
      </View>
    );
  }

  if (variant === 'card') {
    return (
      <View pointerEvents="none" style={styles.cardGeoWrap}>
        <View style={[styles.geoSmallCircle, { backgroundColor: T.yellow }]} />
        <View style={[styles.geoSmallSquare, { backgroundColor: T.pink }]} />
      </View>
    );
  }

  return (
    <View pointerEvents="none" style={styles.heroGeoWrap}>
      <View style={styles.heroBigCircle} />
      <View style={styles.heroDiamond} />
      <View style={styles.heroMintDot} />
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
    backgroundColor: T.cream,
    position: 'relative',
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage: 'radial-gradient(#CBD5E1 1.35px, transparent 1.35px)',
          backgroundSize: '22px 22px',
        } as any)
      : {}),
  },
  topRightCircle: {
    position: 'absolute',
    top: -36,
    right: -28,
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: T.yellowSoft,
    borderWidth: 2,
    borderColor: T.slate,
    opacity: 0.65,
  },
  topLeftDiamond: {
    position: 'absolute',
    top: 90,
    left: -18,
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: T.pinkSoft,
    borderWidth: 2,
    borderColor: T.slate,
    transform: [{ rotate: '22deg' }],
    opacity: 0.6,
  },
  midRightPill: {
    position: 'absolute',
    top: '46%',
    right: -20,
    width: 48,
    height: 22,
    borderRadius: 999,
    backgroundColor: T.mintSoft,
    borderWidth: 2,
    borderColor: T.slate,
    transform: [{ rotate: '-18deg' }],
    opacity: 0.65,
  },
  bottomLeftHalf: {
    position: 'absolute',
    bottom: 110,
    left: -26,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: T.violetSoft,
    borderWidth: 2,
    borderColor: T.slate,
    opacity: 0.6,
  },
  sticker: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 5,
    ...TravelTheme.shadows.popSm,
  },
  stickerText: {
    fontFamily: 'Outfit_800ExtraBold',
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  authGeoWrap: {
    ...StyleSheet.absoluteFillObject,
  },
  geoShapeCircle: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: T.slate,
  },
  geoShapeDiamond: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: T.slate,
    transform: [{ rotate: '45deg' }],
  },
  geoShapePill: {
    position: 'absolute',
    width: 28,
    height: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    transform: [{ rotate: '-12deg' }],
  },
  cardGeoWrap: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 6,
  },
  geoSmallCircle: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  geoSmallSquare: {
    width: 10,
    height: 10,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: T.slate,
    transform: [{ rotate: '20deg' }],
  },
  heroGeoWrap: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  heroBigCircle: {
    position: 'absolute',
    right: -28,
    top: -28,
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
  },
  heroDiamond: {
    position: 'absolute',
    right: 76,
    bottom: 54,
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: T.pink,
    borderWidth: 2,
    borderColor: T.slate,
    transform: [{ rotate: '28deg' }],
  },
  heroMintDot: {
    position: 'absolute',
    right: 22,
    bottom: 66,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: T.mint,
    borderWidth: 2,
    borderColor: T.slate,
  },
});
