import { useEffect, useId, useRef, useState } from 'react';
import { uploadFile } from '../api/upload.js';

const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
const isPdf = (file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

export function Uploader({ testId, kind, label, uploads, onChange, remove }) {
  const id = useId();
  const [sending, setSending] = useState(null);
  const [failed, setFailed] = useState([]);
  const active = useRef(false);

  useEffect(() => {
    const warn = (e) => active.current && e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  async function send(items) {
    active.current = true;
    setFailed([]);
    const problems = [];
    for (const [i, item] of items.entries()) {
      const show = (part) => setSending({ now: i + 1, total: items.length, part });
      show(0);
      try {
        await uploadFile(testId, item.file, { kind, newStudent: item.newStudent }, show);
        onChange();
      } catch (err) {
        problems.push({ ...item, message: err.message, canRetry: err.status === 0 || err.status >= 500 });
      }
    }
    active.current = false;
    setSending(null);
    setFailed(problems);
  }

  function choose(e) {
    const files = [...e.target.files].sort(byName);
    e.target.value = '';
    // Each PDF, and each set of photos chosen together, starts a new student.
    let photosStarted = false;
    const items = files.map((file) => {
      const newStudent = isPdf(file) || !photosStarted;
      photosStarted = !isPdf(file);
      return { file, newStudent };
    });
    if (items.length) send(items);
  }

  const mine = uploads.filter((u) => u.kind === kind);
  const again = failed.filter((f) => f.canRetry);
  return (
    <div className="uploader">
      <input id={id} type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" onChange={choose} disabled={Boolean(sending)} />
      <label htmlFor={id} className="btn">{sending ? 'Uploading…' : label}</label>
      {sending && (
        <div className="progress" role="status">
          <p>File {sending.now} of {sending.total}. Keep this page open.</p>
          <progress value={sending.now - 1 + sending.part} max={sending.total} />
        </div>
      )}
      {failed.length > 0 && (
        <div className="error" role="alert">
          {failed.map((f, i) => <p key={i}>{f.file.name}: {f.message}</p>)}
          {again.length > 0 && <button className="btn" onClick={() => send(again)}>Try again</button>}
        </div>
      )}
      {mine.map((u) => u.status === 'failed' ? (
        <div className="error" role="alert" key={u.id}>
          <p>{u.name}: {u.message}</p>
          <button className="btn quiet" onClick={() => remove(u.id)}>OK</button>
        </div>
      ) : (
        <div className="progress" key={u.id} role="status">
          <p>Saved. Getting pages ready: {u.name}{u.pageCount > 1 && ` (${u.pagesDone} of ${u.pageCount})`}</p>
          <progress value={u.pageCount ? u.pagesDone : undefined} max={u.pageCount ?? 1} />
        </div>
      ))}
    </div>
  );
}
