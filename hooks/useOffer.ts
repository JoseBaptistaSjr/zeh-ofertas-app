import { useQuery } from '@tanstack/react-query';
import { getOfferById, IOffer } from '../services/api';

export function useOffer(id: string) {
  return useQuery<IOffer>({
    queryKey: ['offer', id],
    queryFn: () => getOfferById(id),
    enabled: !!id,
  });
}
