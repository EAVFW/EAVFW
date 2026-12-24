import { useLookupKeys } from '@eavfw/core/kit';
import type { LookupFieldProps, LookupKeys } from '@eavfw/core/kit';

import { FieldShell } from './FieldShell';

/** Shows the chosen name until something is typed. */
export function LookupField(props: LookupFieldProps) {
  const { isOpen, texts } = props;
  const keys = useLookupKeys(props);
  return (
    <FieldShell field={props}>
      <div {...keys.boxProps}>
        <input
          {...keys.inputProps}
          placeholder={isOpen ? texts.search : (props.placeholder ?? texts.choose)}
        />
        {keys.clear && (
          <button type="button" onClick={keys.clear}>
            {texts.clear}
          </button>
        )}
        {isOpen && <LookupList {...props} keys={keys} />}
      </div>
    </FieldShell>
  );
}

function LookupList({ keys, options, isLoading, texts }: LookupFieldProps & { keys: LookupKeys }) {
  return (
    <div>
      <ul {...keys.listProps}>
        {options.map((option) => (
          <li
            key={option.id}
            {...keys.optionProps(option)}
            data-active={option === keys.active}
            onMouseDown={(event) => event.preventDefault()}
          >
            {option.label}
          </li>
        ))}
      </ul>
      {isLoading && <p role="status">{texts.loading}</p>}
      {!isLoading && options.length === 0 && <p>{texts.empty}</p>}
      {keys.create && (
        <button type="button" onClick={keys.create}>
          {texts.create}
        </button>
      )}
    </div>
  );
}
