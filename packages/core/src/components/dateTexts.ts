import type { DateFieldProps } from '../kit';
import type { Texts } from '../texts';

export const getDateTexts = (texts: Texts): DateFieldProps['texts'] => ({
  openCalendar: texts.openCalendar,
  closeCalendar: texts.close,
  today: texts.today,
  previousMonth: texts.previousMonth,
  nextMonth: texts.nextMonth,
  previousYear: texts.previousYear,
  nextYear: texts.nextYear,
});
