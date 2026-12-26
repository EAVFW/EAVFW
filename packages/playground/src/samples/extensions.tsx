import { useCommand, useCurrentRecord, useMessages } from '@eavfw/core';
import type { CustomControlProps, Extensions } from '@eavfw/core';

const HIGHEST = 5;

/** A control: `"Priority": { "control": "Stars" }` on the field in the form. */
function Stars({ label, value, onChange, readOnly }: CustomControlProps) {
  const stars = Number(value ?? 0);
  return (
    <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
      <legend>{label}</legend>
      {Array.from({ length: HIGHEST }, (_, index) => index + 1).map((star) => (
        <button
          key={star}
          type="button"
          disabled={readOnly}
          aria-label={`${star} of ${HIGHEST}`}
          aria-pressed={star === stars}
          onClick={() => onChange(star)}
        >
          {star <= stars ? '★' : '☆'}
        </button>
      ))}
    </fieldset>
  );
}

/** A command: `"ribbon": { "win": {} }` on the form. */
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

/** By the names the manifest uses. Make the object outside a component. */
export const extensions: Extensions = {
  controls: { Stars },
  commands: { win: WinCommand },
  functions: { isLarge: ([value]) => Number(value ?? 0) > 50000 },
};
