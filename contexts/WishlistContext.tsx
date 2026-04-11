import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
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
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      setIsLoading(true);
      getWishlistIds()
        .then(setWishlistIds)
        .catch(() => setWishlistIds([]))
        .finally(() => setIsLoading(false));
    } else {
      setWishlistIds([]);
    }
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
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    } catch {
      setWishlistIds(prev =>
        wasFavorite
          ? [...prev, offerId]
          : prev.filter(id => id !== offerId),
      );
    }
  }, [wishlistIds, queryClient]);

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
