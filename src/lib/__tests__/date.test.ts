import { formatDateHeader, monthRange, parseISODate, toISODate } from '../date';

describe('date helpers', () => {
  afterEach(() => jest.useRealTimers());

  it('formats local dates as YYYY-MM-DD with zero padding', () => {
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('parses ISO dates in local time (no UTC day shift)', () => {
    const d = parseISODate('2026-03-01');
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 2, 1]);
  });

  it('builds a half-open month range, including across year end', () => {
    expect(monthRange(new Date(2026, 1, 14))).toEqual({
      from: '2026-02-01',
      to: '2026-03-01',
      label: '2026年2月',
    });
    expect(monthRange(new Date(2026, 11, 31))).toMatchObject({
      from: '2026-12-01',
      to: '2027-01-01',
    });
  });

  it('labels today / yesterday / other days', () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 4, 10, 12));
    expect(formatDateHeader('2026-05-10')).toBe('今日');
    expect(formatDateHeader('2026-05-09')).toBe('昨日');
    expect(formatDateHeader('2026-05-03')).toBe('5月3日 (日)');
    expect(formatDateHeader('2025-12-31')).toBe('2025年12月31日 (水)');
  });

  it('treats the 1st of the month correctly for "yesterday"', () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 5, 1, 9));
    expect(formatDateHeader('2026-05-31')).toBe('昨日');
  });
});
