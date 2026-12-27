import { addMonths, daysBetween, endOfLocalDay, toLocalDate } from './dates';

describe('datumi', () => {
  it('toLocalDate upošteva slovenski čas pozimi in poleti', () => {
    expect(toLocalDate(new Date('2026-12-26T22:59:00Z'))).toBe('2026-12-26');
    expect(toLocalDate(new Date('2026-12-26T23:00:00Z'))).toBe('2026-12-27');
    expect(toLocalDate(new Date('2026-07-01T22:00:00Z'))).toBe('2026-07-02');
  });

  it.each([
    ['2026-09-12', 12, '2027-09-12'],
    ['2026-01-31', 1, '2026-02-28'],
    ['2024-02-29', 12, '2025-02-28'],
    ['2026-11-30', 3, '2027-02-28'],
  ])('addMonths(%s, %i) = %s', (date, months, expected) => {
    expect(addMonths(date, months)).toBe(expected);
  });

  it.each([
    ['2026-12-31', '2026-12-31T22:59:59.999Z'],
    ['2026-07-01', '2026-07-01T21:59:59.999Z'],
    // Dneva, ko se ura premakne naprej in nazaj.
    ['2026-03-29', '2026-03-29T21:59:59.999Z'],
    ['2026-10-25', '2026-10-25T22:59:59.999Z'],
  ])('endOfLocalDay(%s) = %s', (date, expected) => {
    expect(endOfLocalDay(date).toISOString()).toBe(expected);
  });

  it('daysBetween ni odvisen od premika ure', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-12-26', '2026-12-20')).toBe(-6);
  });
});
