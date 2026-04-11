import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { getWishlist } from '../services/api';

export function useWishlistOffers() {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: ['wishlist', 'offers'],
    queryFn: getWishlist,
    enabled: isAuthenticated,
    staleTime: 2 * 60 * 1000,
  });
}
