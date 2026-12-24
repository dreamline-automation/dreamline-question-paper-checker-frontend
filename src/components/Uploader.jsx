import { useEffect, useId, useRef, useState } from 'react';
import { uploadFile } from '../api/upload.js';

const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
// Phones and tablets: here the button opens the camera. On a computer it would only choose files.
const hasCamera = window.matchMedia('(pointer: coarse)').matches;
const isPdf = (file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

// Files wait in a line and are sent one by one, so pages stay in order and the next photo can
// be taken while the last one is still being sent.
function useUploads(testId, kind, onChange, onUnsent) {
  const line = useRef([]);
  const active = useRef(false);
  const done = useRef(0);
  const owedStudent = useRef(false); // the first photo of a student was dropped, so the next one is first
  const [sending, setSending] = useState(null);
  const [stuck, setStuck] = useState(null);
  const [refused, setRefused] = useState([]);

  useEffect(() => {
    const warn = (e) => line.current.length && e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  function drop() {
    const item = line.current.shift();
    owedStudent.current ||= item.newStudent;
    return item;
  }

  async function run() {
    if (active.current) return;
    active.current = true;
    setStuck(null);
    onUnsent(true);
    while (line.current.length) {
      const [item] = line.current;
      const show = (part) => setSending({ now: done.current + 1, total: done.current + line.current.length, part });
      show(0);
      try {
        const newStudent = item.newStudent || owedStudent.current;
        await uploadFile(testId, item.file, { kind, newStudent }, show);
        owedStudent.current = false;
        line.current.shift();
        done.current++;
        onChange();
      } catch (err) {
        if (err.status === 0 || err.status === 429 || err.status >= 500) {
          setStuck({ name: item.file.name, message: err.message, waiting: line.current.length });
          break;
        }
        drop();
        setRefused((list) => [...list, { name: item.file.name, message: err.message }]);
      }
    }
    active.current = false;
    setSending(null);
    if (!line.current.length) {
      done.current = 0;
      onUnsent(false);
    }
  }

  return {
    sending, stuck, refused,
    add(items) {
      line.current.push(...items);
      setRefused([]);
      setSending((s) => s && { ...s, total: done.current + line.current.length });
      run();
    },
    retry: run,
    skip() {
      drop();
      setStuck(null);
      run();
    },
  };
}

function FileButton({ label, quiet, onFiles, ...input }) {
  const id = useId();
  const choose = (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (files.length) onFiles(files);
  };
  return (
    <>
      <input id={id} type="file" onChange={choose} {...input} />
      <label htmlFor={id} className={quiet ? 'btn quiet' : 'btn'}>{label}</label>
    </>
  );
}

export function Uploader({ testId, kind, label, hasPages, uploads, onChange, onUnsent, remove }) {
  const { sending, stuck, refused, add, retry, skip } = useUploads(testId, kind, onChange, onUnsent);
  const photos = useRef(0);

  function choose(files) {
    // Each PDF, and each set of photos chosen together, starts a new student.
    let photosStarted = false;
    add(files.sort(byName).map((file) => {
      const newStudent = isPdf(file) || !photosStarted;
      photosStarted = !isPdf(file);
      return { file, newStudent };
    }));
  }

  // Phones give every camera photo the same name, so they get a number here.
  const takePhoto = (newStudent) => ([photo]) =>
    add([{ file: new File([photo], `Photo ${++photos.current}`, { type: photo.type }), newStudent }]);

  const mine = uploads.filter((u) => u.kind === kind);
  const started = hasPages || mine.length > 0 || Boolean(sending || stuck);
  const camera = { accept: 'image/*', capture: 'environment' };
  return (
    <div className="uploader">
      {hasCamera && (kind !== 'answers' || !started) && <FileButton {...camera} label={started ? 'Take photo of next page' : 'Take photo'} onFiles={takePhoto(!started)} />}
      {hasCamera && kind === 'answers' && started && (
        <>
          <FileButton {...camera} label="Take photo: same student" onFiles={takePhoto(false)} />
          <FileButton {...camera} quiet label="Take photo: next student" onFiles={takePhoto(true)} />
        </>
      )}
      <FileButton quiet={hasCamera} label={label} multiple accept="application/pdf,image/jpeg,image/png,image/webp" onFiles={choose} />
      {sending && (
        <div className="progress" role="status">
          <p>Uploading {sending.now} of {sending.total}. Keep this page open.</p>
          <progress value={sending.now - 1 + sending.part} max={sending.total} />
        </div>
      )}
      {stuck && (
        <div className="error" role="alert">
          <p>{stuck.name}: {stuck.message} {stuck.waiting > 1 && `${stuck.waiting} files are waiting. `}Keep this page open.</p>
          <button className="btn" onClick={retry}>Try again</button>
          <button className="btn quiet" onClick={skip}>Leave out {stuck.name}</button>
        </div>
      )}
      {refused.length > 0 && (
        <div className="error" role="alert">
          {refused.map((f, i) => <p key={i}>{f.name}: {f.message}</p>)}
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
