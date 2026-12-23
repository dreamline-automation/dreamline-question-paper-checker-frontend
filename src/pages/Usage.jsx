import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { Opening } from '../components/Step.jsx';

const money = (n) => `$${n.toFixed(2)}`;
const time = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function Usage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setError('');
    try {
      setData(await api('/admin/usage'));
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  if (!data) return <Opening error={error} retry={load} />;
  return (
    <>
      <Link className="back" to="/">← Back</Link>
      <h1>Cost and problems</h1>
      <p className="total"><strong>{money(data.spentUsd)}</strong> of {money(data.limitUsd)} used this month</p>
      <progress value={Math.min(data.spentUsd, data.limitUsd)} max={data.limitUsd} aria-label="Used this month" />
      <h2>Problems</h2>
      {!data.problems.length && <p>No problems.</p>}
      {data.problems.map((p) => <div className="error" key={p.id}><p>{p.test}, {time(p.at)}</p><p>{p.message}</p></div>)}
      <h2>Latest checks</h2>
      {!data.recent.length && <p>Nothing has been checked yet.</p>}
      <ul className="people costs">
        {data.recent.map((u) => <li key={u.id}><div><strong>{u.test}</strong><span>{u.purpose}, {time(u.at)}</span></div><strong>${u.costUsd.toFixed(3)}</strong></li>)}
      </ul>
    </>
  );
}
