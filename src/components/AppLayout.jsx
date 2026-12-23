import { useState } from 'react';
import { Link, Outlet } from 'react-router';
import { api } from '../api/client.js';
import { useSession } from './Session.jsx';

export function AppLayout() {
  const { setUser } = useSession();
  const [error, setError] = useState('');

  async function logout() {
    setError('');
    try {
      await api('/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (err) {
      if (err.status !== 401) setError(err.message);
    }
  }

  return (
    <>
      <header className="topbar">
        <Link to="/" className="home">
          <img src="/logo.png" alt="" width="44" height="44" />
          <span>Paper Checker</span>
        </Link>
        <button className="link" onClick={logout}>Log out</button>
      </header>
      <main className="page">
        {error && <p className="error" role="alert">{error}</p>}
        <Outlet />
      </main>
    </>
  );
}
