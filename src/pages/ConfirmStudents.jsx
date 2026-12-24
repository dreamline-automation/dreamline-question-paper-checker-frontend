import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PageImage, PageViewer, warningText } from '../components/Pages.jsx';
import { Opening, Step } from '../components/Step.jsx';
import { useTest } from '../components/useTest.js';

export function ConfirmStudents() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, busy, working, load, change } = useTest(id);
  const [openId, setOpenId] = useState('');

  if (!data) return <Opening error={error} retry={load} />;

  const back = `/tests/${id}/answers`;
  const pages = data.pages.filter((p) => p.kind === 'answers');
  const number = new Map(pages.map((p, i) => [p.id, i + 1]));
  const groups = [];
  pages.forEach((p, i) => {
    if (i === 0 || p.startsStudent) groups.push([]);
    groups.at(-1).push(p);
  });
  const open = pages.find((p) => p.id === openId);
  const bad = pages.filter((p) => p.warnings.length).length;
  const setStart = (page, startsStudent) => change(`/pages/${page.id}`, { method: 'PATCH', body: { startsStudent } });
  const confirm = async () => {
    const ok = data.test.studentsConfirmed
      || (await change('/students', { method: 'POST', body: { groups: groups.map((g) => g.map((p) => p.id)) } }));
    if (ok) navigate(`/tests/${id}/check`);
  };

  return (
    <Step number={2} title="Which pages belong to which student?" test={data.test} back={back}>
      <p>Look at every page. If a page is the first page of another student, press <strong>New student starts here</strong>.</p>
      {groups.length === 1 && pages.length > 1 && <p className="warn big">All pages are now together as 1 student. If there are more students, mark where each one starts.</p>}
      {bad > 0 && (
        <p className="warn big">
          {bad === 1 ? '1 page may be hard to read.' : `${bad} pages may be hard to read.`} Look for yellow. For a better photo, go back, delete the page and upload it again.
        </p>
      )}
      {groups.map((group, g) => (
        <section className="student" key={group[0].id}>
          <h2>Student {g + 1}<small>{group.length === 1 ? '1 page' : `${group.length} pages`}</small></h2>
          <ol className="pages">
            {group.map((p, i) => (
              <li key={p.id} className={p.warnings.length ? 'has-warning' : undefined}>
                <button className="preview" onClick={() => setOpenId(p.id)}>
                  <PageImage testId={id} page={p} alt={`Open page ${number.get(p.id)}`} />
                  <strong>Page {number.get(p.id)}</strong>
                </button>
                {p.warnings.length > 0 && <p className="warn">{warningText(p)}</p>}
                {i > 0 && <button className="mark" disabled={busy} onClick={() => setStart(p, true)}>New student starts here</button>}
                {i === 0 && g > 0 && <button className="mark" disabled={busy} onClick={() => setStart(p, false)}>Join to student before</button>}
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
