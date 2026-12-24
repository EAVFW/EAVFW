import type { KitPart } from '@eavfw/core/kit';
import { fixtures } from '@eavfw/kit-contract';

import { toAppAddress } from './address';
import type { View } from './address';
import { KITS } from './kits';
import { PART_TITLES } from './partTitles';
import { ViewLink } from './ViewLink';

const parts = Object.keys(PART_TITLES) as KitPart[];
const groups = [...new Set(parts.map((part) => PART_TITLES[part].group))];

/** Every part by group; the chosen one with its examples. */
export function PartList({ view }: { view: View }) {
  return (
    <nav className="parts" aria-label="Komponenter">
      <section>
        <h2>Hele appen</h2>
        <ul>
          {KITS.map(({ key, title }) => (
            <li key={key}>
              <a href={toAppAddress({ ...view, kits: [key] })}>{title}</a>
            </li>
          ))}
        </ul>
      </section>
      {groups.map((group) => (
        <section key={group}>
          <h2>{group}</h2>
          <ul>
            {parts
              .filter((part) => PART_TITLES[part].group === group)
              .map((part) => (
                <li key={part}>
                  <ViewLink
                    view={{ ...view, part, fixture: fixtures[part][0].name }}
                    isCurrent={part === view.part}
                  >
                    {PART_TITLES[part].title} <code>{part}</code>
                  </ViewLink>
                  {part === view.part && <FixtureList view={view} />}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}

function FixtureList({ view }: { view: View }) {
  return (
    <ul className="fixtures">
      {fixtures[view.part].map(({ name }) => (
        <li key={name}>
          <ViewLink view={{ ...view, fixture: name }} isCurrent={name === view.fixture}>
            {name}
          </ViewLink>
        </li>
      ))}
    </ul>
  );
}
