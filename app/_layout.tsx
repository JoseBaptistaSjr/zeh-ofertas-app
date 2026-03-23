import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { ErrorBoundaryProps, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { EmptyState } from '../components/EmptyState';
import { theme } from '../constants/theme';

// Prevent the splash screen from auto-hiding before the app is ready.
SplashScreen.preventAutoHideAsync();

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1 }}>
      <EmptyState
        icon="cloud-offline-outline"
        title="Ops! Algo deu errado."
        message={error.message || 'Ocorreu um erro inesperado.'}
        buttonLabel="Tentar novamente"
        onButtonPress={retry}
      />
    </View>
  );
}

// QueryClient created outside component so it's ready before the splash hides,
// allowing TanStack Query to start prefetching during the splash screen.
const queryClient = new QueryClient();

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

  return (
    <QueryClientProvider client={queryClient}>
      <View style={{ flex: 1 }} onLayout={onRootLayout}>
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: theme.colors.background },
            headerShown: false,
          }}
        />
        <StatusBar style="dark" />
      </View>
    </QueryClientProvider>
  );
}
