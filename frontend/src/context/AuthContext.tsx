import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchProfile,
  loginRequest,
  logoutRequest,
  registerRequest,
} from '@/services/auth.service';
import { LOGOUT_EVENT } from '@/services/http';
import { storage } from '@/lib/storage';
import type { AuthUser } from '@/types/api';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(() => storage.getUser());
  const [isLoading, setIsLoading] = useState(true);

  const applyLogout = useCallback(() => {
    storage.clear();
    setUserState(null);
  }, []);

  // Bootstrap: if a token exists, confirm it by loading the live profile.
  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      if (!storage.getAccessToken()) {
        setIsLoading(false);
        return;
      }
      try {
        const profile = await fetchProfile();
        if (active) {
          storage.setUser(profile);
          setUserState(profile);
        }
      } catch {
        if (active) {
          applyLogout();
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void bootstrap();
    return () => {
      active = false;
    };
  }, [applyLogout]);

  // React to forced logouts triggered by a failed token refresh.
  useEffect(() => {
    window.addEventListener(LOGOUT_EVENT, applyLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, applyLogout);
  }, [applyLogout]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await loginRequest(email, password);
    storage.setTokens(result.tokens.accessToken, result.tokens.refreshToken);
    storage.setUser(result.user);
    setUserState(result.user);
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const result = await registerRequest(name, email, password);
      storage.setTokens(result.tokens.accessToken, result.tokens.refreshToken);
      storage.setUser(result.user);
      setUserState(result.user);
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // Logout is best-effort; clear local state regardless of the API result.
    } finally {
      applyLogout();
    }
  }, [applyLogout]);

  const setUser = useCallback((next: AuthUser) => {
    storage.setUser(next);
    setUserState(next);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
      setUser,
    }),
    [user, isLoading, login, register, logout, setUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
