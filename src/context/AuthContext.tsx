import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api, tokenStorage } from '../lib/api';
import type { User } from '../types/api';
import { AuthContext } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.getAccess()));

  useEffect(() => {
    const token = tokenStorage.getAccess();
    if (!token) return;

    let active = true;

    api
      .me()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch(() => {
        tokenStorage.clear();
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.login(username, password);
    tokenStorage.setTokens(res.access, res.refresh);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
