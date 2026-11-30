import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULT_TAB, nextTabIndex, panelId, STAGE_TAB_IDS, tabForHash, tabId } from './tabs';

const hexHashArbitrary = fc.oneof(
  fc.constant('#source-heading'),
  fc.nat({ max: 100_000 }).map((line) => `#source-line-${line}`),
  fc.string({ minLength: 1, maxLength: 40 }).map((id) => `#curse-${encodeURIComponent(id)}`),
);

describe('R2 selection from the fragment', () => {
  it('R2.1 R2.3 maps any fragment to a Stage_Id or null, Stage_Ids to themselves, and Hex_Hashes to the Hex Scanner (Requirement 2)', () => {
    // Feature: 13-stage-tabs, Property 1: Fragment to tab
    fc.assert(
      fc.property(fc.string({ maxLength: 60 }), fc.constantFrom(...STAGE_TAB_IDS), hexHashArbitrary, (anything, stage, hex) => {
        const any = tabForHash(anything);
        expect(any === null || (STAGE_TAB_IDS as readonly string[]).includes(any)).toBe(true);
        expect(tabForHash(`#${stage}`)).toBe(stage);
        expect(tabForHash(stage)).toBe(stage);
        expect(tabForHash(hex)).toBe('hex-scanner');
      }),
      { numRuns: 200 },
    );
  });

  it('R2.1 keeps the selection for fragments that are neither a Stage_Id nor a Hex_Hash (Requirement 2)', () => {
    for (const hash of ['', '#', '#main', '#source-line-', '#source-line-x', '#curse-', '#laboratory-heading', '#%E0%A4%A', '#Hex-Scanner']) {
      expect(tabForHash(hash), hash).toBeNull();
    }
    expect(tabForHash('#source-line-12')).toBe('hex-scanner');
    expect(tabForHash('#s%C3%A9ance')).toBeNull();
    expect(DEFAULT_TAB).toBe('hex-scanner');
    expect(tabId('laboratory')).toBe('laboratory-tab');
    expect(panelId('laboratory')).toBe('laboratory-panel');
  });
});

describe('R3 keyboard', () => {
  it('R3.2 moves within range, undoes ArrowRight with ArrowLeft, and goes to the ends with Home and End (Requirement 3)', () => {
    // Feature: 13-stage-tabs, Property 2: Keyboard movement
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 12 }), fc.integer({ min: -50, max: 50 }), fc.string({ maxLength: 12 }), (count, index, key) => {
        for (const name of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) {
          const next = nextTabIndex(name, index, count);
          expect(next).not.toBeNull();
          expect(next).toBeGreaterThanOrEqual(0);
          expect(next).toBeLessThan(count);
        }
        const start = ((index % count) + count) % count;
        expect(nextTabIndex('ArrowLeft', nextTabIndex('ArrowRight', start, count) as number, count)).toBe(start);
        expect(nextTabIndex('Home', index, count)).toBe(0);
        expect(nextTabIndex('End', index, count)).toBe(count - 1);
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) expect(nextTabIndex(key, index, count)).toBeNull();
      }),
      { numRuns: 200 },
    );
  });

  it('R3.2 wraps around the three stage tabs (Requirement 3)', () => {
    expect(nextTabIndex('ArrowRight', 2, 3)).toBe(0);
    expect(nextTabIndex('ArrowLeft', 0, 3)).toBe(2);
    expect(nextTabIndex('Enter', 1, 3)).toBeNull();
    expect(nextTabIndex('ArrowRight', 0, 0)).toBeNull();
  });
});
