import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PageGrid } from '../components/Pages.jsx';
import { Opening, Step } from '../components/Step.jsx';
import { Uploader } from '../components/Uploader.jsx';
import { useTest } from '../components/useTest.js';

const PARTS = [
  { kind: 'paper', title: 'Question paper', label: 'Choose question paper' },
  { kind: 'key', title: 'Answer key', label: 'Choose answer key' },
];

export function UploadPaper() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [unsent, setUnsent] = useState({});
  const { data, error, busy, working, load, change } = useTest(id);
  if (!data) return <Opening error={error} retry={load} />;
  const waiting = working || unsent.paper || unsent.key;
  const ready = !waiting && PARTS.every(({ kind }) => data.pages.some((p) => p.kind === kind));
  return (
    <Step number={1} title="Question paper and answer key" test={data.test} back="/">
      <p>Choose a PDF or photos. On a phone you can also take a photo of each page.</p>
      {PARTS.map(({ kind, title, label }) => (
        <section key={kind}>
          <h2>{title}</h2>
          <Uploader testId={id} kind={kind} label={data.pages.some((p) => p.kind === kind) ? 'Add more pages' : label}
            hasPages={data.pages.some((p) => p.kind === kind)} uploads={data.uploads} onChange={load}
            onUnsent={(yes) => setUnsent((now) => ({ ...now, [kind]: yes }))} remove={(u) => change(`/uploads/${u}`, { method: 'DELETE' })} />
          <PageGrid testId={id} kind={kind} pages={data.pages} busy={busy} change={change} />
        </section>
      ))}
      <div className="next">
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={!ready} onClick={() => navigate(`/tests/${id}/key`)}>Next</button>
        {!ready && <p className="hint">{waiting ? 'Please wait while the pages get ready.' : 'Upload both to continue.'}</p>}
      </div>
    </Step>
  );
}
