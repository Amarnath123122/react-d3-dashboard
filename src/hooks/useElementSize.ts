import { useEffect, useRef, useState } from 'react';
import type { Size } from '../types/chart';

/**
 * Measures an element's content box with a ResizeObserver.
 * Updates are batched to one per animation frame and skipped when the
 * rounded size is unchanged, so charts only redraw on real size changes.
 */
export function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let frame = 0;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const width = Math.round(entry.contentRect.width);
        const height = Math.round(entry.contentRect.height);
        setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
      });
    });

    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return [ref, size] as const;
}
