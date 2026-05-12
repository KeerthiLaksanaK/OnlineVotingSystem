import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { setAccessToken } from '@/services/api';

export type User = {
  id: string;
  name: string;
  voterId: string;
  role: 'admin' | 'voter';
  votedElections?: string[];
};

type AuthState = {
  user: User | null;
  loading: boolean;
  login: (voterId: string, password: string) => Promise<void>;
  register: (name: string, voterId: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthState | undefined>(undefined);

async function tryRefreshAccessToken(): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { accessToken?: string };
    if (!data.accessToken) return false;
    setAccessToken(data.accessToken);
    sessionStorage.setItem('access', data.accessToken);
    return true;
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const saved = sessionStorage.getItem('access');
    if (saved) setAccessToken(saved);
    if (!(saved || (await tryRefreshAccessToken()))) {
      setUser(null);
      return;
    }
    const { data } = await api.get('/auth/me');
    setUser({
      id: data.id,
      name: data.name,
      voterId: data.voterId,
      role: data.role,
      votedElections: (data.votedElections || []).map((x: unknown) =>
        typeof x === 'string' ? x : String(x)
      ),
    });
  }, []);

  useEffect(() => {
    (async () => {
      const saved = sessionStorage.getItem('access');
      if (saved) setAccessToken(saved);
      const hydrate = async () => {
        const { data } = await api.get('/auth/me');
        setUser({
          id: data.id,
          name: data.name,
          voterId: data.voterId,
          role: data.role,
          votedElections: (data.votedElections || []).map((x: unknown) =>
            typeof x === 'string' ? x : String(x)
          ),
        });
      };
      try {
        await hydrate();
      } catch {
        await tryRefreshAccessToken();
        try {
          await hydrate();
        } catch {
          setUser(null);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (voterId: string, password: string) => {
    const { data } = await api.post('/auth/login', { voterId, password });
    setAccessToken(data.accessToken);
    sessionStorage.setItem('access', data.accessToken);
    setUser({
      id: data.user.id,
      name: data.user.name,
      voterId: data.user.voterId,
      role: data.user.role,
      votedElections: [],
    });
  };

  const register = async (name: string, voterId: string, password: string) => {
    await api.post('/auth/register', { name, voterId, password });
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
      sessionStorage.removeItem('access');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
}
