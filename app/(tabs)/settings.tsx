import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { theme } from '../../constants/theme';
import { ThemeMode } from '../../hooks/useTheme';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors, mode, setThemeMode } = useAppTheme();
  const { user, isAuthenticated, signOut } = useAuth();

  const options: { label: string; value: ThemeMode; icon: string }[] = [
    { label: 'Claro', value: 'light', icon: 'sunny-outline' },
    { label: 'Escuro', value: 'dark', icon: 'moon-outline' },
    { label: 'Sistema', value: 'system', icon: 'phone-portrait-outline' },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Ajustes</Text>
      </View>

      <View style={styles.body}>
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Conta</Text>

        {isAuthenticated ? (
          <View style={[styles.profileCard, { backgroundColor: colors.surface }]}>
            <Ionicons name="person-circle" size={40} color={colors.primary} />
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: colors.text }]}>{user?.name || 'Usuário'}</Text>
              <Text style={[styles.profileEmail, { color: colors.textMuted }]}>{user?.email}</Text>
            </View>
            <Pressable onPress={signOut} style={styles.signOutBtn}>
              <Text style={[styles.signOutText, { color: '#E53E3E' }]}>Sair</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            style={[styles.loginPrompt, { backgroundColor: colors.surface }]}
            onPress={() => router.push('/(auth)/login')}
          >
            <Ionicons name="log-in-outline" size={24} color={colors.primary} />
            <Text style={[styles.loginPromptText, { color: colors.text }]}>Entrar ou criar conta</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </Pressable>
        )}

        <Text style={[styles.sectionTitle, { color: colors.textMuted, marginTop: theme.spacing.lg }]}>Aparência</Text>

        <View style={[styles.optionsCard, { backgroundColor: colors.surface }]}>
          {options.map((opt, index) => (
            <Pressable
              key={opt.value}
              style={[
                styles.option,
                { borderBottomColor: colors.border },
                index === options.length - 1 && { borderBottomWidth: 0 },
              ]}
              onPress={() => setThemeMode(opt.value)}
            >
              <View style={styles.optionLeft}>
                <Ionicons name={opt.icon as React.ComponentProps<typeof Ionicons>['name']} size={20} color={colors.text} />
                <Text style={[styles.optionLabel, { color: colors.text }]}>{opt.label}</Text>
              </View>
              {mode === opt.value && (
                <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
              )}
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  body: { flex: 1, padding: 16 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 15,
    fontWeight: '600',
  },
  profileEmail: {
    fontSize: 13,
    marginTop: 2,
  },
  signOutBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '600',
  },
  loginPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  loginPromptText: {
    flex: 1,
    fontSize: 16,
  },
  optionsCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  optionLabel: { fontSize: 16 },
});
