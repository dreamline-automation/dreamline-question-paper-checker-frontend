import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useSession } from '../components/Session.jsx';
import { Opening, Step } from '../components/Step.jsx';
import { useStart } from '../components/useStart.js';
import { useTest } from '../components/useTest.js';
import { Working } from '../components/Working.jsx';

const labelsOf = (questions) => new Map(questions.map((q) => [q.id, q.label]));
const toLabels = (choices, questions) => {
  const label = labelsOf(questions);
  return choices.map((c) => ({ choose: c.choose, options: c.options.map((o) => o.map((id) => label.get(id))) }));
};
const optionsText = (options) => options.map((o) => o.join(' + ')).join(' / ');
const readOptions = (value) => value.split(' / ').map((o) => o.split(' + ').map((l) => l.trim()).filter(Boolean)).filter((o) => o.length);

function QuestionForm({ question, busy, onSave, onCancel, onDelete }) {
  return (
    <form className="edit" onSubmit={(e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.currentTarget));
      onSave({ id: question.id, label: f.label, text: f.text, maxMarks: Number(f.maxMarks), answer: f.answer, marking: f.marking, issues: [] });
    }}>
      <div className="two">
        <label>Question number<input name="label" defaultValue={question.label} maxLength={30} required /></label>
        <label>Marks<input name="maxMarks" type="number" inputMode="decimal" step="0.25" min="0.25" max="200" defaultValue={question.maxMarks ?? ''} required /></label>
      </div>
      <label>Question<textarea name="text" rows="4" defaultValue={question.text} /></label>
      <label>Correct answer<textarea name="answer" rows="3" defaultValue={question.answer} required /></label>
      <label>How to give marks<textarea name="marking" rows="3" defaultValue={question.marking} /></label>
      <button className="btn" disabled={busy}>Save</button>
      <div className="row">
        <button type="button" className="btn quiet" onClick={onCancel}>Cancel</button>
        {onDelete && <button type="button" className="btn quiet" onClick={onDelete}>Delete</button>}
      </div>
    </form>
  );
}

function ChoiceForm({ choice, busy, onSave, onCancel, onDelete }) {
  return (
    <form className="edit" onSubmit={(e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.currentTarget));
      onSave({ choose: Number(f.choose), options: readOptions(f.options) });
    }}>
      <label>How many must be answered<input name="choose" type="number" inputMode="numeric" min="1" defaultValue={choice.choose} required /></label>
      <label>Questions to choose from<input name="options" defaultValue={optionsText(choice.options)} required /></label>
      <p className="hint">Put / between choices, with a space on both sides. For example: 5 / 5 OR. If one choice has two parts: 6(a) + 6(b) / 7</p>
      <button className="btn" disabled={busy}>Save</button>
      <div className="row">
        <button type="button" className="btn quiet" onClick={onCancel}>Cancel</button>
        {onDelete && <button type="button" className="btn quiet" onClick={onDelete}>Delete</button>}
      </div>
    </form>
  );
}

export function ConfirmKey() {
  const { id } = useParams();
  const navigate = useNavigate();
  const canChange = useSession().user.role === 'admin';
  const { data, error, busy, load, change } = useTest(id);
  const [editing, setEditing] = useState(null); // "q3", "new", "c0" or "cnew"
  const read = () => change('/read-paper', { method: 'POST' });
  const { job, questions, choices, confirmed, total, printedTotal } = data?.paper ?? {};
  useStart(data && !questions.length && !job?.status?.match(/failed|waiting|working/), read);
  if (!data) return <Opening error={error} retry={load} />;

  if (!questions.length) {
    return (
      <Step number={1} title="Reading question paper" test={data.test} back={`/tests/${id}/paper`}>
        {error ? <Working job={{ status: 'failed', message: error }} retry={read} busy={busy} /> : (
          <Working job={job} retry={read} busy={busy} text="Reading the question paper and answer key."
            hint="This can take a few minutes. You can upload answer sheets meanwhile, or come back later." />
        )}
        <Link className="btn quiet" to={`/tests/${id}/answers`}>Upload answer sheets</Link>
      </Step>
    );
  }

  const save = async (nextQuestions, nextChoices) => {
    const ok = await change('/key', { method: 'PUT', body: { confirm: false, questions: nextQuestions, choices: nextChoices } });
    if (ok) setEditing(null);
    return ok;
  };
  const named = toLabels(choices, questions);
  const saveQuestion = (q) => {
    const old = questions.find((x) => x.id === q.id);
    const next = old ? questions.map((x) => (x === old ? q : x)) : [...questions, q];
    // Keep choices correct when a question number is changed.
    const renamed = named.map((c) => ({ ...c, options: c.options.map((o) => o.map((l) => (old && l === old.label ? q.label.trim() : l))) }));
    return save(next, renamed);
  };
  const deleteQuestion = (q) => {
    if (!window.confirm(`Delete question ${q.label}?`)) return;
    const left = named
      .map((c) => ({ ...c, options: c.options.map((o) => o.filter((l) => l !== q.label)).filter((o) => o.length) }))
      .filter((c) => c.options.length > c.choose);
    save(questions.filter((x) => x !== q), left);
  };
  const saveChoice = (index) => (c) => save(questions, index < named.length ? named.map((x, i) => (i === index ? c : x)) : [...named, c]);

  const noMarks = questions.filter((q) => !q.maxMarks);
  const noAnswer = questions.filter((q) => !q.answer);
  const next = async () => (confirmed || (await change('/use-key', { method: 'POST' }))) && navigate(`/tests/${id}/answers`);

  return (
    <Step number={1} title="Answers and marks" test={data.test} back={`/tests/${id}/paper`}>
      <p>Papers will be checked with these answers. {canChange ? 'You can change them if you want to.' : 'You do not have to check them.'}</p>
      <p className="total"><strong>Total: {total} marks</strong></p>
      {printedTotal !== null && printedTotal !== total && (
        <p className="warn big">The paper says {printedTotal} marks, but the questions add up to {total}. {canChange ? 'Please check the marks and choices.' : 'Please tell the admin.'}</p>
      )}
      {noMarks.length > 0 && (
        <p className="warn big">No marks for question {noMarks.map((q) => q.label).join(', ')}. {canChange ? 'Please press Change and enter them.' : 'The admin must enter them.'}</p>
      )}
      {noAnswer.length > 0 && (
        <p className="warn big">The answer key has no answer for question {noAnswer.map((q) => q.label).join(', ')}. {canChange ? 'Please press Change and enter it.' : 'The admin must enter it.'}</p>
      )}

      <ul className="questions">
        {questions.map((q) => (
          <li key={q.id} className={q.maxMarks && q.answer ? undefined : 'has-warning'}>
            {editing === q.id ? (
              <QuestionForm question={q} busy={busy} onSave={saveQuestion} onCancel={() => setEditing(null)}
                onDelete={questions.length > 1 ? () => deleteQuestion(q) : null} />
            ) : (
              <>
                <h2>Question {q.label}<small>{q.maxMarks ? `${q.maxMarks} marks` : 'Marks missing'}</small></h2>
                <p className="text">{q.text}</p>
                <p className="text"><strong>Answer:</strong> {q.answer || 'Missing'}</p>
                {q.marking && <p className="text soft">{q.marking}</p>}
                {q.issues.map((issue, i) => <p className="text soft" key={i}><strong>Note:</strong> {issue}</p>)}
                {canChange && <button className="btn quiet" disabled={busy} onClick={() => setEditing(q.id)}>Change</button>}
              </>
            )}
          </li>
        ))}
        {editing === 'new' && (
          <li><QuestionForm question={{ label: '', text: '', answer: '', marking: '' }} busy={busy} onSave={saveQuestion} onCancel={() => setEditing(null)} /></li>
        )}
      </ul>
      {canChange && editing !== 'new' && <button className="btn quiet" onClick={() => setEditing('new')}>Add a missing question</button>}

      <h2>Choices for students</h2>
      {!named.length && <p>None. Students must answer every question.</p>}
      <ul className="questions">
        {named.map((c, i) => (
          <li key={i}>
            {editing === `c${i}` ? (
              <ChoiceForm choice={c} busy={busy} onSave={saveChoice(i)} onCancel={() => setEditing(null)}
                onDelete={() => save(questions, named.filter((_, n) => n !== i))} />
            ) : (
              <>
                <p>Answer any <strong>{c.choose}</strong> of: <strong>{optionsText(c.options)}</strong></p>
                {canChange && <button className="btn quiet" disabled={busy} onClick={() => setEditing(`c${i}`)}>Change</button>}
              </>
            )}
          </li>
        ))}
        {editing === 'cnew' && (
          <li><ChoiceForm choice={{ choose: 1, options: [] }} busy={busy} onSave={saveChoice(named.length)} onCancel={() => setEditing(null)} /></li>
        )}
      </ul>
      {canChange && editing !== 'cnew' && <button className="btn quiet" onClick={() => setEditing('cnew')}>Add a choice</button>}

      <div className="next">
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy || noMarks.length > 0 || noAnswer.length > 0 || editing !== null} onClick={next}>Next</button>
      </div>
    </Step>
  );
}
