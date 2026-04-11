import { Pressable, StyleSheet, Text } from 'react-native';
import { useAppTheme } from '../contexts/ThemeContext';
import { theme } from '../constants/theme';

interface ICategoryChipProps {
  label: string;
  isActive: boolean;
  onPress: () => void;
}

export function CategoryChip({ label, isActive, onPress }: ICategoryChipProps) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      style={[
        styles.chip,
        {
          backgroundColor: isActive ? colors.primary : colors.surface,
          borderColor: isActive ? colors.primary : colors.border,
        },
      ]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, { color: isActive ? '#FFFFFF' : colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
