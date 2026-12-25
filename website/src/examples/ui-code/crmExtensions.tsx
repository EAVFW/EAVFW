import { useCommand, useCurrentRecord, useMessages } from '@eavfw/core';
import type { CellProps, CustomControlProps, Extensions, ListViewProps } from '@eavfw/core';

const STARS = [1, 2, 3, 4, 5];

/** A control gets the value and a way to change it. */
function Stars({ label, value, onChange, readOnly }: CustomControlProps) {
  return (
    <fieldset>
      <legend>{label}</legend>
      {STARS.map((star) => (
        <button
          key={star}
          type="button"
          disabled={readOnly}
          aria-label={`${star} of ${STARS.length}`}
          aria-pressed={star === value}
          onClick={() => onChange(star)}
        >
          {star <= Number(value ?? 0) ? '★' : '☆'}
        </button>
      ))}
    </fieldset>
  );
}

/** A command draws nothing itself. It puts a button in the command bar. */
function WinCommand() {
  const record = useCurrentRecord();
  const { show } = useMessages();
  const win = async () => {
    record?.setValue('stage', 2);
    const result = await record?.save();
    if (result?.ok) show({ key: 'won', intent: 'success', title: 'Deal won' });
  };
  useCommand({ key: 'win', label: 'Mark as won', onRun: win });
  return null;
}

/** Make the object outside a component. */
export const extensions: Extensions = {
  controls: { Stars },
  commands: { win: WinCommand },
  functions: { isLarge: ([value]) => Number(value ?? 0) > 50000 },
};

/** A cell gets the text the list would have shown. */
function StageBadge({ text, value }: CellProps) {
  return <span className={`badge badge-${String(value)}`}>{text}</span>;
}

/** A view gets the whole list, with what is searched for and filtered. */
function DealCards({ list }: ListViewProps) {
  return (
    <ul>
      {list.records.map((record) => (
        <li key={record.id}>{String(record.name)}</li>
      ))}
    </ul>
  );
}

export const forLists: Extensions = {
  cells: { StageBadge },
  views: { DealCards },
};

/** A text stops the save, and is shown. Null lets it go on. */
export const forSaving: Extensions = {
  checks: {
    valueWhenWon: ({ stage, value }) =>
      stage === 2 && !value ? 'Fill in the value first' : null,
  },
};
