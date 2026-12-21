/**
 * Auth state for the whole app.
 *   signInWithGoogle → opens backend OAuth in an in-app browser, receives miniu://auth?token=…
 *   signInDemo       → real AI with simulated Google data (no Google account needed)
 */
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler } from './api';
import { tokenStorage } from './storage';
import type { User } from './types';

WebBrowser.maybeCompleteAuthSession();

interface AuthState {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);
const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const signOut = useCallback(async () => {
    await tokenStorage.clear();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const { user } = await api.me();
    setUser(user);
  }, []);

  // Restore session on launch.
  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    (async () => {
      try {
        if (await tokenStorage.get()) await refreshUser();
      } catch {
        await tokenStorage.clear();
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshUser, signOut]);

  const signInWithGoogle = useCallback(async () => {
    const redirect = Linking.createURL('auth');
    const result = await WebBrowser.openAuthSessionAsync(api.googleAuthUrl(redirect, timezone()), redirect);
    if (result.type !== 'success') return;
    const token = Linking.parse(result.url).queryParams?.token;
    if (typeof token !== 'string') throw new Error('Sign-in did not return a session');
    await tokenStorage.set(token);
    await refreshUser();
    void api.updateMe({ timezone: timezone() });
  }, [refreshUser]);

  const signInDemo = useCallback(async () => {
    const { token, user } = await api.demo(timezone());
    await tokenStorage.set(token);
    setUser(user);
  }, []);

  const value = useMemo(
    () => ({ user, loading, signInWithGoogle, signInDemo, signOut, refreshUser }),
    [user, loading, signInWithGoogle, signInDemo, signOut, refreshUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
