import { useId, useState } from 'react';

export function Field({ label, hint, type = 'text', ...props }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const secret = type === 'password';
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input">
        <input id={id} type={secret && shown ? 'text' : type} aria-describedby={hint ? `${id}-hint` : undefined} required {...props} />
        {secret && (
          <button type="button" className="show" onClick={() => setShown(!shown)} aria-label={`${shown ? 'Hide' : 'Show'} ${label.toLowerCase()}`}>
            {shown ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
    </div>
  );
}
