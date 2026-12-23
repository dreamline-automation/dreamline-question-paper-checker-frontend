import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';

const isWorking = (u) => u?.status === 'waiting' || u?.status === 'working';
const isReading = (d) => [d.paper.job, d.sheets.job, ...d.students.map((s) => s.job)].some(isWorking);

// Loads one test, keeps it fresh while pages are getting ready, and changes its pages.
export function useTest(id) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const turn = ++latest.current;
    try {
      const fresh = await api(`/tests/${id}`);
      if (turn !== latest.current) return; // ignore older, slower answers
      setData(fresh);
    } catch (err) {
      if (turn === latest.current) setError(err.message);
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const working = Boolean(data?.uploads.some(isWorking));
  const waiting = working || Boolean(data && isReading(data));
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(load, 2000);
    return () => clearInterval(timer);
  }, [waiting, load]);

  const change = useCallback(async (path, options) => {
    setBusy(true);
    setError('');
    try {
      await api(`/tests/${id}${path}`, options);
      await load();
      return true;
    } catch (err) {
      await load();
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }, [id, load]);

  return { data, error, setError, busy, working, load, change };
}
