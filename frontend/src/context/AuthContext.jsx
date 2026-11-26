import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { data } from '../data/index.js';

const AuthContext = createContext(null);

// Who is signed in. Only bill owners and admins sign in; visitors browse without an account.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    data.auth.current()
      .then((current) => active && setUser(current))
      .catch(() => active && setUser(null))
      .finally(() => active && setLoading(false));
    const unsubscribe = data.auth.onChange((next) => active && setUser(next));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    await data.auth.signOut();
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, loading, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
