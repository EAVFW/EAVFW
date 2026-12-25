import { useMemo } from 'react';
import { Input, makeStyles, mergeClasses } from '@fluentui/react-components';
import {
  renderDatePicker_unstable as renderDatePicker,
  useDatePicker_unstable as useDatePicker,
  useDatePickerStyles_unstable as useDatePickerStyles,
} from '@fluentui/react-datepicker-compat';
import type { CalendarStrings, DatePickerProps } from '@fluentui/react-datepicker-compat';
import { controlProps, fromDateInput, isPlaceholderOnly, toDateInput } from '@eavfw/core/kit';
import type { DateFieldProps } from '@eavfw/core/kit';

import { TextField } from './fields';
import { FieldShell, useReadOnlyClass } from './FieldShell';

const useStyles = makeStyles({ input: { width: '100%', minWidth: 0 } });

export function DateField(props: DateFieldProps) {
  if (props.withTime && isPlaceholderOnly(props)) return <TextField {...props} />;
  return (
    <FieldShell field={props}>
      {props.withTime ? <DateTimeInput {...props} /> : <DateInput {...props} />}
    </FieldShell>
  );
}

function DateTimeInput(props: DateFieldProps) {
  const styles = useStyles();
  const readOnly = useReadOnlyClass(props);
  return (
    <Input
      {...controlProps(props)}
      className={mergeClasses(styles.input, readOnly)}
      type="datetime-local"
      value={toDateInput(props.value, true)}
      readOnly={props.readOnly}
      onChange={(_, data) => props.onChange(fromDateInput(data.value, true))}
    />
  );
}

function DateInput(props: DateFieldProps) {
  const { value, onChange, culture, texts, label } = props;
  const styles = useStyles();
  const date = useMemo(() => parseDate(toDateInput(value, false)), [value]);
  const strings = useMemo(() => toCalendarStrings(culture, texts), [culture, texts]);
  // The calendar also reports when the user only passes through the field.
  const select = (next: Date | null | undefined) => {
    const text = formatDate(next) || null;
    if (text !== (formatDate(date) || null)) onChange(text);
  };
  return (
    <DatePicker
      {...controlProps(props)}
      className={styles.input}
      allowTextInput
      value={date}
      placeholder={props.placeholder ?? undefined}
      disabled={props.readOnly}
      strings={strings}
      formatDate={formatDate}
      parseDateFromString={parseDate}
      onSelectDate={select}
      contentAfter={{ 'aria-label': texts.openCalendar, 'aria-labelledby': undefined }}
      popupSurface={{ 'aria-label': label }}
    />
  );
}

/** Fluent's own takes Escape also when it is closed, and then a dialog around it never closes. */
function DatePicker(props: DatePickerProps) {
  const state = useDatePicker(props, null);
  const { root, popupSurface } = state;
  const { onKeyDown } = root;
  root.onKeyDown = (event) => {
    if (event.key !== 'Escape' || popupSurface) onKeyDown?.(event);
  };
  useDatePickerStyles(state);
  return renderDatePicker(state);
}

/** `YYYY-MM-DD` as a day where the user is, not in Greenwich. */
function parseDate(text: string): Date | null {
  const [, year, month, day] = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text.trim()) ?? [];
  if (!year) return null;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.getMonth() === Number(month) - 1 ? date : null;
}

function formatDate(date?: Date | null): string {
  if (!date) return '';
  const [year, month, day] = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  return [
    String(year).padStart(4, '0'),
    ...[month, day].map((n) => String(n).padStart(2, '0')),
  ].join('-');
}

function toCalendarStrings(culture: string, texts: DateFieldProps['texts']): CalendarStrings {
  const names = (options: Intl.DateTimeFormatOptions, dates: Date[]) =>
    dates.map((date) => new Intl.DateTimeFormat(culture, options).format(date));
  const monthDates = Array.from({ length: 12 }, (_, month) => new Date(2024, month, 1));
  // 7 January 2024 is a Sunday.
  const weekDates = Array.from({ length: 7 }, (_, day) => new Date(2024, 0, 7 + day));
  return {
    months: names({ month: 'long' }, monthDates),
    shortMonths: names({ month: 'short' }, monthDates),
    days: names({ weekday: 'long' }, weekDates),
    shortDays: names({ weekday: 'narrow' }, weekDates),
    goToToday: texts.today,
    prevMonthAriaLabel: texts.previousMonth,
    nextMonthAriaLabel: texts.nextMonth,
    prevYearAriaLabel: texts.previousYear,
    nextYearAriaLabel: texts.nextYear,
    prevYearRangeAriaLabel: texts.previousYear,
    nextYearRangeAriaLabel: texts.nextYear,
    closeButtonAriaLabel: texts.closeCalendar,
    monthPickerHeaderAriaLabel: '{0}',
    yearPickerHeaderAriaLabel: '{0}',
    weekNumberFormatString: '{0}',
    selectedDateFormatString: '{0}',
    todayDateFormatString: '{0}',
    dayMarkedAriaLabel: '',
  };
}
