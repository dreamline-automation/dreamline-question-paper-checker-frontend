import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api/client.js';
import { Field } from '../components/Field.jsx';
import { PageViewer } from '../components/Pages.jsx';
import { Opening, Step } from '../components/Step.jsx';

const FLAGS = {
  notChecked: 'Not checked yet',
  answeredTwice: 'Answered more than once. Please choose which answer counts.',
  onlyCrossedOut: 'The only answer is crossed out, so it is not counted.',
  unreadable: 'Needs teacher review: the writing cannot be read. Please enter the marks.',
  partlyReadable: 'Needs teacher review: some writing is not clear.',
  unsure: 'Needs teacher review:',
  extraAttempt: 'Extra question. It is not counted.',
};
const EMPTY = { notAttempted: 'Not answered', notNeeded: 'Not needed (other choice answered)' };
const DETAILS = [['name', 'Student name', 80], ['className', 'Class', 30], ['subject', 'Subject', 60], ['testNumber', 'Test number', 30]];

function Details({ details, busy, onSave }) {
  const [open, setOpen] = useState(!details.confirmed);
  if (!open) {
    return (
      <section className="card">
        <p><strong>{details.name}</strong>{details.rollNo && `, Roll number ${details.rollNo}`}</p>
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
      <p className="hint">These were read from the answer sheet. Please check them and fill in anything missing.</p>
      {DETAILS.map(([name, label, max]) => <Field key={name} name={name} label={label} maxLength={max} defaultValue={details[name]} />)}
      <Field name="rollNo" label="Roll number (if two students have the same name)" maxLength={30} required={false} defaultValue={details.rollNo} />
      <button className="btn" disabled={busy}>Details are correct</button>
      {details.confirmed && <button type="button" className="btn quiet" onClick={() => setOpen(false)}>Cancel</button>}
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
        <input name="marks" type="number" inputMode="decimal" step="0.25" min="0" max={row.maxMarks} defaultValue={row.marks ?? ''} required />
      </label>
      <label>Mistake<textarea name="mistake" rows="3" maxLength={3000} defaultValue={row.mistake} /></label>
      <label>Correct method<textarea name="correctMethod" rows="4" maxLength={3000} defaultValue={row.correctMethod} /></label>
      <label>Feedback<textarea name="feedback" rows="3" maxLength={3000} defaultValue={row.feedback} /></label>
      <button className="btn" disabled={busy}>Save</button>
      <button type="button" className="btn quiet" onClick={onCancel}>Cancel</button>
    </form>
  );
}

function Question({ row, busy, editing, onEdit, onChange, pageButton }) {
  const picked = row.picked === null ? null : row.attempts[row.picked];
  const several = row.attempts.length > 1;
  const extra = row.status === 'extra';
  if (editing) {
    return <><h2>Question {row.label}</h2><ChangeMarks row={row} busy={busy} onSave={onChange} onCancel={() => onEdit(null)} /></>;
  }
  return (
    <>
      <h2>Question {row.label}<small>{row.marks ?? '?'} out of {row.maxMarks}{row.changed && ', changed by teacher'}</small></h2>
      {row.reviewed && !row.needsReview && <p className="soft">✓ Reviewed</p>}
      {row.flags.filter((f) => row.needsReview || f === 'extraAttempt').map((f) => <p className={row.needsReview ? 'warn' : 'soft'} key={f}>{FLAGS[f]}{f === 'unsure' && ` ${picked.reviewReason}`}</p>)}
      {EMPTY[row.status] && <p>{EMPTY[row.status]}</p>}
      {several && (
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
      <div className="row">
        {row.needsReview && row.marks !== null && <button className="btn" disabled={busy} onClick={() => onChange({})}>Marks are correct</button>}
        {extra
          ? <button className="btn quiet" disabled={busy} onClick={() => onChange({ preferred: true })}>Count this instead</button>
          : <button className="btn quiet" disabled={busy} onClick={() => onEdit(row.questionId)}>{row.marks === null ? 'Enter marks' : 'Change'}</button>}
      </div>
    </>
  );
}

export function StudentResult() {
  const { id, studentId } = useParams();
  const path = `/tests/${id}/students/${studentId}`;
  const [data, setData] = useState(null);
  const [pages, setPages] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [page, setPage] = useState(0);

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
  if (!data) return <Opening error={error} retry={load} />;

  const { test, student, score, unmatched, approved, resultId } = data;
  const { details } = student;
  const back = `/tests/${id}/check`;
  const pageButton = (n) => pages[n - 1] && <button className="link" onClick={() => setPage(n)}>See page {n}</button>;
  const left = score.needsReview;
  return (
    <Step number={approved ? 5 : 4} title={details.name || `Student ${student.number}`} test={test} back={back}>
      <p className="total"><strong>{score.total} out of {score.maximum}</strong> ({score.percentage}%)</p>
      {approved && (
        <div className="done">
          <p><strong>Approved. The report is ready.</strong></p>
          <a className="btn" href={`/api/results/${resultId}/report`} download>Download report</a>
          <Link className="btn quiet" to={back}>Next student</Link>
        </div>
      )}
      <Details key={details.confirmed} details={details} busy={busy} onSave={(d) => send('/details', 'PUT', d)} />
      {unmatched.map((u, i) => <p className="warn big" key={i}>Page {u.page} has an answer that does not match any question: {u.note}</p>)}
      {left > 0 && <p className="warn big">{left === 1 ? '1 question needs' : `${left} questions need`} your review.</p>}
      <ul className="questions">
        {score.rows.map((r) => (
          <li key={r.questionId} className={r.needsReview ? 'has-warning' : undefined}>
            <Question row={r} busy={busy} editing={editing === r.questionId} onEdit={setEditing} pageButton={pageButton}
              onChange={(body) => send(`/questions/${r.questionId}`, 'PATCH', body)} />
          </li>
        ))}
      </ul>
      {page > 0 && <PageViewer testId={id} page={pages[page - 1]} number={page} onClose={() => setPage(0)} />}
      <div className="next">
        {error && <p className="error" role="alert">{error}</p>}
        {!approved && (
          <>
            <button className="btn" disabled={busy || left > 0 || !details.confirmed || editing !== null} onClick={() => send('/approve', 'POST')}>Approve and make report</button>
            {!details.confirmed && <p className="hint">First check the student details at the top.</p>}
            {left > 0 && <p className="hint">First go through the questions marked in yellow.</p>}
          </>
        )}
      </div>
    </Step>
  );
}
