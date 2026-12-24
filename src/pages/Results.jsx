import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { Field } from '../components/Field.jsx';

export function Results() {
  const [search, setSearch] = useState({});
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await api(`/results?${new URLSearchParams(search)}`));
    } catch (err) {
      setError(err.message);
    }
  }, [search]);
  useEffect(() => { load(); }, [load]);

  const remove = async (r) => {
    if (!window.confirm(`Delete the result of ${r.name}, ${r.subject}, Test ${r.testNumber}? This cannot be undone. If it is in your Google Sheet, that row stays there.`)) return;
    try {
      await api(`/results/${r.id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <Link className="back" to="/">← Back</Link>
      <h1>Past results</h1>
      <form onSubmit={(e) => { e.preventDefault(); setSearch(Object.fromEntries(new FormData(e.currentTarget))); }}>
        <Field name="name" label="Student name" type="search" maxLength={80} required={false} />
        <div className="two">
          <Field name="className" label="Class" maxLength={80} required={false} />
          <Field name="testNumber" label="Test number" maxLength={80} required={false} />
        </div>
        <Field name="subject" label="Subject" maxLength={80} required={false} />
        <button className="btn">Search</button>
      </form>
      {error && <><p className="error" role="alert">{error}</p><button className="btn" onClick={load}>Try again</button></>}
      {data && !data.results.length && <p className="which">No results found. Results appear here after you make a report.</p>}
      <ul className="people">
        {data?.results.map((r) => (
          <li key={r.id}>
            <div>
              <strong>{r.name}</strong>
              <span>Class {r.className}, {r.subject}, Test {r.testNumber}{r.rollNo && `, Roll number ${r.rollNo}`}</span>
              <span>{r.total} out of {r.maximum} ({r.percentage}%)</span>
            </div>
            <div className="row">
              <a className="btn" href={`/api/results/${r.id}/report`} download>Report</a>
              <button className="btn quiet" onClick={() => remove(r)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
      {data?.more && <p className="hint">Only the newest 50 are shown. Search to find older ones.</p>}
    </>
  );
}
