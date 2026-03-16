import { useInfiniteQuery } from '@tanstack/react-query';
import { getOffers, IOffersParams } from '../services/api';

interface IUseOffersParams extends Omit<IOffersParams, 'page'> {
  limit?: number;
}

export function useOffers(filters: IUseOffersParams = {}) {
  const { limit = 12, ...restFilters } = filters;

  return useInfiniteQuery({
    queryKey: ['offers', filters],
    queryFn: ({ pageParam }) =>
      getOffers({ ...restFilters, page: pageParam as number, limit }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const totalPages = Math.ceil(lastPage.total / lastPage.limit);
      return lastPage.page < totalPages ? lastPage.page + 1 : undefined;
    },
  });
}
