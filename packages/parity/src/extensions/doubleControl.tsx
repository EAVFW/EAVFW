import type { CustomControlProps } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';

interface OldControlProps {
  value?: number;
  onChange: (value: number) => void;
}

const double = (value: unknown) => (typeof value === 'number' ? value * 2 : 1);

const OldDouble = ({ value, onChange }: OldControlProps) => (
  <button onClick={() => onChange(double(value))}>{`Double ${value}`}</button>
);

const Double = ({ label, isLabelHidden, value, onChange }: CustomControlProps) => (
  <div>
    {!isLabelHidden && label}
    <button onClick={() => onChange(double(value))}>{`Double ${value}`}</button>
  </div>
);

/** A control of the app's own for a number. */
export const doubleControl: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: ({ RegistereControl }) => RegistereControl('Double', OldDouble),
  extensions: { controls: { Double } },
};
