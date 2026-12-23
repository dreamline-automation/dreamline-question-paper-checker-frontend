import { useNavigate, useParams } from 'react-router';
import { PageGrid } from '../components/Pages.jsx';
import { Opening, Step } from '../components/Step.jsx';
import { Uploader } from '../components/Uploader.jsx';
import { useTest } from '../components/useTest.js';

export function UploadAnswers() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, busy, working, load, change } = useTest(id);
  if (!data) return <Opening error={error} retry={load} />;
  const pages = data.pages.filter((p) => p.kind === 'answers');
  const bad = pages.filter((p) => p.warnings.length).length;
  return (
    <Step number={2} title="Student answer sheets" test={data.test} back={`/tests/${id}/paper`}>
      <p>Choose one PDF with all students, or the photos of one student at a time.</p>
      <Uploader testId={id} kind="answers" label={pages.length ? 'Add more answer sheets' : 'Choose answer sheets'}
        uploads={data.uploads} onChange={load} remove={(u) => change(`/uploads/${u}`, { method: 'DELETE' })} />
      {bad > 0 && (
        <p className="warn big" role="status">
          {bad === 1 ? '1 page may be hard to read.' : `${bad} pages may be hard to read.`} Look for yellow. If needed, delete and upload a better photo.
        </p>
      )}
      <PageGrid testId={id} kind="answers" pages={data.pages} busy={busy} change={change} />
      <div className="next">
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={working || !pages.length} onClick={() => navigate(`/tests/${id}/students`)}>Next</button>
        {working && <p className="hint">Please wait while the pages get ready.</p>}
      </div>
    </Step>
  );
}
