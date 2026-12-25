import { toAddress, useView } from './address';
import { CallLog } from './CallLog';
import { Choices } from './Choices';
import { KitPane } from './KitPane';
import { KITS } from './kits';
import { PartList } from './PartList';
import { PART_TITLES } from './partTitles';

export function Showcase() {
  const view = useView();
  return (
    <div className="showcase">
      <PartList view={view} />
      <main>
        <header>
          <h1>
            {PART_TITLES[view.part].title}
            <span>{view.fixture}</span>
          </h1>
          <Choices view={view} />
        </header>
        <div className="panes">
          {KITS.filter(({ key }) => view.kits.includes(key)).map((entry) => (
            <KitPane key={entry.key} entry={entry} view={view} />
          ))}
        </div>
        <CallLog key={toAddress({ ...view, width: 'fit' })} />
      </main>
    </div>
  );
}
