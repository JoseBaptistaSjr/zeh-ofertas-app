import { isAxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import {
  getMe,
  ILoginData,
  IRegisterData,
  IUser,
  loginUser,
  registerUser,
  setApiToken,
  updatePushToken,
} from '../services/api';
import { registerForPushNotificationsAsync } from '../services/pushNotifications';
import { usePostHog } from 'posthog-react-native';

const TOKEN_KEY = 'auth_token';

/** A API recusou o token (expirado, inválido ou usuário removido). */
function isRejectedToken(err: unknown): boolean {
  const status = isAxiosError(err) ? err.response?.status : undefined;
  return status === 401 || status === 403;
}

interface AuthContextData {
  user: IUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (credentials: ILoginData) => Promise<void>;
  signUp: (data: IRegisterData) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // 1. State
  const [user, setUser] = useState<IUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 2. Computed
  const isAuthenticated = !!user;

  // 3. PostHog
  const posthog = usePostHog();

  // 4. Inicialização — tenta recuperar token salvo
  useEffect(() => {
    async function loadStoredToken() {
      try {
        const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        if (storedToken) {
          setApiToken(storedToken);
          const me = await getMe();
          setUser(me);
        }
      } catch (err) {
        // Só descarta o token se a API o recusou. Sem internet (ou com a API
        // fora do ar) não dá para saber se ele vale: mantém para a próxima abertura
        if (isRejectedToken(err)) {
          await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
        }
        setApiToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }
    loadStoredToken();
  }, []);

  // 5. Envia push token quando autenticado
  useEffect(() => {
    if (!isAuthenticated) return;

    (async () => {
      try {
        const token = await registerForPushNotificationsAsync();
        if (token) {
          await updatePushToken(token);
        }
      } catch (err) {
        console.error('[Push] Falha ao enviar token:', err);
      }
    })();
  }, [isAuthenticated]);

  // 6. Identifica usuário no PostHog
  useEffect(() => {
    if (user && posthog) {
      posthog.identify(user.id, {
        email: user.email,
        name: user.name,
      });
    }
  }, [user, posthog]);

  // 7. Callbacks
  // Guarda o token e carrega o usuário; se carregar falhar, desfaz tudo.
  // Senão o token ficaria salvo e o app entraria sozinho na próxima abertura
  // com um login que, para o usuário, deu erro.
  const startSession = useCallback(async (accessToken: string) => {
    await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
    setApiToken(accessToken);
    try {
      const me = await getMe();
      setUser(me);
    } catch (err) {
      await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
      setApiToken(null);
      throw err;
    }
  }, []);

  const signIn = useCallback(
    async (credentials: ILoginData) => {
      const { accessToken } = await loginUser(credentials);
      await startSession(accessToken);
    },
    [startSession],
  );

  const signUp = useCallback(
    async (data: IRegisterData) => {
      const { accessToken } = await registerUser(data);
      await startSession(accessToken);
    },
    [startSession],
  );

  const signOut = useCallback(async () => {
    posthog?.reset();
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    setApiToken(null);
    setUser(null);
  }, [posthog]);

  // 6. Provider
  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextData {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
