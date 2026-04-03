const lightColors = {
  primary: '#6B21A8',
  accent: '#FACC15',
  success: '#16A34A',
  background: '#F5F5F7',
  text: '#1A202C',
  textMuted: '#718096',
  surface: '#FFFFFF',
  border: '#E2E8F0',
} as const;

const darkColors = {
  primary: '#7C3AED',
  accent: '#FACC15',
  success: '#22C55E',
  background: '#0f1117',
  text: '#E2E8F0',
  textMuted: '#A0AEC0',
  surface: '#1A1D27',
  border: '#2D3748',
} as const;

export type ThemeColors = typeof lightColors;

export const theme = {
  colors: lightColors,
  dark: darkColors,
  light: lightColors,
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 16,
    full: 9999,
  },
} as const;
