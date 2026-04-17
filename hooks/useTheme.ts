import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { theme, ThemeColors } from '../constants/theme';

const THEME_KEY = '@ofertas_theme';

export type ThemeMode = 'light' | 'dark' | 'system';

export function useTheme() {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>('system');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then((saved) => {
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        setMode(saved);
      }
      setIsLoaded(true);
    });
  }, []);

  const isDark =
    mode === 'dark' || (mode === 'system' && systemScheme === 'dark');

  const colors = (isDark ? theme.dark : theme.light) as ThemeColors;

  const setThemeMode = useCallback(async (newMode: ThemeMode) => {
    setMode(newMode);
    await AsyncStorage.setItem(THEME_KEY, newMode);
  }, []);

  return {
    mode,
    isDark,
    colors,
    isLoaded,
    setThemeMode,
    spacing: theme.spacing,
    borderRadius: theme.borderRadius,
  };
}
