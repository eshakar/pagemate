import { computeStreak } from './streak';

describe('computeStreak', () => {
  it('is zero for someone who has never read', () => {
    expect(computeStreak([], '2027-01-10')).toEqual({
      currentStreak: 0,
      longestStreak: 0,
      lastReadDate: null,
    });
  });

  it('is one after the first day', () => {
    expect(computeStreak(['2027-01-10'], '2027-01-10')).toMatchObject({
      currentStreak: 1,
      longestStreak: 1,
    });
  });

  it('grows with every day in a row, across a month and year end', () => {
    const days = ['2026-12-30', '2026-12-31', '2027-01-01'];
    expect(computeStreak(days, '2027-01-01')).toMatchObject({
      currentStreak: 3,
      longestStreak: 3,
    });
  });

  it('is kept while today can still be read', () => {
    expect(computeStreak(['2027-01-08', '2027-01-09'], '2027-01-10').currentStreak).toBe(2);
  });

  it('drops to zero once a full day is missed, but keeps the record', () => {
    expect(computeStreak(['2027-01-07', '2027-01-08'], '2027-01-10')).toEqual({
      currentStreak: 0,
      longestStreak: 2,
      lastReadDate: '2027-01-08',
    });
  });

  it('starts again at one after a gap', () => {
    const days = ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-10'];
    expect(computeStreak(days, '2027-01-10')).toMatchObject({
      currentStreak: 1,
      longestStreak: 3,
    });
  });

  it('finds a longest streak in the middle', () => {
    const days = ['2027-01-01', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-09'];
    expect(computeStreak(days, '2027-01-09').longestStreak).toBe(3);
  });

  it('survives moving to a timezone where it is still the day before', () => {
    expect(computeStreak(['2027-01-09', '2027-01-10'], '2027-01-09').currentStreak).toBe(2);
  });
});
