import { Link, useParams } from 'react-router';
import { Opening, Step } from '../components/Step.jsx';
import { useStart } from '../components/useStart.js';
import { useTest } from '../components/useTest.js';
import { Working } from '../components/Working.jsx';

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
  const { test, students, paper } = data ?? {};
  const both = test?.keyConfirmed && test.studentsConfirmed;
  const paperBusy = /waiting|working|failed/.test(paper?.job?.status);
  const done = students?.filter((s) => s.checked).length;
  const active = students?.some(isActive);
  const stopped = students?.filter((s) => !s.checked && s.job?.status === 'failed') ?? [];
  const readPaper = () => change('/read-paper', { method: 'POST' });
  const start = () => change('/check', { method: 'POST' });

  // Everything goes on by itself: read the paper, use its answers, check the students.
  useStart(data && !paper.questions.length && !paperBusy, readPaper);
  useStart(data && paper.questions.length && !test.keyConfirmed && !/waiting|working/.test(paper.job?.status), () => change('/use-key', { method: 'POST' }));
  useStart(both && done < students.length && !active && !stopped.length, start);
  if (!data) return <Opening error={error} retry={load} />;

  const back = `/tests/${id}/students`;
  if (!test.studentsConfirmed) {
    return (
      <Step number={3} title="Not ready yet" test={test} back={back}>
        <p>Please confirm the students first.</p>
        <Link className="btn" to={back}>Continue</Link>
      </Step>
    );
  }
  if (!test.keyConfirmed) {
    return (
      <Step number={3} title="Reading question paper" test={test} back={back}>
        <Working job={error ? { status: 'failed', message: error } : paper.job} retry={paper.questions.length ? () => change('/use-key', { method: 'POST' }) : readPaper} busy={busy}
          text="Reading the question paper. After this, the papers are checked." hint="This can take a few minutes." />
      </Step>
    );
  }

  const messages = [...new Set(stopped.map((s) => s.job.message))];
  const left = students.length - done;

  return (
    <Step number={3} title={active ? 'Checking papers' : left ? 'Check papers' : 'All papers are checked'} test={test} back={back}>
      <p role="status">{done} of {students.length} students checked.{active && ' Keep the app open. This can take a few minutes.'}</p>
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
