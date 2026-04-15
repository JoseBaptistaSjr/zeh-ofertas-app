import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const ONBOARDING_KEY = '@has_seen_onboarding';

export function useOnboarding() {
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_KEY)
      .then(value => {
        setHasSeenOnboarding(value === 'true');
      })
      .catch(() => {
        setHasSeenOnboarding(false);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const finishOnboarding = useCallback(async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true').catch(() => {});
    setHasSeenOnboarding(true);
  }, []);

  return { hasSeenOnboarding, isLoading, finishOnboarding };
}
