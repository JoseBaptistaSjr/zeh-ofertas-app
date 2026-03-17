import { useInfiniteQuery } from '@tanstack/react-query';
import { getOffers, IOffer } from '../services/api';

export function useOffersByCategory(category: IOffer['category'], limit = 12) {
  return useInfiniteQuery({
    queryKey: ['offers', 'category', category],
    queryFn: ({ pageParam }) =>
      getOffers({ category, page: pageParam as number, limit }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const totalPages = Math.ceil(lastPage.total / lastPage.limit);
      return lastPage.page < totalPages ? lastPage.page + 1 : undefined;
    },
    enabled: !!category,
  });
}
