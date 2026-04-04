import { useQuery } from '@tanstack/react-query';
import { getOffers, IOffer } from '../services/api';

export function useFeaturedOffers() {
  return useQuery({
    queryKey: ['offers', 'featured'],
    queryFn: async (): Promise<IOffer[]> => {
      const res = await getOffers({ isFeatured: true, limit: 10 });
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
