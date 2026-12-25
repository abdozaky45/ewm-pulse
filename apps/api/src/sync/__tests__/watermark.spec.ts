import { advanceWatermark, latestOf, planRun, type Watermark } from '../domain/watermark';

const MINUTE = 60_000;
const at = (time: string) => new Date(`2026-03-18T${time}Z`);

const WATERMARK: Watermark = {
  highWaterMark: at('11:58:00'),
  lastFullSyncAt: at('01:00:00'),
};
const REQUEST = {
  requestedMode: 'delta',
  watermark: WATERMARK,
  now: at('12:00:00'),
  overlapMs: 5 * MINUTE,
} as const;

describe('planRun', () => {
  it('reads what has changed since the watermark, and a little more', () => {
    expect(planRun(REQUEST)).toEqual({ mode: 'delta', changedSince: at('11:53:00') });
  });

  it('reads everything the first time', () => {
    expect(planRun({ ...REQUEST, watermark: undefined })).toEqual({ mode: 'full' });
  });

  it('reads everything when asked to', () => {
    expect(planRun({ ...REQUEST, requestedMode: 'full' })).toEqual({ mode: 'full' });
  });

  it('reads everything when the rule of the entity says so, and otherwise not', () => {
    const needsFullSync = jest.fn().mockReturnValueOnce(true).mockReturnValueOnce(false);

    expect(planRun({ ...REQUEST, needsFullSync })).toEqual({ mode: 'full' });
    expect(planRun({ ...REQUEST, needsFullSync }).mode).toBe('delta');
    expect(needsFullSync).toHaveBeenCalledWith(WATERMARK.lastFullSyncAt, REQUEST.now);
  });
});

describe('advanceWatermark', () => {
  const READ = { mode: 'delta', startedAt: at('12:00:00'), latestChange: at('11:59:30') } as const;

  it('moves to the latest change, and not to our own time, which SAP may not have reached yet', () => {
    expect(advanceWatermark(WATERMARK, READ)).toEqual({
      highWaterMark: at('11:59:30'),
      lastFullSyncAt: WATERMARK.lastFullSyncAt,
    });
  });

  it('never passes the start of the run, because other records can have changed since', () => {
    const { highWaterMark } = advanceWatermark(WATERMARK, {
      ...READ,
      latestChange: at('12:00:20'),
    });

    expect(highWaterMark).toEqual(READ.startedAt);
  });

  it('stays when nothing has changed', () => {
    expect(advanceWatermark(WATERMARK, { ...READ, latestChange: null })).toEqual(WATERMARK);
  });

  it('never goes back, although the overlap was read again', () => {
    const { highWaterMark } = advanceWatermark(WATERMARK, {
      ...READ,
      latestChange: at('11:54:00'),
    });

    expect(highWaterMark).toEqual(WATERMARK.highWaterMark);
  });

  it('notes a full sync', () => {
    expect(advanceWatermark(WATERMARK, { ...READ, mode: 'full' }).lastFullSyncAt).toEqual(
      READ.startedAt,
    );
  });

  it('begins at the start of the run when a first sync finds nothing', () => {
    expect(advanceWatermark(undefined, { ...READ, mode: 'full', latestChange: null })).toEqual({
      highWaterMark: READ.startedAt,
      lastFullSyncAt: READ.startedAt,
    });
  });
});

it('finds the latest of the times that are known', () => {
  expect(latestOf([null, at('10:00:00'), at('11:00:00'), null])).toEqual(at('11:00:00'));
  expect(latestOf([null])).toBeNull();
  expect(latestOf([])).toBeNull();
});
