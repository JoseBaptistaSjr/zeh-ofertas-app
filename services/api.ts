import axios from 'axios';

/**
 * Endereço da API (zeh-ofertas-hub), vindo do .env em qualquer build — ver
 * .env.example. Sem a variável, usa o PC visto do emulador Android.
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000';

const api = axios.create({
  baseURL: API_URL,
});

// Token em memória (setado pelo AuthContext)
let authToken: string | null = null;

export function setApiToken(token: string | null): void {
  authToken = token;
}

// Interceptor — injeta Bearer token em todas as requests
api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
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

export interface ILoginData {
  email: string;
  password: string;
}

export interface IRegisterData {
  email: string;
  password: string;
  name?: string;
}

export interface IUser {
  id: string;
  email: string;
  name: string | null;
}

export async function loginUser(credentials: ILoginData): Promise<{ accessToken: string }> {
  const { data } = await api.post<{ accessToken: string }>('/auth/login', credentials);
  return data;
}

export async function registerUser(userData: IRegisterData): Promise<{ accessToken: string }> {
  const { data } = await api.post<{ accessToken: string }>('/auth/register', userData);
  return data;
}

export async function getMe(): Promise<IUser> {
  const { data } = await api.get<IUser>('/auth/me');
  return data;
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

// ── Wishlist ──────────────────────────────────────────
export async function toggleWishlist(offerId: string): Promise<{ isFavorite: boolean }> {
  const { data } = await api.post<{ isFavorite: boolean }>(`/wishlist/${offerId}/toggle`);
  return data;
}

export async function getWishlist(): Promise<IOffer[]> {
  const { data } = await api.get<IOffer[]>('/wishlist');
  return data;
}

export async function getWishlistIds(): Promise<string[]> {
  const { data } = await api.get<{ ids: string[] }>('/wishlist/ids');
  return data.ids;
}

// ── Push Notifications ────────────────────────────────
export async function updatePushToken(token: string): Promise<void> {
  await api.patch('/auth/push-token', { token });
}

export async function reportOffer(id: string): Promise<void> {
  await api.post(`/offers/${id}/report`);
}
