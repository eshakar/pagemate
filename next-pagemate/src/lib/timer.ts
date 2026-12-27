import { useEffect, useState } from 'react';

/** The current time, updated a few times a second while `isTicking`. */
export function useNow(isTicking: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isTicking) return;
    const update = () => setNow(Date.now());
    const timer = setInterval(update, 250);
    // Browsers slow down timers in hidden tabs, so catch up as soon as the tab is back.
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [isTicking]);
  return now;
}

export function formatTime(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
