import { expect, it } from 'vitest';

import { createClock } from './clock.ts';

const START = Date.parse('2026-03-18T11:00:00Z');
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

function clockWith(scale: number) {
  let realTime = START;
  const clock = createClock(scale, () => realTime);
  return (minutesLater: number) => {
    realTime = START + minutesLater * MINUTE;
    return clock();
  };
}

it('shows the real time by default', () => {
  const after = clockWith(1);

  expect(after(0)).toEqual(new Date(START));
  expect(after(10)).toEqual(new Date(START + 10 * MINUTE));
});

it('begins a day ago and runs faster', () => {
  const after = clockWith(60);

  expect(after(0)).toEqual(new Date(START - DAY));
  expect(after(10)).toEqual(new Date(START - DAY + 600 * MINUTE));
});

it('never passes the real time', () => {
  const after = clockWith(60);

  // It gains 59 minutes every minute, so it needs a little more than 24.
  expect(after(24).getTime()).toBeLessThan(START + 24 * MINUTE);
  expect(after(25)).toEqual(new Date(START + 25 * MINUTE));
  expect(after(600)).toEqual(new Date(START + 600 * MINUTE));
});
