import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { api } from '../api/client.js';
import { PageViewer } from '../components/Pages.jsx';
import { Opening, Step } from '../components/Step.jsx';

const FLAGS = {
  notChecked: 'Not checked yet',
  answeredTwice: 'Answered more than once. The first answer is counted.',
  onlyCrossedOut: 'The only answer is crossed out, so it is not counted.',
  unreadable: 'Needs teacher review: the writing cannot be read.',
  partlyReadable: 'Needs teacher review: some writing is not clear.',
  unsure: 'Needs teacher review:',
  extraAttempt: 'Extra question. It is not counted.',
};
const EMPTY = { notAttempted: 'Not answered', notNeeded: 'Not needed (other choice answered)' };

export function StudentResult() {
  const { id, studentId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);

  const load = useCallback(async () => {
    setError('');
    try {
      const [result, test] = await Promise.all([api(`/tests/${id}/students/${studentId}`), api(`/tests/${id}`)]);
      setData({ ...result, pages: result.student.pages.map((p) => test.pages.find((x) => x.id === p)) });
    } catch (err) {
      setError(err.message);
    }
  }, [id, studentId]);
  useEffect(() => { load(); }, [load]);
  if (!data) return <Opening error={error} retry={load} />;

  const { test, student, score, unmatched, pages } = data;
  const pageButton = (n) => pages[n - 1] && <button className="link" onClick={() => setPage(n)}>See page {n}</button>;
  return (
    <Step number={4} title={student.details.name ?? `Student ${student.number}`} test={test} back={`/tests/${id}/check`}>
      <p className="total"><strong>{score.total} out of {score.maximum}</strong> ({score.percentage}%)</p>
      <p className="hint">These marks are not final. Changing and approving marks comes in the next step of building this app.</p>
      {unmatched.map((u, i) => <p className="warn big" key={i}>Page {u.page} has an answer that does not match any question: {u.note}</p>)}
      <ul className="questions">
        {score.rows.map((r) => {
          const a = r.picked === null ? null : r.attempts[r.picked];
          return (
            <li key={r.questionId} className={r.flags.length ? 'has-warning' : undefined}>
              <h2>Question {r.label}<small>{r.marks ?? '?'} out of {r.maxMarks}</small></h2>
              {r.flags.map((f) => <p className="warn" key={f}>{FLAGS[f]}{f === 'unsure' && ` ${a.reviewReason}`}</p>)}
              {!a && <p>{EMPTY[r.status]}</p>}
              {a && (
                <>
                  <p className="text"><strong>Student wrote:</strong> {a.work}</p>
                  <ul className="steps">{a.steps.map((s, i) => <li key={i}><span>{s.step}: {s.reason}</span><strong>{s.marks}/{s.outOf}</strong></li>)}</ul>
                  {a.mistake && <p className="text"><strong>Mistake:</strong> {a.mistake}</p>}
                  {a.correctMethod && <p className="text"><strong>Correct method:</strong> {a.correctMethod}</p>}
                  <p className="text"><strong>Feedback:</strong> {a.feedback}</p>
                </>
              )}
              {[...new Set(r.attempts.map((t) => t.page))].map((n) => <span key={n}>{pageButton(n)}</span>)}
            </li>
          );
        })}
      </ul>
      {page > 0 && <PageViewer testId={id} page={pages[page - 1]} number={page} onClose={() => setPage(0)} />}
    </Step>
  );
}
