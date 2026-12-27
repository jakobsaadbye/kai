import { choicesOf } from './watches';

const times = {
  usual: [
    { startTime: '07:00', endTime: '09:00' },
    { startTime: '09:30', endTime: '11:30' },
  ],
  open: [{ day: '2026-12-31', times: [{ startTime: '09:00', endTime: '11:00', freeSpots: 0 }] }],
};
const starts = (day: string, watched: string[]) =>
  choicesOf(day, times, watched).map((c) => c.startTime);

describe('choicesOf', () => {
  it('has the times of a day that is open', () => {
    expect(starts('2026-12-31', [])).toEqual(['09:00']);
  });

  it('has the usual times of a day that is not', () => {
    expect(starts('2027-01-14', [])).toEqual(['07:00', '09:30']);
  });

  it('also has a watched time that the day lacks', () => {
    expect(starts('2026-12-31', ['07:00'])).toEqual(['07:00', '09:00']);
  });
});
