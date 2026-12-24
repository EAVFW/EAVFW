import type { CellProps, ListViewProps, PanelProps } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';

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
