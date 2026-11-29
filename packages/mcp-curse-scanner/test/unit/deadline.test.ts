import { describe, expect, it } from 'vitest';
import { createDeadline, ScanAbort } from '../../src/scanner/deadline.ts';

/** A clock that only moves when the test moves it. */
function fakeClock(start = 1_000) {
  let time = start;
  return {
    now: () => time,
    advance: (ms: number) => {
      time += ms;
    },
  };
}

describe('scan deadline', () => {
  it('R12.4 does not abort at exactly the time budget', () => {
    const clock = fakeClock();
    const deadline = createDeadline({ now: clock.now, timeBudgetMs: 100 });
    clock.advance(100);
    expect(() => deadline.check()).not.toThrow();
  });

  it('R12.4 aborts with TIMEOUT one tick after the time budget', () => {
    const clock = fakeClock();
    const deadline = createDeadline({ now: clock.now, timeBudgetMs: 100 });
    clock.advance(101);
    let error: unknown;
    try {
      deadline.check();
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(ScanAbort);
    expect((error as ScanAbort).code).toBe('TIMEOUT');
  });

  it('R12.4 step reads the clock once every 256 units of work', () => {
    let reads = 0;
    const deadline = createDeadline({
      now: () => {
        reads += 1;
        return 0;
      },
      timeBudgetMs: 100,
    });
    expect(reads).toBe(1); // the start time
    for (let i = 0; i < 255; i += 1) deadline.step();
    expect(reads).toBe(1);
    deadline.step();
    expect(reads).toBe(2);
    for (let i = 0; i < 256; i += 1) deadline.step();
    expect(reads).toBe(3);
  });

  it('R12.4 a step past the budget aborts only when the clock is read', () => {
    const clock = fakeClock();
    const deadline = createDeadline({ now: clock.now, timeBudgetMs: 10 });
    clock.advance(11);
    for (let i = 0; i < 255; i += 1) expect(() => deadline.step()).not.toThrow();
    expect(() => deadline.step()).toThrow(ScanAbort);
  });
});
