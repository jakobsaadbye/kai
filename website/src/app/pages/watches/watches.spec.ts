import { choicesOf } from './watches';

const usual = [
  { startTime: '07:00', endTime: '09:00' },
  { startTime: '09:30', endTime: '11:30' },
];

describe('choicesOf', () => {
  it('has the usual times', () => {
    expect(choicesOf(usual, ['07:00'])).toEqual(usual);
  });

  it('also has a watched time that is not a usual one', () => {
    const starts = choicesOf(usual, ['09:00']).map((c) => c.startTime);
    expect(starts).toEqual(['07:00', '09:00', '09:30']);
  });
});
