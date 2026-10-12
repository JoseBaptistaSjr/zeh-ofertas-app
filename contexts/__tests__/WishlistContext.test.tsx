import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useWishlist, WishlistProvider } from '../WishlistContext';
import { useAuth } from '../AuthContext';
import * as api from '../../services/api';

jest.mock('../AuthContext', () => ({ useAuth: jest.fn() }));

jest.mock('../../services/api', () => ({
  getWishlistIds: jest.fn(),
  toggleWishlist: jest.fn(),
}));

const mockPosthog = { capture: jest.fn() };
jest.mock('posthog-react-native', () => ({ usePostHog: () => mockPosthog }));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockedApi = api as jest.Mocked<typeof api>;

/** Promise controlada pelo teste, para simular respostas lentas. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function setAuthenticated(isAuthenticated: boolean): void {
  mockedUseAuth.mockReturnValue({ isAuthenticated } as ReturnType<typeof useAuth>);
}

describe('WishlistContext', () => {
  let queryClient: QueryClient;

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <WishlistProvider>{children}</WishlistProvider>
    </QueryClientProvider>
  );

  async function renderWishlist(initialIds: string[] = ['o1']) {
    mockedApi.getWishlistIds.mockResolvedValue(initialIds);
    const hook = renderHook(() => useWishlist(), { wrapper });
    await waitFor(() => expect(hook.result.current.wishlistIds).toEqual(initialIds));
    return hook;
  }

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = new QueryClient();
    jest.spyOn(queryClient, 'invalidateQueries');
    setAuthenticated(true);
  });

  afterEach(() => queryClient.clear());

  it('should load the favorite ids when the user is authenticated', async () => {
    const { result } = await renderWishlist(['o1', 'o2']);

    expect(result.current.isFavorite('o1')).toBe(true);
    expect(result.current.isFavorite('o3')).toBe(false);
  });

  it('should not call the API and stay empty when logged out', () => {
    setAuthenticated(false);

    const { result } = renderHook(() => useWishlist(), { wrapper });

    expect(mockedApi.getWishlistIds).not.toHaveBeenCalled();
    expect(result.current.wishlistIds).toEqual([]);
  });

  it('should fall back to an empty list when loading fails', async () => {
    mockedApi.getWishlistIds.mockRejectedValue(new Error('offline'));

    const { result } = renderHook(() => useWishlist(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.wishlistIds).toEqual([]);
  });

  it('should clear the favorites on logout', async () => {
    const { result, rerender } = await renderWishlist(['o1']);

    setAuthenticated(false);
    rerender({});

    await waitFor(() => expect(result.current.wishlistIds).toEqual([]));
  });

  it('should not show the previous user favorites when a slow load finishes after logout', async () => {
    const slowLoad = deferred<string[]>();
    mockedApi.getWishlistIds.mockReturnValue(slowLoad.promise);
    const { result, rerender } = renderHook(() => useWishlist(), { wrapper });

    setAuthenticated(false);
    rerender({});
    await act(async () => {
      slowLoad.resolve(['o-da-conta-anterior']);
      await slowLoad.promise;
    });

    expect(result.current.wishlistIds).toEqual([]);
  });

  describe('toggleFavorite', () => {
    it('should add optimistically, before the API answers', async () => {
      const call = deferred<{ isFavorite: boolean }>();
      mockedApi.toggleWishlist.mockReturnValue(call.promise);
      const { result } = await renderWishlist(['o1']);

      let pending!: Promise<void>;
      act(() => {
        pending = result.current.toggleFavorite('o2');
      });
      expect(result.current.isFavorite('o2')).toBe(true);

      await act(async () => {
        call.resolve({ isFavorite: true });
        await pending;
      });
      expect(result.current.wishlistIds).toEqual(['o1', 'o2']);
      expect(mockPosthog.capture).toHaveBeenCalledWith('wishlist_toggled', {
        offer_id: 'o2',
        action: 'added',
      });
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['wishlist'] });
    });

    it('should remove a favorite', async () => {
      mockedApi.toggleWishlist.mockResolvedValue({ isFavorite: false });
      const { result } = await renderWishlist(['o1', 'o2']);

      await act(() => result.current.toggleFavorite('o1'));

      expect(result.current.wishlistIds).toEqual(['o2']);
    });

    it('should undo an add when the API fails', async () => {
      mockedApi.toggleWishlist.mockRejectedValue(new Error('500'));
      const { result } = await renderWishlist(['o1']);

      await act(() => result.current.toggleFavorite('o2'));

      expect(result.current.wishlistIds).toEqual(['o1']);
      expect(mockPosthog.capture).not.toHaveBeenCalled();
    });

    it('should undo a removal when the API fails', async () => {
      mockedApi.toggleWishlist.mockRejectedValue(new Error('500'));
      const { result } = await renderWishlist(['o1', 'o2']);

      await act(() => result.current.toggleFavorite('o1'));

      expect(result.current.isFavorite('o1')).toBe(true);
      expect(result.current.wishlistIds).toHaveLength(2);
    });
  });

  it('useWishlist should fail outside of WishlistProvider', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useWishlist())).toThrow(
      'useWishlist must be used within WishlistProvider',
    );
  });
});
