import type { AppError } from '../../shared/errors/app-error';
import { type RangeRequest, resolveRange } from '../domain/time-range';

const DAY = 24 * 60 * 60_000;
const at = (time: string) => new Date(time);

/** Half past midnight on 2 March in Berlin, and still 1 March in UTC. */
const NOW = at('2026-03-01T23:30:00Z');
const resolve = (request: RangeRequest, timeZone = 'Europe/Berlin', now = NOW) =>
  resolveRange(request, { now, timeZone, defaultPreset: 'last7Days' });

describe('a preset', () => {
  it.each([
    ['today', '2026-03-01T23:00:00Z'],
    ['last24Hours', '2026-02-28T23:30:00Z'],
    ['last7Days', '2026-02-23T23:00:00Z'],
    ['last30Days', '2026-01-31T23:00:00Z'],
  ] as const)('%s ends now', (preset, from) => {
    expect(resolve({ preset })).toEqual({ from: at(from), to: NOW, timeZone: 'Europe/Berlin' });
  });

  it('begins at another moment somewhere else', () => {
    expect(resolve({ preset: 'today' }, 'UTC').from).toEqual(at('2026-03-01T00:00:00Z'));
    expect(resolve({ preset: 'today' }, 'Asia/Kolkata').from).toEqual(at('2026-03-01T18:30:00Z'));
  });

  it('has whole days, also when the clocks change in between', () => {
    const now = at('2026-03-30T10:00:00Z');

    // Seven days, of which one had 23 hours.
    expect(resolve({ preset: 'last7Days' }, 'Europe/Berlin', now).from).toEqual(
      at('2026-03-23T23:00:00Z'),
    );
  });

  it('is the default', () => {
    expect(resolve({})).toEqual(resolve({ preset: 'last7Days' }));
  });
});

describe('from and to', () => {
  it('are taken as they are', () => {
    const range = { from: at('2026-02-01T00:00:00Z'), to: at('2026-02-03T12:00:00Z') };

    expect(resolve(range)).toEqual({ ...range, timeZone: 'Europe/Berlin' });
  });

  it('end now without a to, and never later', () => {
    const from = at('2026-02-01T00:00:00Z');

    expect(resolve({ from }).to).toEqual(NOW);
    expect(resolve({ from, to: new Date(NOW.getTime() + DAY) }).to).toEqual(NOW);
  });

  it('can be a leap year apart', () => {
    const from = new Date(NOW.getTime() - 366 * DAY);

    expect(resolve({ from }).from).toEqual(from);
  });

  const past = (days: number) => new Date(NOW.getTime() - days * DAY);
  it.each([
    ['from after to', { from: past(1), to: past(2) }, 'from', 'isBeforeTo'],
    ['nothing between them', { from: past(1), to: past(1) }, 'from', 'isBeforeTo'],
    ['a range in the future', { from: past(-1), to: past(-2) }, 'from', 'isPast'],
    ['no from', { to: past(1) }, 'from', 'isDefined'],
    ['more than a year', { from: past(367) }, 'from', 'maxRange'],
    ['a preset as well', { from: past(1), preset: 'today' }, 'preset', 'eitherPresetOrRange'],
  ] as const)('are rejected with %s', (_, request, path, code) => {
    let error: AppError | undefined;
    try {
      resolve(request);
    } catch (thrown) {
      error = thrown as AppError;
    }

    expect(error?.kind).toBe('validation');
    expect(error?.details).toEqual([expect.objectContaining({ path, code })]);
  });
});
