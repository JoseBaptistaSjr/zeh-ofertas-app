import { Ionicons } from '@expo/vector-icons';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useAppTheme } from '../contexts/ThemeContext';
import { theme } from '../constants/theme';

interface ISearchBarProps {
  onChangeText: (text: string) => void;
  value?: string;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmit?: (term: string) => void;
}

export function SearchBar({ onChangeText, value: valueProp, onFocus, onBlur, onSubmit }: ISearchBarProps) {
  const [value, setValue] = useState(valueProp ?? '');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { colors } = useAppTheme();

  // Sync internal state when parent clears the value
  const prevPropRef = useRef(valueProp);
  if (valueProp !== prevPropRef.current) {
    prevPropRef.current = valueProp;
    setValue(valueProp ?? '');
  }

  const handleChange = useCallback(
    (text: string) => {
      setValue(text);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        onChangeText(text);
      }, 500);
    },
    [onChangeText],
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Ionicons name="search" size={18} color={colors.textMuted} />
      <TextInput
        style={[styles.input, { color: colors.text }]}
        placeholder="Buscar ofertas..."
        placeholderTextColor={colors.textMuted}
        value={value}
        onChangeText={handleChange}
        onFocus={onFocus}
        onBlur={onBlur}
        onSubmitEditing={() => onSubmit?.(value)}
        returnKeyType="search"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    marginLeft: theme.spacing.sm,
    fontSize: 14,
  },
});
