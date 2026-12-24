import { RecordTable, useAppInfo } from '@eavfw/core';
import type { CellProps, ListViewProps, PanelProps } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';
import type { GridViewerProps } from '../oldUi/types/registrations';

const HELLO = 'Drawn by the app';
const Hello = () => <p>{HELLO}</p>;
const HelloPanel = ({ name }: PanelProps) => <p data-name={name}>{HELLO}</p>;

/** Something the app draws in place of fields. */
export const helloPanel: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: ({ RegistereControl }) => RegistereControl('Hello', Hello),
  extensions: { panels: { Hello: HelloPanel } },
};

const OldLoud = ({ value = '' }: { value?: string }) => <>{value.toUpperCase()}</>;
const Loud = ({ text }: CellProps) => <>{text.toUpperCase()}</>;

/** Draws a cell of a list. */
export const loudCell: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: ({ RegistereControl }) => RegistereControl('Loud', OldLoud),
  extensions: { cells: { Loud } },
};

const OldBoard = ({ items }: { items?: unknown[] }) => (
  <p>{items ? `A board with ${items.length} cards` : 'A board'}</p>
);
const Board = ({ list }: ListViewProps) => <p>{`A board with ${list.records.length} cards`}</p>;

/** Draws a whole list. */
export const boardView: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: ({ RegistereView }) => RegistereView('Board', OldBoard),
  extensions: { views: { Board } },
};

const ONLY_PADS = { $filter: "contains(name,'pads')" };
const ColumnName = ({ name = '' }: { name?: string }) => <em>{`${name}!`}</em>;

/** The usual list, with a query and headers of the app's own. */
export const padsView: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: ({ RegistereView, ModelDrivenGridViewer }) =>
    RegistereView('Pads', (props: GridViewerProps) => (
      <ModelDrivenGridViewer
        {...props}
        onHeaderRender={(header) => <ColumnName name={header?.column.name} />}
        onBuildFetchQuery={(query) => ({ ...query, ...ONLY_PADS })}
      />
    )),
  extensions: {
    views: {
      Pads: ({ list }: ListViewProps) => (
        <RecordTable
          list={list}
          fillsHeight
          drawHeader={({ label }) => <ColumnName name={label} />}
        />
      ),
    },
    refineListQuery: (query, { entityName }) =>
      entityName === 'order' ? { ...query, ...ONLY_PADS } : query,
  },
};

function Place() {
  const { title, area, entityName, recordId } = useAppInfo();
  return <p>{[title, area, entityName, recordId].join(' / ')}</p>;
}

/** Tells where in the app it is. */
export const placePanel: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: (apps) =>
    apps.RegistereControl('Place', function OldPlace() {
      const info = apps.useAppInfo();
      const { title, currentAreaName, currentEntityName, currentRecordId } = info;
      return <p>{[title, currentAreaName, currentEntityName, currentRecordId].join(' / ')}</p>;
    }),
  extensions: { panels: { Place } },
};
