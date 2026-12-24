import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api/client.js';
import { Field } from '../components/Field.jsx';

export function NewTest() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = Object.fromEntries(new FormData(e.currentTarget));
      const { test } = await api('/tests', { method: 'POST', body });
      navigate(`/tests/${test.id}/paper`, { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <Link className="back" to="/">← Back</Link>
      <h1>New test</h1>
      <form onSubmit={submit}>
        <Field label="Class" name="className" maxLength={30} autoComplete="off" hint="For example: 10" />
        <Field label="Subject" name="subject" maxLength={60} autoComplete="off" hint="For example: Maths" />
        <Field label="Test name or number" name="testNumber" maxLength={60} autoComplete="off" hint="For example: Real Numbers, or 1" />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Next'}</button>
      </form>
    </>
  );
}
