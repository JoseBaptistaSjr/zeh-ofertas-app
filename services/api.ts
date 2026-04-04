import axios from 'axios';

const DEV_API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000';
const PROD_API_URL = 'https://zeh-ofertas-hub.onrender.com';

const api = axios.create({
  baseURL: __DEV__ ? DEV_API_URL : PROD_API_URL,
});

export interface IOffer {
  id: string;
  title: string;
  discountedPrice: number;
  originalPrice: number;
  link: string;
  imageUrl: string;
  store: 'AMAZON' | 'SHOPEE' | 'MERCADO_LIVRE' | 'MAGALU' | 'OTHER';
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'PENDING';
  category: 'TECH' | 'HOME' | 'SMARTPHONES' | 'AUDIO' | 'BEAUTY' | 'OTHER';
  clicks: number;
  description?: string;
  couponCode?: string | null;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IOffersResponse {
  data: IOffer[];
  total: number;
  page: number;
  limit: number;
}

export interface IOffersParams {
  page?: number;
  limit?: number;
  store?: IOffer['store'];
  status?: IOffer['status'];
  category?: IOffer['category'];
  search?: string;
  orderByClicks?: 'asc' | 'desc';
  isFeatured?: boolean;
}

export async function getOffers(params?: IOffersParams): Promise<IOffersResponse> {
  const { data } = await api.get<IOffersResponse>('/offers', { params: { origin: 'app', ...params } });
  return data;
}

export async function getOfferById(id: string): Promise<IOffer> {
  const { data } = await api.get<IOffer>(`/offers/${id}`);
  return data;
}

export async function trackOfferClick(id: string): Promise<void> {
  await api.get(`/offers/${id}/track`);
}
