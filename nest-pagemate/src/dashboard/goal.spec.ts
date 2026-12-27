import { goalStatus } from './goal';

const longTimeUser = { target: 12, joinedOn: '2025-05-01' };

describe('goalStatus', () => {
  it('starts every year on track', () => {
    expect(goalStatus({ ...longTimeUser, finished: 0, today: '2027-01-01' })).toBe('on-track');
  });

  it('expects half of the books by the middle of the year', () => {
    const today = '2027-07-03';
    expect(goalStatus({ ...longTimeUser, finished: 6, today })).toBe('on-track');
    expect(goalStatus({ ...longTimeUser, finished: 5, today })).toBe('behind');
  });

  it('is done as soon as the target is reached or passed', () => {
    expect(goalStatus({ ...longTimeUser, finished: 12, today: '2027-02-01' })).toBe('done');
    expect(goalStatus({ ...longTimeUser, finished: 13, today: '2027-02-01' })).toBe('done');
  });

  it('starts the pace on the day someone joins', () => {
    const lateJoiner = { target: 12, joinedOn: '2027-12-20', finished: 0 };
    expect(goalStatus({ ...lateJoiner, today: '2027-12-20' })).toBe('on-track');
    expect(goalStatus({ ...lateJoiner, today: '2027-12-31' })).toBe('behind');
  });

  it('handles someone who joins on the last day of the year', () => {
    const today = '2027-12-31';
    expect(goalStatus({ target: 5, joinedOn: today, finished: 0, today })).toBe('on-track');
  });
});
