import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api/client.js';
import { Field } from '../components/Field.jsx';
import { PageImage, PageViewer } from '../components/Pages.jsx';
import { Report } from '../components/Report.jsx';
import { useSession } from '../components/Session.jsx';
import { StudentPicker } from '../components/StudentPicker.jsx';
import { Opening, Step } from '../components/Step.jsx';

const FLAGS = {
  notChecked: 'Not checked yet',
  answeredTwice: 'Answered more than once. Only one answer is counted.',
  onlyCrossedOut: 'The only answer is crossed out, so it is not counted.',
  unreadable: 'The writing cannot be read, so it gets no marks.',
  partlyReadable: 'Some writing is not clear. Only the clear part gets marks.',
  unsure: 'Note:',
  extraAttempt: 'Extra question. It is not counted.',
};
const EMPTY = { notAttempted: 'Not answered', notNeeded: 'Not needed (other choice answered)' };
const DETAILS = [['className', 'Class', 30], ['subject', 'Subject', 60], ['testNumber', 'Test name or number', 60]];

function Details({ students, details, firstPage, approved, busy, error, onSave }) {
  const [open, setOpen] = useState(!approved);
  if (!open) {
    return (
      <section className="card">
        <p><strong>{details.name}</strong>{details.rollNo && ` (${details.rollNo})`}</p>
        <p>Class {details.className}, {details.subject}, Test {details.testNumber}</p>
        <button className="btn quiet" onClick={() => setOpen(true)}>Change details</button>
      </section>
    );
  }
  return (
    <form className="card" onSubmit={async (e) => {
      e.preventDefault();
      if (await onSave(Object.fromEntries(new FormData(e.currentTarget)))) setOpen(false);
    }}>
      <h2>Student details</h2>
      <p className="hint">Please check these and fill in anything missing.</p>
      {firstPage}
      <StudentPicker students={students} details={details} />
      {DETAILS.map(([name, label, max]) => <Field key={name} name={name} label={label} maxLength={max} defaultValue={details[name]} />)}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Please wait…' : 'Make report'}</button>
      {approved && <button type="button" className="btn quiet" onClick={() => setOpen(false)}>Cancel</button>}
    </form>
  );
}

function ChangeMarks({ row, busy, onSave, onCancel }) {
  return (
    <form className="edit" onSubmit={(e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.currentTarget));
      const body = {};
      if (f.marks !== '' && Number(f.marks) !== row.marks) body.marks = Number(f.marks);
      for (const name of ['mistake', 'correctMethod', 'feedback']) if (f[name].trim() !== row[name].trim()) body[name] = f[name];
      onSave(body);
    }}>
      <label>Marks out of {row.maxMarks}
        <input name="marks" type="number" inputMode="decimal" step="0.25" min="0" max={row.maxMarks} defaultValue={row.marks} required />
      </label>
      <label>Mistake<textarea name="mistake" rows="3" maxLength={3000} defaultValue={row.mistake} /></label>
      <label>Correct method<textarea name="correctMethod" rows="4" maxLength={3000} defaultValue={row.correctMethod} /></label>
      <label>Feedback<textarea name="feedback" rows="3" maxLength={3000} defaultValue={row.feedback} /></label>
      <button className="btn" disabled={busy}>Save</button>
      <button type="button" className="btn quiet" onClick={onCancel}>Cancel</button>
    </form>
  );
}

function Question({ row, busy, canChange, editing, onEdit, onChange, pageButton }) {
  const picked = row.picked === null ? null : row.attempts[row.picked];
  const several = row.attempts.length > 1;
  const extra = row.status === 'extra';
  if (editing) {
    return <><h2>Question {row.label}</h2><ChangeMarks row={row} busy={busy} onSave={onChange} onCancel={() => onEdit(null)} /></>;
  }
  return (
    <>
      <h2>Question {row.label}<small>{row.marks} out of {row.maxMarks}{row.changed && ', changed by admin'}</small></h2>
      {row.flags.map((f) => <p className="soft" key={f}>{FLAGS[f]}{f === 'unsure' && ` ${picked.reviewReason}`}</p>)}
      {EMPTY[row.status] && <p>{EMPTY[row.status]}</p>}
      {several && canChange && (
        <fieldset className="pick">
          <legend>Which answer counts?</legend>
          {row.attempts.map((a, i) => (
            <label key={i}>
              <input type="radio" name={`pick-${row.questionId}`} checked={row.picked === i} disabled={busy} onChange={() => onChange({ picked: i })} />
              Answer {i + 1}, page {a.page}{a.crossedOut && ', crossed out'}
            </label>
          ))}
        </fieldset>
      )}
      {picked && (
        <>
          <p className="text"><strong>Student wrote:</strong> {picked.work}</p>
          <ul className="steps">{picked.steps.map((s, i) => <li key={i}><span>{s.step}: {s.reason}</span><strong>{s.marks}/{s.outOf}</strong></li>)}</ul>
        </>
      )}
      {row.mistake && <p className="text"><strong>Mistake:</strong> {row.mistake}</p>}
      {row.correctMethod && <p className="text"><strong>Correct method:</strong> {row.correctMethod}</p>}
      {row.feedback && <p className="text"><strong>Feedback:</strong> {row.feedback}</p>}
      {[...new Set(row.attempts.map((t) => t.page))].map((n) => <span key={n}>{pageButton(n)}</span>)}
      {canChange && (extra
        ? <button className="btn quiet" disabled={busy} onClick={() => onChange({ preferred: true })}>Count this instead</button>
        : <button className="btn quiet" disabled={busy} onClick={() => onEdit(row.questionId)}>Change</button>)}
    </>
  );
}

export function StudentResult() {
  const { id, studentId } = useParams();
  const canChange = useSession().user.role === 'admin';
  const path = `/tests/${id}/students/${studentId}`;
  const [data, setData] = useState(null);
  const [pages, setPages] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [page, setPage] = useState(0);
  const [students, setStudents] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const [result, test] = await Promise.all([api(path), api(`/tests/${id}`)]);
      setPages(result.student.pages.map((p) => test.pages.find((x) => x.id === p)));
      setData(result);
    } catch (err) {
      setError(err.message);
    }
  }, [id, path]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api('/students').then((r) => setStudents(r.students), () => setStudents([])); // without the list, the name is typed
  }, []);

  const send = async (rest, method, body) => {
    setBusy(true);
    setError('');
    try {
      setData(await api(`${path}${rest}`, { method, body }));
      setEditing(null);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  if (!data || !students) return <Opening error={error} retry={load} />;

  const { test, student, score, unmatched, approved, resultId } = data;
  const { details } = student;
  const back = `/tests/${id}/check`;
  const pageButton = (n) => pages[n - 1] && <button className="link" onClick={() => setPage(n)}>See page {n}</button>;
  return (
    <Step number={approved ? 5 : 4} title={details.name || `Student ${student.number}`} test={test} back={back}>
      <p className="total"><strong>{score.total} out of {score.maximum}</strong> ({score.percentage}%)</p>
      {approved && (
        <div className="done">
          <p><strong>The report is ready.</strong></p>
          <Report key={student.id} resultId={resultId} name={`${details.name} - ${details.subject} - Test ${details.testNumber}`} />
          <Link className="btn quiet" to={back}>Next student</Link>
        </div>
      )}
      <Details key={approved} students={students} details={details} approved={approved} busy={busy || editing !== null} error={editing === null && error}
        firstPage={pages[0] && (
          <button type="button" className="preview first" onClick={() => setPage(1)}>
            <PageImage testId={id} page={pages[0]} alt="First page of the answer sheet" />
            <strong>Tap to read the name on the first page</strong>
          </button>
        )}
        onSave={async (d) => (await send('/details', 'PUT', d)) && send('/approve', 'POST')} />
      {unmatched.map((u, i) => <p className="warn big" key={i}>Page {u.page} has an answer that does not match any question: {u.note}</p>)}
      {!approved && score.hardToRead > 0 && (
        <p className="warn big">{score.hardToRead === 1 ? '1 answer is' : `${score.hardToRead} answers are`} hard to read. If you can take a clearer photo, go back to the answer sheets, change the page and check again. Otherwise continue.</p>
      )}
      <details className="all" open={canChange}>
        <summary>See all questions</summary>
        <ul className="questions">
          {score.rows.map((r) => (
            <li key={r.questionId}>
              <Question row={r} busy={busy} canChange={canChange} editing={editing === r.questionId} onEdit={setEditing} pageButton={pageButton}
                onChange={(body) => send(`/questions/${r.questionId}`, 'PATCH', body)} />
            </li>
          ))}
        </ul>
      </details>
      {page > 0 && <PageViewer testId={id} page={pages[page - 1]} number={page} onClose={() => setPage(0)} />}
      {editing !== null && error && <p className="error" role="alert">{error}</p>}
    </Step>
  );
}
