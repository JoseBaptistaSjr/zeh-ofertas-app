import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { AuthProvider, useAuth } from '../AuthContext';
import * as api from '../../services/api';
import { registerForPushNotificationsAsync } from '../../services/pushNotifications';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('../../services/api', () => ({
  getMe: jest.fn(),
  loginUser: jest.fn(),
  registerUser: jest.fn(),
  setApiToken: jest.fn(),
  updatePushToken: jest.fn(),
}));

jest.mock('../../services/pushNotifications', () => ({
  registerForPushNotificationsAsync: jest.fn(),
}));

const mockPosthog = { identify: jest.fn(), reset: jest.fn() };
jest.mock('posthog-react-native', () => ({ usePostHog: () => mockPosthog }));

const store = SecureStore as jest.Mocked<typeof SecureStore>;
const mockedApi = api as jest.Mocked<typeof api>;
const mockedPush = registerForPushNotificationsAsync as jest.MockedFunction<
  typeof registerForPushNotificationsAsync
>;

const USER: api.IUser = { id: 'u1', email: 'cliente@example.com', name: 'Cliente' };

// Senhas fictícias, só para os testes (não são credenciais de nada)
const TEST_PASSWORD = 'senha-de-teste-123'; // ggignore
const WRONG_PASSWORD = 'senha-errada-de-teste'; // ggignore

/** Erro no formato do axios para uma resposta HTTP com status. */
function httpError(status: number): Error {
  return Object.assign(new Error(`HTTP ${status}`), {
    isAxiosError: true,
    response: { status },
  });
}

/** Erro de rede do axios: requisição sem resposta (ex.: offline). */
function networkError(): Error {
  return Object.assign(new Error('Network Error'), { isAxiosError: true, response: undefined });
}

/**
 * Roda a ação dentro do act e devolve o erro que ela lançou. Não usar
 * `await expect(act(...)).rejects`: a asserção pode concluir antes de o act
 * terminar de processar o catch do provider.
 */
async function rejectionOf(run: () => Promise<void>): Promise<unknown> {
  let caught: unknown;
  await act(async () => {
    try {
      await run();
    } catch (err) {
      caught = err;
    }
  });
  expect(caught).toBeInstanceOf(Error);
  return caught;
}

const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;

async function renderAuth() {
  const hook = renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  return hook;
}

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    store.getItemAsync.mockResolvedValue(null);
    store.setItemAsync.mockResolvedValue(undefined);
    store.deleteItemAsync.mockResolvedValue(undefined);
    mockedPush.mockResolvedValue(null);
  });

  describe('startup', () => {
    it('should start logged out when there is no saved token', async () => {
      const { result } = await renderAuth();

      expect(result.current.isAuthenticated).toBe(false);
      expect(mockedApi.getMe).not.toHaveBeenCalled();
    });

    it('should restore the session from the saved token', async () => {
      store.getItemAsync.mockResolvedValue('saved-token');
      mockedApi.getMe.mockResolvedValue(USER);

      const { result } = await renderAuth();

      expect(mockedApi.setApiToken).toHaveBeenCalledWith('saved-token');
      expect(result.current.user).toEqual(USER);
      expect(result.current.isAuthenticated).toBe(true);
    });

    it('should discard the saved token when the API rejects it (401)', async () => {
      store.getItemAsync.mockResolvedValue('expired-token');
      mockedApi.getMe.mockRejectedValue(httpError(401));

      const { result } = await renderAuth();

      expect(store.deleteItemAsync).toHaveBeenCalledWith('auth_token');
      expect(mockedApi.setApiToken).toHaveBeenLastCalledWith(null);
      expect(result.current.isAuthenticated).toBe(false);
    });

    it('should keep the saved token when the app starts offline', async () => {
      store.getItemAsync.mockResolvedValue('valid-token');
      mockedApi.getMe.mockRejectedValue(networkError());

      const { result } = await renderAuth();

      // Sem internet não dá para saber se o token vale: não desloga de vez
      expect(store.deleteItemAsync).not.toHaveBeenCalled();
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('signIn', () => {
    it('should save the token, configure the API and load the user', async () => {
      mockedApi.loginUser.mockResolvedValue({ accessToken: 'new-token' });
      mockedApi.getMe.mockResolvedValue(USER);
      const { result } = await renderAuth();

      await act(() => result.current.signIn({ email: USER.email, password: TEST_PASSWORD }));

      expect(store.setItemAsync).toHaveBeenCalledWith('auth_token', 'new-token');
      expect(mockedApi.setApiToken).toHaveBeenCalledWith('new-token');
      expect(result.current.user).toEqual(USER);
    });

    it('should not leave a saved token behind when loading the user fails', async () => {
      mockedApi.loginUser.mockResolvedValue({ accessToken: 'new-token' });
      mockedApi.getMe.mockRejectedValue(httpError(500));
      const { result } = await renderAuth();

      await rejectionOf(() => result.current.signIn({ email: USER.email, password: TEST_PASSWORD }));

      // Senão, na próxima abertura o app entraria sozinho com um login que falhou
      expect(store.deleteItemAsync).toHaveBeenCalledWith('auth_token');
      expect(mockedApi.setApiToken).toHaveBeenLastCalledWith(null);
      expect(result.current.isAuthenticated).toBe(false);
    });

    it('should not store anything when the credentials are wrong', async () => {
      mockedApi.loginUser.mockRejectedValue(httpError(401));
      const { result } = await renderAuth();

      await rejectionOf(() => result.current.signIn({ email: USER.email, password: WRONG_PASSWORD }));

      expect(store.setItemAsync).not.toHaveBeenCalled();
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  it('signUp should register and sign the new user in', async () => {
    mockedApi.registerUser.mockResolvedValue({ accessToken: 'signup-token' });
    mockedApi.getMe.mockResolvedValue(USER);
    const { result } = await renderAuth();

    await act(() => result.current.signUp({ email: USER.email, password: TEST_PASSWORD }));

    expect(store.setItemAsync).toHaveBeenCalledWith('auth_token', 'signup-token');
    expect(result.current.user).toEqual(USER);
  });

  it('signOut should clear the token, the API header, the user and analytics', async () => {
    store.getItemAsync.mockResolvedValue('saved-token');
    mockedApi.getMe.mockResolvedValue(USER);
    const { result } = await renderAuth();

    await act(() => result.current.signOut());

    expect(mockPosthog.reset).toHaveBeenCalled();
    expect(store.deleteItemAsync).toHaveBeenCalledWith('auth_token');
    expect(mockedApi.setApiToken).toHaveBeenLastCalledWith(null);
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should send the push token and identify the user once authenticated', async () => {
    store.getItemAsync.mockResolvedValue('saved-token');
    mockedApi.getMe.mockResolvedValue(USER);
    mockedPush.mockResolvedValue('ExponentPushToken[abc]');

    await renderAuth();

    await waitFor(() => expect(mockedApi.updatePushToken).toHaveBeenCalledWith('ExponentPushToken[abc]'));
    expect(mockPosthog.identify).toHaveBeenCalledWith('u1', { email: USER.email, name: USER.name });
  });

  it('useAuth should fail outside of AuthProvider', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useAuth())).toThrow('useAuth must be used within AuthProvider');
  });
});
