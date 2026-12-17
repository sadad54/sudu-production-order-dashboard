import { createFixedClock, systemClock } from '../../src/shared/clock';

describe('createFixedClock', () => {
  it('always reports the same moment and UTC calendar date', () => {
    const clock = createFixedClock('2026-12-18T10:00:00Z');
    expect(clock.now().toISOString()).toBe('2026-12-18T10:00:00.000Z');
    expect(clock.today()).toBe('2026-12-18');
  });

  it('uses the UTC date even late in the evening west of UTC', () => {
    expect(createFixedClock('2026-12-18T23:30:00-05:00').today()).toBe('2026-12-19');
  });

  it('returns a fresh Date each call so callers cannot mutate the clock', () => {
    const clock = createFixedClock('2026-12-18T10:00:00Z');
    clock.now().setUTCFullYear(1999);
    expect(clock.today()).toBe('2026-12-18');
  });

  it('rejects an unparseable timestamp', () => {
    expect(() => createFixedClock('not a date')).toThrow(RangeError);
  });
});

describe('systemClock', () => {
  it('reports the current moment', () => {
    const before = Date.now();
    const now = systemClock.now().getTime();
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(Date.now());
  });

  it("reports today's UTC date", () => {
    expect(systemClock.today()).toBe(new Date().toISOString().slice(0, 10));
  });
});
