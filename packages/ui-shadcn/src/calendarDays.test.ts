import { addMonths, formatDay, getWeeks } from './calendarDays';

describe('calendarDays', () => {
  it('keeps to the month when it is shorter', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-02-29', 12)).toBe('2025-02-28');
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15');
  });

  it('covers the month in whole weeks, from the first day of the week', () => {
    const danish = getWeeks('2026-03-10', 'da-DK');
    expect([danish[0][0], danish.at(-1)?.[6]]).toEqual(['2026-02-23', '2026-04-05']);
    const american = getWeeks('2026-03-10', 'en-US');
    expect([american[0][0], american.at(-1)?.[6]]).toEqual(['2026-03-01', '2026-04-04']);
    expect(getWeeks('2026-12-24', 'da-DK').at(-1)?.[6]).toBe('2027-01-03');
  });

  it('names a day in the language of the app', () => {
    expect(formatDay('2026-03-04', 'da-DK', { month: 'long' })).toBe('marts');
  });
});
