import '../services/pushNotifications';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { ErrorBoundaryProps, Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { EmptyState } from '../components/EmptyState';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { ThemeProvider, useAppTheme } from '../contexts/ThemeContext';
import { WishlistProvider } from '../contexts/WishlistContext';
import { useOnboarding } from '../hooks/useOnboarding';
import { PostHogProvider, usePostHog } from 'posthog-react-native';

// Prevent the splash screen from auto-hiding before the app is ready.
SplashScreen.preventAutoHideAsync();

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <ThemeProvider>
      <View style={{ flex: 1 }}>
        <EmptyState
          icon="cloud-offline-outline"
          title="Ops! Algo deu errado."
          message={error.message || 'Ocorreu um erro inesperado.'}
          buttonLabel="Tentar novamente"
          onButtonPress={retry}
        />
      </View>
    </ThemeProvider>
  );
}

// QueryClient created outside component so it's ready before the splash hides,
// allowing TanStack Query to start prefetching during the splash screen.
const queryClient = new QueryClient();

function RootLayoutInner({ onLayout }: { onLayout: () => void }) {
  const { colors, isDark } = useAppTheme();
  const { isLoading: authLoading } = useAuth();
  const { hasSeenOnboarding, isLoading: onboardingLoading } = useOnboarding();
  const router = useRouter();
  const posthog = usePostHog();
  const pathname = usePathname();

  useEffect(() => {
    if (posthog && pathname) {
      posthog.screen(pathname);
    }
  }, [pathname, posthog]);

  useEffect(() => {
    if (!onboardingLoading && hasSeenOnboarding === false) {
      router.replace('/onboarding');
    }
  }, [onboardingLoading, hasSeenOnboarding, router]);

  if (authLoading || onboardingLoading) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} onLayout={onLayout} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }} onLayout={onLayout}>
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerShown: false,
        }}
      >
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="offer" />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </View>
  );
}

export default function RootLayout() {
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    // Mark app as ready. Add any async initialization here if needed
    // (e.g. font loading, auth checks). The splash hides after onLayout.
    setAppReady(true);
  }, []);

  const onRootLayout = useCallback(async () => {
    if (!appReady) return;
    try {
      await SplashScreen.hideAsync();
    } catch {
      // If hideAsync fails for any reason, the user should never be stuck.
    }
  }, [appReady]);

  const posthogApiKey = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
  const posthogHost = process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

  const content = (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <WishlistProvider>
          <ThemeProvider>
            <RootLayoutInner onLayout={onRootLayout} />
          </ThemeProvider>
        </WishlistProvider>
      </AuthProvider>
    </QueryClientProvider>
  );

  if (!posthogApiKey) {
    return content;
  }

  return (
    <PostHogProvider apiKey={posthogApiKey} options={{ host: posthogHost }}>
      {content}
    </PostHogProvider>
  );
}
