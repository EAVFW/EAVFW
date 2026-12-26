import { controlProps } from '@eavfw/core/kit';
import type { TextFieldProps, UiKit } from '@eavfw/core/kit';
import { shadcnKit } from '@eavfw/ui-shadcn';

const { FieldFrame } = shadcnKit;

/** The frame has the label, the help and the errors. The input is yours. */
function TextField({ value, onChange, format, ...field }: TextFieldProps) {
  return (
    <FieldFrame {...field}>
      <input
        {...controlProps(field)}
        className="my-input"
        type={format ?? 'text'}
        readOnly={field.readOnly}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || null)}
      />
    </FieldFrame>
  );
}

/** All of the kit, with one part of your own. */
export const myKit: UiKit = { ...shadcnKit, name: 'my-kit', TextField };
