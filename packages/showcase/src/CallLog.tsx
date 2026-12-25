import { useEffect, useState } from 'react';

import { listenForCalls } from './calls';
import type { Call } from './calls';

const KEPT = 100;

/** The callbacks the kits have called, newest first. */
export function CallLog() {
  const [calls, setCalls] = useState<Call[]>([]);
  useEffect(
    () => listenForCalls((call) => setCalls((earlier) => [call, ...earlier].slice(0, KEPT))),
    [],
  );
  return (
    <section className="log" aria-label="Kald">
      <h2>
        Kald
        {calls.length > 0 && (
          <button type="button" onClick={() => setCalls([])}>
            Ryd
          </button>
        )}
      </h2>
      {calls.length === 0 ? (
        <p>Brug eksemplet, så vises det, pakken melder tilbage.</p>
      ) : (
        <ol reversed>
          {calls.map(({ kit, name, args }, index) => (
            <li key={calls.length - index}>
              <span>{kit}</span>
              <code>
                {name}({args})
              </code>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
