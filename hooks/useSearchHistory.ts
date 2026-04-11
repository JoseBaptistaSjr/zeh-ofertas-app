import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = '@search_history';
const MAX_ITEMS = 10;

export function useSearchHistory() {
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (raw) {
          try { setHistory(JSON.parse(raw)); } catch { /* ignore */ }
        }
      })
      .catch(() => {});
  }, []);

  const addSearchTerm = useCallback(async (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;

    setHistory(prev => {
      const filtered = prev.filter(t => t.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, MAX_ITEMS);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const removeSearchTerm = useCallback(async (term: string) => {
    setHistory(prev => {
      const updated = prev.filter(t => t !== term);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const clearHistory = useCallback(async () => {
    setHistory([]);
    await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  }, []);

  return { history, addSearchTerm, removeSearchTerm, clearHistory };
}
