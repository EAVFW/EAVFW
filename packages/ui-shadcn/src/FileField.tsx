import { fileInputProps } from '@eavfw/core/kit';
import type { FileFieldProps } from '@eavfw/core/kit';

import { cn, focusRing } from './cn';
import { FieldShell } from './FieldShell';
import { UiButton } from './ui/button';

export function FileField(props: FileFieldProps) {
  const { id, value, readOnly, placeholder, onChange, texts } = props;
  return (
    <FieldShell field={props}>
      <div className="relative flex flex-wrap items-center gap-3 text-sm">
        <input {...fileInputProps(props)} className="peer sr-only" />
        {!readOnly && (
          <label
            htmlFor={id}
            className="cursor-pointer rounded-md border border-input bg-card px-4 py-2 font-medium hover:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
          >
            {texts.choose}
          </label>
        )}
        {value?.href ? (
          <a href={value.href} className={cn('min-w-0 break-words text-primary', focusRing)}>
            {value.name}
          </a>
        ) : (
          <span className="min-w-0 break-words">{value?.name ?? placeholder}</span>
        )}
        {value && !readOnly && (
          <UiButton variant="ghost" size="sm" onClick={() => onChange(null)}>
            {texts.remove}
          </UiButton>
        )}
      </div>
    </FieldShell>
  );
}
