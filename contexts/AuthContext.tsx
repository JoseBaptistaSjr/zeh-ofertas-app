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
      } catch {
        // Token inválido ou expirado — limpa
        await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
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
  const signIn = useCallback(async (credentials: ILoginData) => {
    const { accessToken } = await loginUser(credentials);
    await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
    setApiToken(accessToken);
    const me = await getMe();
    setUser(me);
  }, []);

  const signUp = useCallback(async (data: IRegisterData) => {
    const { accessToken } = await registerUser(data);
    await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
    setApiToken(accessToken);
    const me = await getMe();
    setUser(me);
  }, []);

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
