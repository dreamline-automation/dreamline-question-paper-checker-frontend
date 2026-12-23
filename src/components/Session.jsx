import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';

const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }) {
  // undefined = still finding out, null = not logged in
  const [user, setUser] = useState(undefined);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setUser((await api('/auth/me')).user);
    } catch (err) {
      if (err.status === 401) setUser(null);
      else setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
    const onLoginNeeded = () => setUser(null);
    window.addEventListener('login-needed', onLoginNeeded);
    return () => window.removeEventListener('login-needed', onLoginNeeded);
  }, [load]);

  if (user === undefined) {
    return (
      <main className="page center">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button className="btn" onClick={load}>Try again</button>
          </>
        ) : (
          <p>Opening…</p>
        )}
      </main>
    );
  }
  return <SessionContext.Provider value={{ user, setUser }}>{children}</SessionContext.Provider>;
}
