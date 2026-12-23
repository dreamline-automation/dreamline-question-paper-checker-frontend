import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { Opening } from '../components/Step.jsx';

const money = (n) => `$${n.toFixed(2)}`;
const time = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

function Sheet({ sheet, busy, onRetry }) {
  if (!sheet.connected) return <p>Not connected yet. Results are safe in this app and will be added after you connect it.</p>;
  return (
    <>
      {sheet.problem ? (
        <div className="error" role="alert">
          <p>{sheet.problem}</p>
          <p>{sheet.waiting === 1 ? '1 result is' : `${sheet.waiting} results are`} waiting. Nothing is lost.</p>
          <button className="btn" disabled={busy} onClick={onRetry}>Try Again</button>
        </div>
      ) : <p>{sheet.waiting ? `Adding ${sheet.waiting === 1 ? '1 result' : `${sheet.waiting} results`}…` : 'All results are in the sheet.'}</p>}
      <a className="btn quiet" href={sheet.url} target="_blank" rel="noreferrer">Open Google Sheet</a>
    </>
  );
}

export function Usage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError('');
    try {
      setData(await api('/admin/usage'));
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  const waiting = data?.sheet.waiting > 0;
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [waiting, load]);

  const retry = async () => {
    setBusy(true);
    try {
      await api('/admin/sheet/retry', { method: 'POST' });
      await new Promise((done) => { setTimeout(done, 4000); }); // the server needs a moment to try
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  if (!data) return <Opening error={error} retry={load} />;
  return (
    <>
      <Link className="back" to="/">← Back</Link>
      <h1>Cost and problems</h1>
      <p className="total"><strong>{money(data.spentUsd)}</strong> of {money(data.limitUsd)} used this month</p>
      <progress value={Math.min(data.spentUsd, data.limitUsd)} max={data.limitUsd} aria-label="Used this month" />
      {error && <p className="error" role="alert">{error}</p>}
      <p>Student files: {data.storedMb} MB of {data.storageLimitMb} MB space used</p>
      <p className="hint">Your internet address, as the app sees it: {data.visitor}</p>
      <h2>Google Sheet</h2>
      <Sheet sheet={data.sheet} busy={busy} onRetry={retry} />
      <h2>Checking problems</h2>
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
