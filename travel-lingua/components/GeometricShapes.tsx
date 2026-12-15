import React from 'react';
import {
  Platform,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { TravelTheme } from '../constants/TravelTheme';

const T = TravelTheme.colors;

/**
 * Pure White (#FFFFFF) Playful Geometric artboard with subtle architectural dot-grid.
 * No sloppy random blobs floating over text—clean grid discipline!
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
 * Tactile die-cut pill badge with 2px Slate stroke and crisp 2px hard shadow.
 */
export function StickerBadge({
  label,
  bg = T.yellow,
  textColor = T.slate,
  tilt = 0,
  icon,
  style,
}: StickerBadgeProps) {
  const isDark = bg === T.violet || bg === T.slate;
  const resolvedColor = isDark ? '#FFFFFF' : textColor;

  return (
    <View
      style={[
        styles.sticker,
        {
          backgroundColor: bg,
          transform: tilt ? [{ rotate: `${tilt}deg` }] : [],
        },
        style,
      ]}
    >
      {icon}
      <Text style={[styles.stickerText, { color: resolvedColor }]}>{label}</Text>
    </View>
  );
}

/**
 * Bespoke Bauhaus / Memphis SVG vector artwork clusters for Hero posters & auth headers.
 * Designed with intentional geometric composition ("Stable grid, wild decoration").
 */
export function GeoDecorator({
  variant = 'hero',
}: {
  variant?: 'hero' | 'learn' | 'auth' | 'card';
}) {
  if (variant === 'auth') {
    return (
      <View pointerEvents="none" style={styles.authSvgWrap}>
        <Svg width={220} height={64} viewBox="0 0 220 64">
          {/* Left Sunny Yellow Starburst / 4-Point Geometric Star */}
          <Path
            d="M24 8 L28 20 L40 24 L28 28 L24 40 L20 28 L8 24 L20 20 Z"
            fill={T.yellow}
            stroke={T.slate}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          {/* Right Mint Bauhaus Half-Arch */}
          <Path
            d="M184 14 A16 16 0 0 1 216 14 Z"
            fill={T.mint}
            stroke={T.slate}
            strokeWidth={2}
          />
          {/* Small Pink Geometric Dot */}
          <Circle
            cx={176}
            cy={42}
            r={6}
            fill={T.pink}
            stroke={T.slate}
            strokeWidth={2}
          />
        </Svg>
      </View>
    );
  }

  if (variant === 'learn') {
    return (
      <View pointerEvents="none" style={styles.heroSvgCorner}>
        <Svg width={136} height={136} viewBox="0 0 136 136">
          {/* Quarter Sun Circle in Top-Right */}
          <Circle
            cx={118}
            cy={18}
            r={44}
            fill={T.yellow}
            stroke={T.slate}
            strokeWidth={2}
          />
          {/* Mint Bauhaus Pill */}
          <Rect
            x={72}
            y={74}
            width={46}
            height={20}
            rx={10}
            transform="rotate(-18 95 84)"
            fill={T.mint}
            stroke={T.slate}
            strokeWidth={2}
          />
          {/* Crisp 4-Point Star */}
          <Path
            d="M56 26 L59 34 L67 37 L59 40 L56 48 L53 40 L45 37 L53 34 Z"
            fill={T.pink}
            stroke={T.slate}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </Svg>
      </View>
    );
  }

  if (variant === 'card') {
    return (
      <View pointerEvents="none" style={styles.cardMiniSvg}>
        <Svg width={44} height={24} viewBox="0 0 44 24">
          <Circle cx={12} cy={12} r={6} fill={T.yellow} stroke={T.slate} strokeWidth={1.8} />
          <Polygon
            points="32,5 39,18 25,18"
            fill={T.mint}
            stroke={T.slate}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
        </Svg>
      </View>
    );
  }

  // Default 'hero' Bauhaus Travel Stamp Composition
  return (
    <View pointerEvents="none" style={styles.heroSvgCorner}>
      <Svg width={148} height={148} viewBox="0 0 148 148">
        {/* Large Sunny Yellow Circle */}
        <Circle
          cx={124}
          cy={24}
          r={48}
          fill={T.yellow}
          stroke={T.slate}
          strokeWidth={2}
        />
        {/* Concentric Inner Pink Dot */}
        <Circle
          cx={122}
          cy={26}
          r={18}
          fill={T.pink}
          stroke={T.slate}
          strokeWidth={2}
        />
        {/* Mint Rotated Diamond */}
        <Rect
          x={86}
          y={82}
          width={24}
          height={24}
          rx={6}
          transform="rotate(24 98 94)"
          fill={T.mint}
          stroke={T.slate}
          strokeWidth={2}
        />
        {/* Crisp White 4-point Star */}
        <Path
          d="M58 32 L61 40 L69 43 L61 46 L58 54 L55 46 L47 43 L55 40 Z"
          fill="#FFFFFF"
          stroke={T.slate}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

/**
 * Distinct Geometric Shape Tile (Circle, Rounded Square, Diamond-Tilt, Arch)
 * so unit icons and tool icons feel crafted like geometric building blocks.
 */
export function GeometricBadgeTile({
  index = 0,
  size = 48,
  children,
}: {
  index?: number;
  size?: number;
  children: React.ReactNode;
}) {
  const palette = [T.yellow, T.mint, T.pink, T.violetSoft];
  const bg = palette[index % palette.length];
  const shapeIndex = index % 4;

  const radius =
    shapeIndex === 0
      ? size / 2 // Circle
      : shapeIndex === 1
      ? 14 // Crisp Squircle
      : shapeIndex === 2
      ? 16 // Tilted Geometric Tile
      : 18; // Arch-Pill

  const tilt = shapeIndex === 2 ? '-4deg' : '0deg';

  return (
    <View
      style={[
        styles.badgeTileBase,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: bg,
          transform: [{ rotate: tilt }],
        },
      ]}
    >
      <View style={shapeIndex === 2 ? { transform: [{ rotate: '4deg' }] } : undefined}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
    backgroundColor: T.white,
    position: 'relative',
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage: 'radial-gradient(#E2E8F0 1.25px, transparent 1.25px)',
          backgroundSize: '22px 22px',
        } as any)
      : {}),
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
    ...TravelTheme.shadows.popXs,
  },
  stickerText: {
    fontFamily: 'Outfit_800ExtraBold',
    fontSize: 10.5,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  heroSvgCorner: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  authSvgWrap: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
  },
  cardMiniSvg: {
    position: 'absolute',
    top: 14,
    right: 14,
  },
  badgeTileBase: {
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popXs,
  },
});
