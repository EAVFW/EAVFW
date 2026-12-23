/** Days are `YYYY-MM-DD` texts and counted in UTC, so no time zone can move them. */
const toDate = (day: string): Date => new Date(`${day}T00:00:00Z`);
const toDay = (date: Date): string => date.toISOString().slice(0, 10);

export function addDays(day: string, count: number): string {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + count);
  return toDay(date);
}

/** The 31st becomes the last day of a shorter month. */
export function addMonths(day: string, count: number): string {
  const date = toDate(day);
  const dayOfMonth = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + count);
  if (date.getUTCDate() !== dayOfMonth) date.setUTCDate(0);
  return toDay(date);
}

const firstWeekday = (culture: string): number => (culture.endsWith('-US') ? 0 : 1);

/** Whole weeks that cover the month of `day`. */
export function getWeeks(day: string, culture: string): string[][] {
  const month = day.slice(0, 7);
  const first = `${month}-01`;
  const before = (toDate(first).getUTCDay() - firstWeekday(culture) + 7) % 7;
  const weeks: string[][] = [];
  let start = addDays(first, -before);
  while (start.slice(0, 7) <= month) {
    const weekStart = start;
    weeks.push([0, 1, 2, 3, 4, 5, 6].map((offset) => addDays(weekStart, offset)));
    start = addDays(start, 7);
  }
  return weeks;
}

export const formatDay = (
  day: string,
  culture: string,
  options: Intl.DateTimeFormatOptions,
): string => new Intl.DateTimeFormat(culture, { ...options, timeZone: 'UTC' }).format(toDate(day));
