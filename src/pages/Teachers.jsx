import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

const labels = { pending: 'Waiting', approved: 'Approved', blocked: 'Blocked' };
const order = { pending: 0, approved: 1, blocked: 2 };

export function Teachers() {
  const [teachers, setTeachers] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [given, setGiven] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setTeachers((await api('/admin/teachers')).teachers);
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function change(teacher, status) {
    if (status === 'blocked' && !window.confirm(`Block ${teacher.name}? They will be logged out now.`)) return;
    setBusyId(teacher.id);
    setError('');
    try {
      const res = await api(`/admin/teachers/${teacher.id}`, { method: 'PATCH', body: { status } });
      setTeachers((list) => list.map((t) => (t.id === teacher.id ? res.teacher : t)));
    } catch (err) {
      setError(err.message);
    }
    setBusyId('');
  }

  async function newPassword(teacher) {
    if (!window.confirm(`Make a new password for ${teacher.name}? The old one will stop working.`)) return;
    setBusyId(teacher.id);
    setError('');
    try {
      const { password } = await api(`/admin/teachers/${teacher.id}/password`, { method: 'POST' });
      setGiven({ id: teacher.id, password });
    } catch (err) {
      setError(err.message);
    }
    setBusyId('');
  }

  return (
    <>
      <h1>Teachers</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {error && !teachers && <button className="btn" onClick={load}>Try again</button>}
      {!error && !teachers && <p>Loading…</p>}
      {teachers?.length === 0 && <p>No teachers have signed up yet. Share the signup code with them.</p>}
      <ul className="people">
        {teachers?.toSorted((a, b) => order[a.status] - order[b.status]).map((t) => (
          <li key={t.id}>
            <div>
              <strong>{t.name}</strong>
              <span>{t.email}</span>
              <span className={`status ${t.status}`}>{labels[t.status]}</span>
              {given?.id === t.id && (
                <p className="card" role="status">
                  New password: <strong>{given.password}</strong><br />
                  Give it only to {t.name}. It is shown only once. The app will ask them to choose their own.
                </p>
              )}
            </div>
            <div className="row">
              {t.status !== 'approved' && <button className="btn" disabled={busyId === t.id} onClick={() => change(t, 'approved')}>Approve</button>}
              {t.status !== 'blocked' && <button className="btn quiet" disabled={busyId === t.id} onClick={() => change(t, 'blocked')}>Block</button>}
            </div>
            {t.status === 'approved' && <button className="btn quiet" disabled={busyId === t.id} onClick={() => newPassword(t)}>Forgot password</button>}
          </li>
        ))}
      </ul>
    </>
  );
}
