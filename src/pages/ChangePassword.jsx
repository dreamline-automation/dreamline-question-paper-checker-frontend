import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { Field } from '../components/Field.jsx';
import { useSession } from '../components/Session.jsx';

// "forced" is used after the admin gave a new password: nothing else opens until it is changed.
export function ChangePassword({ forced }) {
  const { setUser } = useSession();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError('');
    try {
      const { user } = await api('/auth/password', { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      form.reset();
      setDone(true);
      setUser(user);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <>
      {!forced && <Link className="back" to="/">← Back</Link>}
      <h1>{forced ? 'Choose your own password' : 'Change password'}</h1>
      {done ? <p role="status"><strong>Your password is changed.</strong> Other phones and computers are logged out.</p> : (
        <form onSubmit={submit}>
          <Field name="current" label={forced ? 'Password you got from the admin' : 'Current password'} type="password" autoComplete="current-password" maxLength={128} />
          <Field name="password" label="New password" type="password" autoComplete="new-password" minLength={10} maxLength={128} hint="At least 10 characters. Do not use a password from another website." />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>Save new password</button>
        </form>
      )}
    </>
  );
}
