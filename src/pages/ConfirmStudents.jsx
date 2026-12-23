import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { PageImage, PageViewer } from '../components/Pages.jsx';
import { Opening, Step } from '../components/Step.jsx';
import { useTest } from '../components/useTest.js';

export function ConfirmStudents() {
  const { id } = useParams();
  const { data, error, busy, working, load, change } = useTest(id);
  const [openId, setOpenId] = useState('');
  if (!data) return <Opening error={error} retry={load} />;

  const pages = data.pages.filter((p) => p.kind === 'answers');
  const number = new Map(pages.map((p, i) => [p.id, i + 1]));
  const groups = [];
  pages.forEach((p, i) => {
    if (i === 0 || p.startsStudent) groups.push([]);
    groups.at(-1).push(p);
  });
  const open = pages.find((p) => p.id === openId);
  const setStart = (page, startsStudent) => change(`/pages/${page.id}`, { method: 'PATCH', body: { startsStudent } });
  const confirm = () => change('/students', { method: 'POST', body: { groups: groups.map((g) => g.map((p) => p.id)) } });

  if (data.test.studentsConfirmed) {
    return (
      <Step number={2} title="Everything is saved" test={data.test} back={`/tests/${id}/answers`}>
        <p>{groups.length === 1 ? '1 student' : `${groups.length} students`}, {pages.length} pages.</p>
        <p>Checking papers will be added in the next step of building this app.</p>
        <Link className="btn" to="/">Go to home page</Link>
      </Step>
    );
  }

  return (
    <Step number={2} title="Which pages belong to which student?" test={data.test} back={`/tests/${id}/answers`}>
      <p>If a page is the first page of another student, press <strong>New student starts here</strong>.</p>
      {groups.map((group, g) => (
        <section className="student" key={group[0].id}>
          <h2>Student {g + 1}<small>{group.length === 1 ? '1 page' : `${group.length} pages`}</small></h2>
          <ol className="pages">
            {group.map((p, i) => (
              <li key={p.id}>
                <button className="preview" onClick={() => setOpenId(p.id)}>
                  <PageImage testId={id} page={p} alt={`Open page ${number.get(p.id)}`} />
                  <strong>Page {number.get(p.id)}</strong>
                </button>
                {i > 0 && <button className="mark" disabled={busy} onClick={() => setStart(p, true)}>New student starts here</button>}
                {i === 0 && g > 0 && <button className="mark" disabled={busy} onClick={() => setStart(p, false)}>Join to student {g}</button>}
              </li>
            ))}
          </ol>
        </section>
      ))}
      {open && <PageViewer testId={id} page={open} number={number.get(open.id)} onClose={() => setOpenId('')} />}
      <div className="next">
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy || working || !pages.length} onClick={confirm}>
          Yes, {groups.length === 1 ? 'this is 1 student' : `these are ${groups.length} students`}
        </button>
      </div>
    </Step>
  );
}
