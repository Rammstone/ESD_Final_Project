import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearSession, loadSession, saveSession, setUnauthorizedHandler } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadSession()?.user ?? null);
  const [checking, setChecking] = useState(() => Boolean(loadSession()));
  const [sessionNotice, setSessionNotice] = useState('');

  const logout = useCallback((notice = '') => {
    clearSession();
    setUser(null);
    setSessionNotice(notice);
  }, []);

  // A 401 from any request means the session token is no longer valid.
  useEffect(() => {
    setUnauthorizedHandler(() => logout('Your session has ended. Please sign in again.'));
  }, [logout]);

  // On first load, confirm a remembered session is still accepted by the server.
  useEffect(() => {
    if (!loadSession()) return undefined;
    let cancelled = false;
    api.me()
      .then(({ user: u }) => { if (!cancelled) setUser(u); })
      .catch(() => { if (!cancelled) logout(); })
      .finally(() => { if (!cancelled) setChecking(false); });
    return () => { cancelled = true; };
  }, [logout]);

  const loginWithCredential = useCallback(async (credential) => {
    const { token, user: u } = await api.loginWithGoogle(credential);
    saveSession({ token, user: u });
    setSessionNotice('');
    setUser(u);
    return u;
  }, []);

  const value = useMemo(
    () => ({ user, checking, sessionNotice, loginWithCredential, logout }),
    [user, checking, sessionNotice, loginWithCredential, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
