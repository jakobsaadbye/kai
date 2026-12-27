import { isWeekend } from './wishes';

describe('isWeekend', () => {
  it('is Saturday and Sunday', () => {
    const week = ['11', '12', '13', '14', '15', '16', '17'].map((d) => isWeekend(`2027-01-${d}`));
    expect(week).toEqual([false, false, false, false, false, true, true]);
  });
});
