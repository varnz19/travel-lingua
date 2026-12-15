import { Platform } from 'react-native';

/**
 * Travel·Lingua — Authentic Playful Geometric Design System
 * Philosophy: "Stable grid, wild decoration."
 * Pure White (#FFFFFF) architectural canvas, crisp 2px Slate-800 (#1E293B) strokes,
 * tactile hard-offset pop shadows (zero blur), pill geometry, bold Outfit display
 * typography, and intentional Bauhaus/confetti color blocking (Violet, Yellow, Mint, Pink).
 */

const createPopShadow = (
  offset: number,
  color: string = '#1E293B',
  elevation: number = 4
) => ({
  shadowColor: color,
  shadowOffset: { width: offset, height: offset },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation,
  ...(Platform.OS === 'web'
    ? {
        boxShadow: `${offset}px ${offset}px 0px 0px ${color}`,
      }
    : {}),
});

export const TravelTheme = {
  colors: {
    // ── Pure White Canvas & Crisp Ink ──────────────────────────────
    cream: '#FFFFFF',
    white: '#FFFFFF',
    slate: '#1E293B',          // Slate 800: 2px geometric borders, shadows & primary ink
    slateSubtle: '#475569',    // Slate 600: calm readable body copy
    slateMuted: '#64748B',     // Slate 500: secondary metadata
    slateSoft: '#F8FAFC',      // Slate 50: clean recessed geometric wells
    slateLine: '#CBD5E1',      // Slate 300: subtle internalhairlines & dashed slots
    borderStrong: '#1E293B',

    // ── Signature Playful Geometric Confetti Accents ───────────────
    violet: '#8B5CF6',         // Electric Violet (Primary Hero & CTAs)
    violetDark: '#6D28D9',
    violetSoft: '#EDE9FE',

    yellow: '#FBBF24',         // Sunny Marigold (Secondary Pop & Highlights)
    yellowDark: '#D97706',
    yellowSoft: '#FEF3C7',

    mint: '#34D399',           // Fresh Mint (Mastery, Progress & Success)
    mintDark: '#059669',
    mintSoft: '#D1FAE5',

    pink: '#F472B6',           // Punchy Rose-Pink (Stickers & Voice Accents)
    pinkDark: '#DB2777',
    pinkSoft: '#FCE7F3',

    sky: '#38BDF8',            // Bauhaus Sky Pop
    skySoft: '#E0F2FE',

    coral: '#FB7185',          // Destructive / Retry Pop Coral
    coralDark: '#E11D48',
    coralSoft: '#FFE4E6',

    // ── Semantic Aliases ───────────────────────────────────────────
    paper: '#FFFFFF',
    background: '#FFFFFF',
    ink: '#1E293B',
    surface: '#FFFFFF',
    surfaceDark: '#1E293B',
    surfaceBorder: '#1E293B',
    cardBg: '#FFFFFF',
    cardBorder: '#1E293B',
    sandLine: '#1E293B',

    postmark: '#8B5CF6',
    primary: '#8B5CF6',
    primaryDark: '#6D28D9',
    primaryLight: '#EDE9FE',
    secondary: '#F472B6',
    secondaryLight: '#FCE7F3',
    accent: '#FBBF24',

    sage: '#34D399',
    success: '#34D399',
    successText: '#065F46',
    successLight: '#D1FAE5',
    warning: '#FBBF24',
    warningLight: '#FEF3C7',
    danger: '#FB7185',
    dangerLight: '#FFE4E6',
    divider: '#E2E8F0',

    textPrimary: '#1E293B',
    textSecondary: '#475569',
    textMuted: '#64748B',
    textLight: '#FFFFFF',

    offlineBadge: '#065F46',
    offlineBadgeBg: '#D1FAE5',
  },

  confetti: [
    { bg: '#FEF3C7', accent: '#FBBF24', badgeBg: '#FBBF24', text: '#1E293B' },
    { bg: '#D1FAE5', accent: '#34D399', badgeBg: '#34D399', text: '#1E293B' },
    { bg: '#FCE7F3', accent: '#F472B6', badgeBg: '#F472B6', text: '#1E293B' },
    { bg: '#EDE9FE', accent: '#8B5CF6', badgeBg: '#8B5CF6', text: '#FFFFFF' },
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
    popXs: createPopShadow(2, '#1E293B', 2),
    popSm: createPopShadow(2.5, '#1E293B', 2),
    popMd: createPopShadow(4, '#1E293B', 4),
    popLg: createPopShadow(5, '#1E293B', 5),
    popViolet: createPopShadow(4, '#8B5CF6', 4),
    popPink: createPopShadow(4, '#F472B6', 4),
    popYellow: createPopShadow(4, '#FBBF24', 4),
    popMint: createPopShadow(4, '#34D399', 4),

    resting: createPopShadow(4, '#1E293B', 4),
    raised: createPopShadow(5, '#1E293B', 5),
    card: createPopShadow(4, '#1E293B', 4),
    button: createPopShadow(3, '#1E293B', 3),
  },
};
