import { useState } from 'react';

export const pauseDelayMs = 1200;

// Caps Lock replaces the label but keeps the active input source and its color.
export function useInputPreview(initialSource, capsIndex) {
  const [source, setSource] = useState(initialSource);
  const [capsLock, setCapsLock] = useState(false);
  function select(i) {
    if (i === capsIndex) {
      setCapsLock(on => !on);
    } else {
      setSource(i);
      setCapsLock(false);
    }
  }
  return { source, capsLock, current: capsLock ? capsIndex : source, select };
}
