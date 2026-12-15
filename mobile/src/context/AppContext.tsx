import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, DEFAULT_BASE_URL, normalizeBaseUrl, setAuthToken, setBaseUrl } from '../lib/api';
import type { Lang } from '../lib/speech';

export type User = { userID: string; email: string; firstName?: string; lastName?: string };

type AppState = {
  ready: boolean;
  baseUrl: string;
  lang: Lang;
  token: string | null;
  user: User | null;
  updateBaseUrl: (url: string) => Promise<void>;
  updateLang: (lang: Lang) => Promise<void>;
  signIn: (token: string, user: User) => Promise<void>;
  signOut: () => Promise<void>;
};

const KEYS = { baseUrl: 'resq.baseUrl', lang: 'resq.lang', token: 'resq.token', user: 'resq.user' };
const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [baseUrl, setBase] = useState(DEFAULT_BASE_URL);
  const [lang, setLang] = useState<Lang>('en');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [[, b], [, l], [, t], [, u]] = await AsyncStorage.multiGet([KEYS.baseUrl, KEYS.lang, KEYS.token, KEYS.user]);
        if (b) {
          setBase(b);
          setBaseUrl(b);
        }
        if (l === 'en' || l === 'hi' || l === 'bn') setLang(l);
        if (t) {
          setToken(t);
          setAuthToken(t);
          if (u) setUser(JSON.parse(u));
          // Drop the session if the backend no longer accepts the token.
          api('/api/auth/verify', { method: 'POST' }).catch(async (e) => {
            if (e?.status === 401) {
              setToken(null);
              setUser(null);
              setAuthToken(null);
              await AsyncStorage.multiRemove([KEYS.token, KEYS.user]);
            }
          });
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const updateBaseUrl = useCallback(async (url: string) => {
    const n = normalizeBaseUrl(url) || DEFAULT_BASE_URL;
    setBase(n);
    setBaseUrl(n);
    await AsyncStorage.setItem(KEYS.baseUrl, n);
  }, []);

  const updateLang = useCallback(async (l: Lang) => {
    setLang(l);
    await AsyncStorage.setItem(KEYS.lang, l);
  }, []);

  const signIn = useCallback(async (t: string, u: User) => {
    setToken(t);
    setUser(u);
    setAuthToken(t);
    await AsyncStorage.multiSet([
      [KEYS.token, t],
      [KEYS.user, JSON.stringify(u)],
    ]);
  }, []);

  const signOut = useCallback(async () => {
    api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setToken(null);
    setUser(null);
    setAuthToken(null);
    await AsyncStorage.multiRemove([KEYS.token, KEYS.user]);
  }, []);

  const value = useMemo(
    () => ({ ready, baseUrl, lang, token, user, updateBaseUrl, updateLang, signIn, signOut }),
    [ready, baseUrl, lang, token, user, updateBaseUrl, updateLang, signIn, signOut],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
