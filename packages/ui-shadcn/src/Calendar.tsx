import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { DateFieldProps } from '@eavfw/core/kit';

import { addDays, addMonths, formatDay, getWeeks } from './calendarDays';
import { cn, insetFocusRing } from './cn';
import { IconButton, UiButton } from './ui/button';

export interface CalendarProps extends Pick<DateFieldProps, 'culture' | 'texts'> {
  /** `YYYY-MM-DD` */
  selected: string | null;
  today: string;
  onSelect: (day: string) => void;
}

const KEYS: Record<string, (day: string) => string> = {
  ArrowLeft: (day) => addDays(day, -1),
  ArrowRight: (day) => addDays(day, 1),
  ArrowUp: (day) => addDays(day, -7),
  ArrowDown: (day) => addDays(day, 7),
  PageUp: (day) => addMonths(day, -1),
  PageDown: (day) => addMonths(day, 1),
};

/** A month of days. Arrows move by day and week, Page Up and Page Down by month. */
export function Calendar({ selected, today, culture, texts, onSelect }: CalendarProps) {
  const [active, setActive] = useState(selected ?? today);
  const activeButton = useRef<HTMLButtonElement>(null);
  /** False after a click on the buttons above, which keep focus. */
  const movesFocus = useRef(true);
  useEffect(() => {
    if (movesFocus.current) activeButton.current?.focus();
  }, [active]);

  const weeks = getWeeks(active, culture);
  const title = formatDay(active, culture, { month: 'long', year: 'numeric' });
  const onKeyDown = (event: KeyboardEvent) => {
    const move = KEYS[event.key];
    if (!move) return;
    event.preventDefault();
    movesFocus.current = true;
    setActive(move(active));
  };
  const step = (label: string, Drawing: LucideIcon, months: number) => (
    <IconButton
      label={label}
      onClick={() => {
        movesFocus.current = false;
        setActive(addMonths(active, months));
      }}
    >
      <Drawing aria-hidden className="h-4 w-4" />
    </IconButton>
  );
  return (
    <div className="space-y-2">
      <div className="flex items-center">
        {step(texts.previousYear, ChevronsLeft, -12)}
        {step(texts.previousMonth, ChevronLeft, -1)}
        <span aria-live="polite" className="flex-1 text-center font-medium">
          {title}
        </span>
        {step(texts.nextMonth, ChevronRight, 1)}
        {step(texts.nextYear, ChevronsRight, 12)}
      </div>
      <table
        role="grid"
        aria-label={title}
        onKeyDown={onKeyDown}
        className="w-full table-fixed tabular-nums"
      >
        <thead>
          <tr>
            {weeks[0].map((day) => (
              <th
                key={day}
                scope="col"
                abbr={formatDay(day, culture, { weekday: 'long' })}
                className="h-8 p-0 text-center text-xs font-normal text-muted-foreground"
              >
                {formatDay(day, culture, { weekday: 'short' })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => (
                <td key={day} role="gridcell" aria-selected={day === selected} className="p-0">
                  <button
                    ref={day === active ? activeButton : undefined}
                    type="button"
                    tabIndex={day === active ? 0 : -1}
                    aria-label={formatDay(day, culture, { dateStyle: 'full' })}
                    aria-current={day === today ? 'date' : undefined}
                    onClick={() => onSelect(day)}
                    className={cn(
                      'flex h-9 w-full cursor-pointer items-center justify-center rounded-md hover:bg-accent',
                      day.slice(0, 7) !== active.slice(0, 7) && 'text-muted-foreground',
                      day === today && 'font-semibold text-primary underline underline-offset-4',
                      day === selected &&
                        'bg-primary text-primary-foreground hover:bg-primary focus-visible:ring-offset-2',
                      insetFocusRing,
                      day === selected && 'focus-visible:ring-foreground',
                    )}
                  >
                    {Number(day.slice(8))}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <UiButton variant="ghost" size="sm" className="w-full" onClick={() => onSelect(today)}>
        {texts.today}
      </UiButton>
    </div>
  );
}
