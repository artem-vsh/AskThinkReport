import { useEffect, useState } from "react";

export function usePolling<T>(load: () => Promise<T>, intervalMs: number, initialValue: T) {
  const [value, setValue] = useState(initialValue);
  const [isPolling, setIsPolling] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function tick() {
      setIsPolling(true);
      try {
        const nextValue = await load();
        if (isMounted) {
          setValue(nextValue);
        }
      } finally {
        if (isMounted) {
          setIsPolling(false);
        }
      }
    }

    void tick();
    const handle = window.setInterval(() => void tick(), intervalMs);

    return () => {
      isMounted = false;
      window.clearInterval(handle);
    };
  }, [intervalMs, load]);

  return { value, isPolling };
}
