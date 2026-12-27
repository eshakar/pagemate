import { daysBetween, localDay } from './local-day';

describe('localDay', () => {
  it('depends on the timezone', () => {
    const date = new Date('2027-01-01T20:00:00Z');
    expect(localDay(date, 'UTC')).toBe('2027-01-01');
    expect(localDay(date, 'Asia/Kolkata')).toBe('2027-01-02');
    expect(localDay(date, 'America/Los_Angeles')).toBe('2027-01-01');
  });

  it('changes at local midnight', () => {
    expect(localDay(new Date('2027-03-04T18:29:59Z'), 'Asia/Kolkata')).toBe('2027-03-04');
    expect(localDay(new Date('2027-03-04T18:30:00Z'), 'Asia/Kolkata')).toBe('2027-03-05');
  });
});

describe('daysBetween', () => {
  it('counts across months, leap days and years', () => {
    expect(daysBetween('2027-02-28', '2027-03-01')).toBe(1);
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
    expect(daysBetween('2027-12-31', '2028-01-01')).toBe(1);
    expect(daysBetween('2027-01-02', '2027-01-01')).toBe(-1);
  });
});
