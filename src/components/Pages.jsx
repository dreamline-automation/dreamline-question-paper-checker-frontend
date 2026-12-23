import { useEffect, useRef, useState } from 'react';

const WARNINGS = {
  blurred: 'Looks blurred',
  dark: 'Too dark',
  small: 'Photo is too small',
  blank: 'Looks blank',
  unclear: 'Writing is hard to read',
  cut: 'Some writing is cut off',
  sideways: 'Looks turned. Please rotate it',
};
export const warningText = (page) => page.warnings.map((w) => WARNINGS[w]).join('. ');

export function PageImage({ testId, page, full, alt }) {
  return (
    <span className="sheet">
      <img
        src={`/api/tests/${testId}/pages/${page.id}/image${full ? '?size=full' : ''}`}
        style={{ transform: `rotate(${page.rotation}deg)` }}
        alt={alt}
        loading={full ? 'eager' : 'lazy'}
      />
    </span>
  );
}

export function PageViewer({ testId, page, number, total, onClose, onMove }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  return (
    <dialog ref={dialog} className="viewer" onClose={onClose} aria-label={`Page ${number}`}>
      <button className="btn quiet" onClick={() => dialog.current.close()}>Close</button>
      <PageImage testId={testId} page={page} full alt={`Page ${number}`} />
      {page.warnings.length > 0 && <p className="warn">{warningText(page)}. If you cannot read it, delete it and upload a better photo.</p>}
      {onMove && total > 1 && (
        <form className="move" onSubmit={(e) => {
          e.preventDefault();
          onMove(Number(new FormData(e.currentTarget).get('place')) - 1);
          dialog.current.close();
        }}>
          <label htmlFor="place">Move to page number</label>
          <input id="place" name="place" type="number" inputMode="numeric" min="1" max={total} defaultValue={number} required />
          <button className="btn">Move</button>
        </form>
      )}
    </dialog>
  );
}

// Previews with move, rotate and delete.
export function PageGrid({ testId, kind, pages, busy, change }) {
  const [openId, setOpenId] = useState('');
  const mine = pages.filter((p) => p.kind === kind);
  const open = mine.findIndex((p) => p.id === openId);

  const move = (from, to) => {
    const ids = mine.map((p) => p.id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    return change('/order', { method: 'PUT', body: { kind, ids } });
  };
  const rotate = (p) => change(`/pages/${p.id}`, { method: 'PATCH', body: { rotation: (p.rotation + 90) % 360 } });
  const remove = (p, i) => window.confirm(`Delete page ${i + 1}?`) && change(`/pages/${p.id}`, { method: 'DELETE' });

  return (
    <>
      <ol className="pages">
        {mine.map((p, i) => (
          <li key={p.id} className={p.warnings.length ? 'has-warning' : undefined}>
            <button className="preview" onClick={() => setOpenId(p.id)}>
              <PageImage testId={testId} page={p} alt={`Open page ${i + 1}`} />
              <strong>Page {i + 1}</strong>
            </button>
            {p.warnings.length > 0 && <p className="warn">{warningText(p)}</p>}
            <div className="tools">
              <button disabled={busy || i === 0} onClick={() => move(i, i - 1)} aria-label={`Move page ${i + 1} earlier`}>←</button>
              <button disabled={busy || i === mine.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move page ${i + 1} later`}>→</button>
              <button disabled={busy} onClick={() => rotate(p)} aria-label={`Rotate page ${i + 1}`}>Rotate</button>
              <button disabled={busy} onClick={() => remove(p, i)} aria-label={`Delete page ${i + 1}`}>Delete</button>
            </div>
          </li>
        ))}
      </ol>
      {open >= 0 && (
        <PageViewer testId={testId} page={mine[open]} number={open + 1} total={mine.length}
          onClose={() => setOpenId('')} onMove={(to) => to !== open && move(open, to)} />
      )}
    </>
  );
}
