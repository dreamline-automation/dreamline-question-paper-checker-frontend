import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Field } from '../components/Field.jsx';
import { useSession } from '../components/Session.jsx';

export function Signup() {
  const { setUser } = useSession();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = Object.fromEntries(new FormData(e.currentTarget));
      const { user } = await api('/auth/signup', { method: 'POST', body });
      if (user.status === 'approved') setUser(user);
      else setWaiting(true);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (waiting) {
    return (
      <AuthLayout title="Waiting for approval">
        <p>Your account is ready. Ask the admin to approve it, then log in.</p>
        <Link className="btn" to="/login">Go to log in</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create an account">
      <form onSubmit={submit}>
        <Field label="Your name" name="name" autoComplete="name" maxLength={80} />
        <Field label="Email" name="email" type="email" autoComplete="username" />
        <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} hint="At least 10 characters." />
        <Field label="Signup code" name="code" autoComplete="off" autoCapitalize="none" spellCheck={false} hint="Ask the admin for this code." />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
      <p className="switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  );
}
