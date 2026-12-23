import type { ReactNode } from 'react';

import type { View, Width } from './address';
import { KITS } from './kits';
import type { Theme } from './kits';
import { ViewLink } from './ViewLink';

const WIDTHS: Array<[Width, string]> = [
  ['fit', 'Tilpas'],
  ['desktop', '1280'],
  ['mobile', '390'],
];
const THEMES: Array<[Theme, string]> = [
  ['light', 'Lyst'],
  ['dark', 'Mørkt'],
];

/** What the example is shown with. Kits are switched on and off; the last one stays. */
export function Choices({ view }: { view: View }) {
  const toggle = (key: string): View => {
    const others = view.kits.filter((kit) => kit !== key);
    if (!view.kits.includes(key)) return { ...view, kits: [...view.kits, key] };
    return others.length > 0 ? { ...view, kits: others } : view;
  };
  return (
    <div className="choices">
      <Group label="Pakker">
        {KITS.map(({ key, title }) => (
          <ViewLink key={key} view={toggle(key)} isCurrent={view.kits.includes(key)}>
            {title}
          </ViewLink>
        ))}
      </Group>
      <Group label="Bredde">
        {WIDTHS.map(([width, title]) => (
          <ViewLink key={width} view={{ ...view, width }} isCurrent={width === view.width}>
            {title}
          </ViewLink>
        ))}
      </Group>
      <Group label="Tema">
        {THEMES.map(([theme, title]) => (
          <ViewLink key={theme} view={{ ...view, theme }} isCurrent={theme === view.theme}>
            {title}
          </ViewLink>
        ))}
      </Group>
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="choice" role="group" aria-label={label}>
      <span aria-hidden>{label}</span>
      {children}
    </div>
  );
}
