import { useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { controlProps, fromDateInput, isPlaceholderOnly, toDateInput } from '@eavfw/core/kit';
import type { DateFieldProps } from '@eavfw/core/kit';

import { Calendar } from './Calendar';
import { cn, control } from './cn';
import { TextField } from './fields';
import { FieldShell } from './FieldShell';
import { IconButton } from './ui/button';
import { PopoverBox, PopoverRoot } from './ui/popover';

/** Typed in the browser's own date input, or chosen in a calendar in the app's language. */
export function DateField(props: DateFieldProps) {
  return isPlaceholderOnly(props) ? <TextField {...props} /> : <DateInput {...props} />;
}

function DateInput(props: DateFieldProps) {
  const { value, withTime, readOnly, onChange, texts } = props;
  const [isOpen, setIsOpen] = useState(false);
  const typed = toDateInput(value, withTime);
  const today = toDateInput(new Date().toISOString(), true).slice(0, 10);

  const choose = (day: string) => {
    const time = typed.slice(10) || 'T00:00';
    onChange(fromDateInput(withTime ? day + time : day, withTime));
    setIsOpen(false);
  };
  return (
    <FieldShell field={props}>
      <div className="relative">
        <input
          {...controlProps(props)}
          type={withTime ? 'datetime-local' : 'date'}
          value={typed}
          readOnly={readOnly}
          onChange={(event) => onChange(fromDateInput(event.target.value, withTime))}
          className={cn(
            control,
            'pr-10 tabular-nums [&::-webkit-calendar-picker-indicator]:hidden',
          )}
        />
        {!readOnly && (
          <PopoverRoot open={isOpen} onOpenChange={setIsOpen}>
            <Popover.Trigger asChild>
              <IconButton label={texts.openCalendar} className="absolute right-0.5 top-0.5">
                <CalendarIcon aria-hidden className="h-4 w-4" />
              </IconButton>
            </Popover.Trigger>
            <PopoverBox
              align="end"
              aria-label={props.label}
              className="w-80 p-3"
              onOpenAutoFocus={(event) => event.preventDefault()}
            >
              <Calendar
                selected={typed.slice(0, 10) || null}
                today={today}
                culture={props.culture}
                texts={texts}
                onSelect={choose}
              />
              <Popover.Close asChild>
                <IconButton label={texts.closeCalendar} className="absolute bottom-3 right-3">
                  <X aria-hidden className="h-4 w-4" />
                </IconButton>
              </Popover.Close>
            </PopoverBox>
          </PopoverRoot>
        )}
      </div>
    </FieldShell>
  );
}
