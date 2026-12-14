import { Platform } from 'react-native';

/**
 * Playful Geometric Design System for Travel-Lingua
 * Philosophy: "Stable grid, wild decoration." — Tactile optimism, warm cream canvas,
 * chunky 2px Slate-800 borders, hard offset pop shadows, confetti accents,
 * pill buttons, and Outfit + Plus Jakarta Sans geometric typography.
 */

const createPopShadow = (offsetX: number, offsetY: number, color: string = '#1E293B', elevation: number = 4) => ({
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
    // ── Core Playful Geometric Palette ─────────────────────────────
    cream: '#FFFDF5',          // Warm Cream primary canvas
    white: '#FFFFFF',          // Crisp white card surface
    slate: '#1E293B',          // Slate 800: Primary text, 2px chunky borders & hard shadows
    slateMuted: '#64748B',     // Slate 500: Secondary copy & muted labels
    slateSubtle: '#475569',    // Slate 600: Mid-contrast body text
    slateSoft: '#F1F5F9',      // Slate 100: Muted inner box surface
    slateLine: '#CBD5E1',      // Slate 300: Subtle internal dividers

    // ── Confetti Accent Tokens ─────────────────────────────────────
    violet: '#8B5CF6',         // Primary Accent (Electric Violet)
    violetDark: '#7C3AED',     // Active / Pressed Violet
    violetSoft: '#EDE9FE',     // Soft Violet Pastel Bento Tint

    pink: '#F472B6',           // Secondary Accent (Hot Pink)
    pinkDark: '#EC4899',
    pinkSoft: '#FCE7F3',       // Soft Pink Pastel Bento Tint

    yellow: '#FBBF24',         // Tertiary Accent (Sunny Yellow)
    yellowDark: '#F59E0B',
    yellowSoft: '#FEF3C7',     // Soft Yellow Pastel Bento Tint

    mint: '#34D399',           // Quaternary Accent (Fresh Mint / Emerald)
    mintDark: '#059669',
    mintSoft: '#D1FAE5',       // Soft Mint Pastel Bento Tint

    sky: '#38BDF8',            // Bonus Geometric Accent (Sky Pop)
    skySoft: '#E0F2FE',

    coral: '#FB7185',          // Alert / Destructive Pop Coral
    coralSoft: '#FFE4E6',

    // ── Semantic & Backward-Compatible Aliases ─────────────────────
    paper: '#FFFDF5',          // Warm Cream background
    background: '#FFFDF5',
    ink: '#1E293B',            // Slate 800
    surface: '#FFFFFF',        // Crisp card background
    surfaceDark: '#1E293B',
    surfaceBorder: '#1E293B',  // Chunky border color
    cardBg: '#FFFFFF',
    cardBorder: '#1E293B',
    sandLine: '#1E293B',       // Upgraded to crisp geometric border

    postmark: '#8B5CF6',       // Hero CTA Violet
    primary: '#8B5CF6',
    primaryDark: '#7C3AED',
    primaryLight: '#EDE9FE',
    secondary: '#F472B6',
    secondaryLight: '#FCE7F3',
    accent: '#FBBF24',

    sage: '#34D399',
    success: '#34D399',
    successText: '#065F46',
    successLight: '#D1FAE5',
    warning: '#F59E0B',
    warningLight: '#FEF3C7',
    danger: '#F43F5E',
    dangerLight: '#FFE4E6',
    divider: '#E2E8F0',

    textPrimary: '#1E293B',
    textSecondary: '#475569',
    textMuted: '#64748B',
    textLight: '#FFFDF5',

    offlineBadge: '#065F46',
    offlineBadgeBg: '#D1FAE5',
  },

  confetti: [
    { bg: '#EDE9FE', accent: '#8B5CF6', badgeBg: '#8B5CF6', text: '#1E293B' },
    { bg: '#FCE7F3', accent: '#F472B6', badgeBg: '#F472B6', text: '#1E293B' },
    { bg: '#FEF3C7', accent: '#FBBF24', badgeBg: '#FBBF24', text: '#1E293B' },
    { bg: '#D1FAE5', accent: '#34D399', badgeBg: '#34D399', text: '#1E293B' },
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
    thick: 2,
    heavy: 2.5,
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

  shadows: {
    popSm: createPopShadow(2, 2, '#1E293B', 2),
    popMd: createPopShadow(4, 4, '#1E293B', 4),
    popLg: createPopShadow(6, 6, '#1E293B', 6),
    popViolet: createPopShadow(5, 5, '#8B5CF6', 5),
    popPink: createPopShadow(5, 5, '#F472B6', 5),
    popYellow: createPopShadow(5, 5, '#FBBF24', 5),
    popMint: createPopShadow(5, 5, '#34D399', 5),

    // Standard aliases used across screens
    resting: createPopShadow(4, 4, '#1E293B', 4),
    raised: createPopShadow(6, 6, '#1E293B', 6),
    card: createPopShadow(4, 4, '#1E293B', 4),
    button: createPopShadow(3, 3, '#1E293B', 3),
  },
};
