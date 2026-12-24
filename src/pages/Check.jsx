import { Link, useParams } from 'react-router';
import { Opening, Step } from '../components/Step.jsx';
import { useTest } from '../components/useTest.js';

const isActive = (s) => s.job?.status === 'waiting' || s.job?.status === 'working';

function status(s) {
  if (s.approved) return 'Report is ready';
  if (s.checked) return 'Checked';
  if (s.job?.status === 'working') return 'Checking paper…';
  if (s.job?.status === 'waiting') return 'Waiting';
  if (s.job?.status === 'failed') return 'Stopped';
  return 'Not checked yet';
}

export function Check() {
  const { id } = useParams();
  const { data, error, busy, load, change } = useTest(id);
  if (!data) return <Opening error={error} retry={load} />;

  const back = `/tests/${id}/students`;
  const { test, students } = data;
  if (!test.keyConfirmed || !test.studentsConfirmed) {
    return (
      <Step number={3} title="Not ready yet" test={test} back={back}>
        <p>{test.keyConfirmed ? 'Please confirm the students first.' : 'Please open the answers and marks first, and press Next.'}</p>
        <Link className="btn" to={`/tests/${id}/${test.keyConfirmed ? 'students' : 'key'}`}>Continue</Link>
      </Step>
    );
  }

  const done = students.filter((s) => s.checked).length;
  const active = students.some(isActive);
  const stopped = students.filter((s) => !s.checked && s.job?.status === 'failed');
  const start = () => change('/check', { method: 'POST' });
  const messages = [...new Set(stopped.map((s) => s.job.message))];
  const left = students.length - done;

  return (
    <Step number={3} title={active ? 'Checking papers' : left ? 'Check papers' : 'All papers are checked'} test={test} back={back}>
      <p role="status">{done} of {students.length} students checked.{active && ' You can close this page. Checking will continue.'}</p>
      {!active && messages.map((m) => <p className="error" role="alert" key={m}>{m}</p>)}
      {error && <p className="error" role="alert">{error}</p>}
      {!active && left > 0 && (
        <button className="btn" disabled={busy} onClick={start}>
          {stopped.length ? 'Try Again' : left === 1 ? 'Check 1 paper' : `Check ${left} papers`}
        </button>
      )}
      <ul className="people">
        {students.map((s) => (
          <li key={s.id}>
            <div>
              <strong>{s.details.name ?? `Student ${s.number}`}</strong>
              <span className={`status ${s.checked ? 'approved' : s.job?.status === 'failed' ? 'blocked' : ''}`}>{status(s)}</span>
              {isActive(s) && <progress value={s.checkedQuestions} max={s.allQuestions} aria-label={`${s.checkedQuestions} of ${s.allQuestions} questions`} />}
              {s.score && <span>{s.score.total} out of {s.score.maximum} ({s.score.percentage}%)</span>}
              {!s.approved && s.score?.hardToRead > 0 && <span className="warn">{s.score.hardToRead === 1 ? '1 answer is' : `${s.score.hardToRead} answers are`} hard to read</span>}
            </div>
            {s.checked && <Link className={`btn ${s.approved ? 'quiet' : ''}`} to={`/tests/${id}/students/${s.id}`}>{s.approved ? 'Open' : 'Make report'}</Link>}
          </li>
        ))}
      </ul>
    </Step>
  );
}
