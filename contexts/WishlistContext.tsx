import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { usePostHog } from 'posthog-react-native';
import { useAuth } from './AuthContext';
import { toggleWishlist as apiToggle, getWishlistIds } from '../services/api';

interface WishlistContextData {
  wishlistIds: string[];
  isFavorite: (offerId: string) => boolean;
  toggleFavorite: (offerId: string) => Promise<void>;
  isLoading: boolean;
}

const WishlistContext = createContext<WishlistContextData | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const posthog = usePostHog();
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setWishlistIds([]);
      setIsLoading(false);
      return;
    }

    // Uma resposta que chega depois do logout (ou de outra troca de sessão)
    // não pode repor os favoritos da conta anterior
    let cancelled = false;
    setIsLoading(true);
    getWishlistIds()
      .then((ids) => {
        if (!cancelled) setWishlistIds(ids);
      })
      .catch(() => {
        if (!cancelled) setWishlistIds([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const isFavorite = useCallback(
    (offerId: string) => wishlistIds.includes(offerId),
    [wishlistIds],
  );

  const toggleFavorite = useCallback(async (offerId: string) => {
    const wasFavorite = wishlistIds.includes(offerId);
    const optimisticIds = wasFavorite
      ? wishlistIds.filter(id => id !== offerId)
      : [...wishlistIds, offerId];

    setWishlistIds(optimisticIds);

    try {
      await apiToggle(offerId);
      posthog?.capture('wishlist_toggled', {
        offer_id: offerId,
        action: wasFavorite ? 'removed' : 'added',
      });
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    } catch {
      setWishlistIds(prev =>
        wasFavorite
          ? [...prev, offerId]
          : prev.filter(id => id !== offerId),
      );
    }
  }, [wishlistIds, posthog, queryClient]);

  return (
    <WishlistContext.Provider value={{ wishlistIds, isFavorite, toggleFavorite, isLoading }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextData {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
