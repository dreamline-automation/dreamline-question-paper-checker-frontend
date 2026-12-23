import { useEffect, useRef } from 'react';

// Starts a piece of work once, as soon as "when" becomes true.
export function useStart(when, start) {
  const started = useRef(false);
  useEffect(() => {
    if (!when || started.current) return;
    started.current = true;
    start();
  });
}
