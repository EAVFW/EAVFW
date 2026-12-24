import type { ComponentType } from 'react';
import { useAppInfo, useCurrentRecord, useEav } from '@eavfw/core';
import type { CellProps, CustomControlProps, FieldModel } from '@eavfw/core';

import { OldContexts } from './OldContexts';

type OldControl = ComponentType<Record<string, unknown>>;

/** What the manifest says to the control: `control: { type: 'Editor', schemas: [...] }`. */
const getControlSettings = ({ settings: { control } }: FieldModel) =>
  typeof control === 'object' ? control : undefined;

/** For a field. The old host drew the label and the errors, so the kit's frame does it here. */
export const adaptControl = (Old: OldControl) =>
  function AdaptedControl({ field, values, value, onChange, ...frame }: CustomControlProps) {
    const { kit } = useEav();
    const { entityName, locale } = useAppInfo();
    const record = useCurrentRecord();
    const { id, required, readOnly, label } = frame;
    return (
      <kit.FieldFrame {...frame}>
        <OldContexts>
          <Old
            id={id}
            name={field.logicalName}
            label={label}
            value={value ?? undefined}
            required={required}
            readonly={readOnly}
            disabled={readOnly}
            onChange={(next: unknown) => onChange(next ?? null)}
            entityName={entityName}
            fieldName={field.key}
            attributeName={field.key}
            x-control-props={getControlSettings(field)}
            locale={locale}
            isCreate={record?.recordId === null}
            formData={values}
          />
        </OldContexts>
      </kit.FieldFrame>
    );
  };

/** For a column of a view. It gets the value and nothing more. */
export const adaptCell = (Old: OldControl) =>
  function AdaptedCell({ value }: CellProps) {
    return (
      <OldContexts>
        <Old value={value} />
      </OldContexts>
    );
  };

/** For a tab, a section or a step. It gets no props, and asks the hooks for what it needs. */
export const adaptPanel = (Old: OldControl) =>
  function AdaptedPanel() {
    return (
      <OldContexts>
        <Old />
      </OldContexts>
    );
  };
