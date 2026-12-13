import { Platform } from 'react-native';

/**
 * Playful Geometric Mobile App Design System — Travel-Lingua
 * Clean White & Cream-White mobile canvas, native app proportions,
 * crisp geometric shapes (pills, circles, rounded cards), tactile mobile button depth,
 * and Outfit + Plus Jakarta Sans typography.
 */

const createTactileShadow = (
  offsetX: number,
  offsetY: number,
  color: string = '#1E293B',
  elevation: number = 3
) => ({
  shadowColor: color,
  shadowOffset: { width: offsetX, height: offsetY },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation,
  ...(Platform.OS === 'web'
    ? {
        boxShadow: `${offsetX}px ${offsetY}px 0px 0px ${color}`,
      }
    : {}),
});

export const TravelTheme = {
  colors: {
    // ── Clean White & Cream-White Mobile Surfaces ──────────────────
    cream: '#FFFDF8',          // Clean Cream-White primary app background
    creamWell: '#F7F4EC',      // Soft warm cream-white for inputs & secondary wells
    creamBorder: '#E6E1D6',    // Subtle warm divider line
    white: '#FFFFFF',          // Pure crisp white card surface

    slate: '#1E293B',          // Slate 800: Primary text & crisp geometric borders
    slateMuted: '#64748B',     // Slate 500: Muted labels & placeholders
    slateSubtle: '#475569',    // Slate 600: Secondary copy
    slateSoft: '#F7F4EC',      // Warm cream-white recessed fill (replaces cold web gray)
    slateLine: '#E2DDD2',      // Soft warm divider

    // ── Playful Geometric Accent Palette ───────────────────────────
    violet: '#8B5CF6',         // Primary App Accent
    violetDark: '#7C3AED',
    violetSoft: '#F3EFFE',     // Whisper-light violet tint for icon shapes

    pink: '#F472B6',           // Secondary Geometric Accent
    pinkDark: '#EC4899',
    pinkSoft: '#FDF2F8',

    yellow: '#FBBF24',         // Sunny Geometric Accent
    yellowDark: '#D97706',
    yellowSoft: '#FEF9E7',

    mint: '#34D399',           // Fresh Mint Accent
    mintDark: '#059669',
    mintSoft: '#ECFDF5',

    sky: '#38BDF8',
    skySoft: '#F0F9FF',

    coral: '#FB7185',
    coralSoft: '#FFF1F2',

    // ── Semantic Aliases ───────────────────────────────────────────
    paper: '#FFFDF8',
    background: '#FFFDF8',
    ink: '#1E293B',
    surface: '#FFFFFF',
    surfaceDark: '#1E293B',
    surfaceBorder: '#1E293B',
    cardBg: '#FFFFFF',
    cardBorder: '#1E293B',
    sandLine: '#1E293B',

    postmark: '#8B5CF6',
    primary: '#8B5CF6',
    primaryDark: '#7C3AED',
    primaryLight: '#F3EFFE',
    secondary: '#F472B6',
    secondaryLight: '#FDF2F8',
    accent: '#FBBF24',

    sage: '#34D399',
    success: '#34D399',
    successText: '#065F46',
    successLight: '#ECFDF5',
    warning: '#F59E0B',
    warningLight: '#FEF9E7',
    danger: '#F43F5E',
    dangerLight: '#FFF1F2',
    divider: '#EAE5DA',

    textPrimary: '#1E293B',
    textSecondary: '#475569',
    textMuted: '#64748B',
    textLight: '#FFFDF8',

    offlineBadge: '#065F46',
    offlineBadgeBg: '#ECFDF5',
  },

  confetti: [
    { bg: '#F3EFFE', accent: '#8B5CF6', badgeBg: '#8B5CF6', text: '#1E293B' },
    { bg: '#FDF2F8', accent: '#F472B6', badgeBg: '#F472B6', text: '#1E293B' },
    { bg: '#FEF9E7', accent: '#FBBF24', badgeBg: '#FBBF24', text: '#1E293B' },
    { bg: '#ECFDF5', accent: '#34D399', badgeBg: '#34D399', text: '#1E293B' },
  ],

  typography: {
    displayFont: 'Outfit_700Bold',
    displayFontSemiBold: 'Outfit_600SemiBold',
    displayFontRegular: 'Outfit_500Medium',
    displayFontExtraBold: 'Outfit_800ExtraBold',
    bodyFont: 'PlusJakartaSans_400Regular',
    bodyFontMedium: 'PlusJakartaSans_500Medium',
    bodyFontSemiBold: 'PlusJakartaSans_600SemiBold',
    bodyFontBold: 'PlusJakartaSans_700Bold',
    bodyFontExtraBold: 'PlusJakartaSans_800ExtraBold',
  },

  radii: {
    sm: 12,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 28,
    pill: 999,
  },

  borders: {
    thick: 1.5,
    heavy: 2,
    color: '#1E293B',
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    xxxl: 48,
  },

  // Mobile-proportioned tactile geometric shadows (subtle 2-3px depth, never bulky web shadows)
  shadows: {
    popSm: createTactileShadow(0, 2, '#1E293B', 2),
    popMd: createTactileShadow(2, 3, '#1E293B', 3),
    popLg: createTactileShadow(3, 4, '#1E293B', 4),
    resting: createTactileShadow(2, 3, '#1E293B', 3),
    raised: createTactileShadow(3, 4, '#1E293B', 4),
    card: createTactileShadow(2, 3, '#1E293B', 3),
    button: createTactileShadow(0, 3, '#1E293B', 3),
  },
};
