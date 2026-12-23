import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { useSession } from '../components/Session.jsx';

export function Home() {
  const { user } = useSession();
  const [tests, setTests] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setTests((await api('/tests')).tests);
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function remove(t) {
    if (!window.confirm(`Delete Class ${t.className}, ${t.subject}, Test ${t.testNumber} and all its pages? This cannot be undone.`)) return;
    try {
      await api(`/tests/${t.id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1>Hello, {user.name}</h1>
      <div className="actions">
        <Link className="action" to="/new">New test<small>Upload paper and answer sheets</small></Link>
        <Link className="action" to="/results">Past results<small>Find a student and download the report</small></Link>
        {user.role === 'admin' && <Link className="action" to="/teachers">Teachers<small>Approve or block accounts</small></Link>}
        {user.role === 'admin' && <Link className="action" to="/usage">Cost and problems<small>Checking cost and Google Sheet</small></Link>}
        <Link className="action" to="/password">Change password<small>Also logs out your other phones and computers</small></Link>
      </div>
      {error && <><p className="error" role="alert">{error}</p><button className="btn" onClick={load}>Try again</button></>}
      {tests?.length > 0 && (
        <section>
          <h2>Your tests</h2>
          <ul className="people">
            {tests.map((t) => (
              <li key={t.id}>
                <div>
                  <strong>{t.subject}, Test {t.testNumber}</strong>
                  <span>Class {t.className}, {new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                <div className="row">
                  <Link className="btn" to={`/tests/${t.id}/${!t.keyConfirmed ? 'paper' : t.studentsConfirmed ? 'check' : 'answers'}`}>Open</Link>
                  <button className="btn quiet" onClick={() => remove(t)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
