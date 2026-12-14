import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1E293B',
    background: '#FFFDF5',
    tint: '#8B5CF6',
    icon: '#475569',
    tabIconDefault: '#64748B',
    tabIconSelected: '#8B5CF6',
  },
  dark: {
    text: '#FFFDF5',
    background: '#1E293B',
    tint: '#FBBF24',
    icon: '#CBD5E1',
    tabIconDefault: '#94A3B8',
    tabIconSelected: '#FBBF24',
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'PlusJakartaSans_500Medium',
    serif: 'Outfit_700Bold',
    rounded: 'Outfit_700Bold',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'PlusJakartaSans_500Medium',
    serif: 'Outfit_700Bold',
    rounded: 'Outfit_700Bold',
    mono: 'monospace',
  },
  web: {
    sans: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
    serif: "'Outfit', system-ui, sans-serif",
    rounded: "'Outfit', system-ui, sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
});
