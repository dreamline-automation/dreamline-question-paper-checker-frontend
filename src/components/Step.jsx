import { Link } from 'react-router';

const TOTAL = 5;

export function Step({ number, title, test, back, children }) {
  return (
    <>
      <Link className="back" to={back}>← Back</Link>
      {test && <p className="which">Class {test.className}, {test.subject}, Test {test.testNumber}</p>}
      <p className="step">Step {number} of {TOTAL}</p>
      <h1>{title}</h1>
      {children}
    </>
  );
}

// Shown while a test is opening or when it could not be opened.
export function Opening({ error, retry }) {
  if (!error) return <p>Opening…</p>;
  return (
    <>
      <p className="error" role="alert">{error}</p>
      <button className="btn" onClick={retry}>Try again</button>
      <Link className="back" to="/">Go to home page</Link>
    </>
  );
}
