import { useState } from 'react';
import { Field } from './Field.jsx';

const plain = (v) => String(v ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
const classOf = (v) => /\d+/.exec(String(v ?? ''))?.[0];

// The student is chosen from the academy's list. If the list is not there, or the student is not in it, the name is typed.
export function StudentPicker({ students, details }) {
  const known = students.find((s) => s.id === details.rollNo);
  const inClass = students.filter((s) => s === known || !classOf(details.className) || classOf(s.className) === classOf(details.className));
  const list = (inClass.length ? inClass : students).toSorted((a, b) => a.name.localeCompare(b.name));
  const same = list.filter((s) => plain(s.name) === plain(details.name));
  const [id, setId] = useState(known?.id ?? (details.confirmed ? 'other' : same.length === 1 ? same[0].id : ''));
  const typed = !list.length || id === 'other';
  const chosen = list.find((s) => s.id === id);

  return (
    <>
      {list.length > 0 && (
        <div className="field">
          <label htmlFor="student">Student</label>
          <div className="input">
            <select id="student" value={id} onChange={(e) => setId(e.target.value)} required>
              <option value="">Choose the student</option>
              {list.map((s) => <option key={s.id} value={s.id}>{s.name}, Class {s.className} ({s.id})</option>)}
              <option value="other">Not in this list</option>
            </select>
          </div>
          {details.name && !details.confirmed && <p className="hint">Name on the answer sheet: {details.name}</p>}
        </div>
      )}
      {typed ? (
        <>
          <Field name="name" label="Student name" maxLength={80} defaultValue={details.name} />
          <Field name="rollNo" label="Roll number (if two students have the same name)" maxLength={30} required={false} defaultValue={known ? '' : details.rollNo} />
        </>
      ) : chosen && (
        <>
          <input type="hidden" name="name" value={chosen.name} />
          <input type="hidden" name="rollNo" value={chosen.id} />
        </>
      )}
    </>
  );
}
