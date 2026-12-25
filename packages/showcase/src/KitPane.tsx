import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import { toAddress } from './address';
import type { View, Width } from './address';
import type { KitEntry } from './kits';

const SIZES: Record<Exclude<Width, 'fit'>, { width: number; height: number }> = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 390, height: 800 },
};

/** One kit in a window of its own. A fixed size is scaled down to fit, but is real inside. */
export function KitPane({ entry, view }: { entry: KitEntry; view: View }) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!stage.current) return undefined;
    const observer = new ResizeObserver(([{ contentRect }]) => setBox(contentRect));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  const theme = entry.hasDark ? view.theme : 'light';
  const address = toAddress({ ...view, theme, width: 'fit', kits: [entry.key] });
  return (
    <section className="pane" aria-label={entry.title}>
      <h2>
        {entry.title}
        {theme !== view.theme && <small>Findes kun i lyst</small>}
      </h2>
      <div ref={stage} className="stage">
        <iframe
          // A new frame for each view: changing `src` would add a step to the browser's history.
          key={address}
          src={`./frame.html${address}`}
          title={`${view.fixture} i ${entry.title}`}
          style={sizeOf(view.width, box)}
        />
      </div>
    </section>
  );
}

function sizeOf(width: Width, box: { width: number; height: number }): CSSProperties {
  if (width === 'fit') return { width: '100%', height: '100%' };
  const size = SIZES[width];
  const scale = Math.min(1, box.width / size.width, box.height / size.height);
  return { ...size, position: 'absolute', transform: `scale(${scale})`, transformOrigin: '0 0' };
}
