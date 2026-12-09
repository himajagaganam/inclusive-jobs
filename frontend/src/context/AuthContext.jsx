import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    authApi.me(controller.signal).then(({ user: sessionUser }) => {
      if (controller.signal.aborted) return;
      setUser(sessionUser);
      setStatus('ready');
    }).catch(error => {
      if (controller.signal.aborted) return;
      setStatus(error.status === 401 ? 'ready' : 'error');
    });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setStatus('loading');
    setAttempt(current => current + 1);
  }

  async function signIn(fields) {
    const { user: sessionUser } = await authApi.login(fields);
    setUser(sessionUser);
  }

  async function register(fields) {
    const { user: sessionUser } = await authApi.register(fields);
    setUser(sessionUser);
  }

  async function signOut() {
    await authApi.logout();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, status, retry, signIn, register, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
