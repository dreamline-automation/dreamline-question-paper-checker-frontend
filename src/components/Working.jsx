// A wait of unknown length, or a problem with "Try Again".
export function Working({ job, text, hint, retry, busy }) {
  if (job?.status === 'failed') {
    return (
      <div className="error" role="alert">
        <p>{job.message}</p>
        <button className="btn" disabled={busy} onClick={retry}>Try Again</button>
      </div>
    );
  }
  return (
    <div className="progress" role="status">
      <p><strong>{text}</strong></p>
      <progress />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
