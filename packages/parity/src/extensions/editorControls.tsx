import type { CustomControlProps } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';

interface EditorProps {
  label: string;
  value: unknown;
  onChange: (value: string) => void;
}

const Editor = ({ label, value, onChange }: EditorProps) => (
  <label>
    {label}
    <textarea
      value={typeof value === 'string' ? value : ''}
      onChange={({ target }) => onChange(target.value)}
    />
  </label>
);

interface Settings {
  language: string;
}

interface OldProps extends Omit<EditorProps, 'label'> {
  'x-control-props'?: Settings;
}

const OldText = (props: OldProps) => <Editor {...props} label="Formatted" />;
const OldCode = (props: OldProps) => (
  <Editor {...props} label={`Code in ${props['x-control-props']?.language}`} />
);

const Text = ({ value, onChange }: CustomControlProps) => (
  <Editor label="Formatted" value={value} onChange={onChange} />
);

function Code({ field, value, onChange }: CustomControlProps) {
  const { language } = field.settings.control as Settings;
  return <Editor label={`Code in ${language}`} value={value} onChange={onChange} />;
}

/** Editors an app has made itself, for formatted text and for code. */
export const editorControls: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: ({ RegistereControl }) => {
    RegistereControl('RichTextEditor', OldText);
    RegistereControl('Code', OldCode);
  },
  extensions: { controls: { RichTextEditor: Text, Code } },
};
