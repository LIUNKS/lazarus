import { describe, expect, it } from 'vitest';
import { CURSE_TABLE, CURSE_TYPE_ORDER } from '../../src/scanner/constants.ts';

const FORBIDDEN_PHRASES = ['100%', 'mathematical proof', 'mathematically proven', 'guaranteed'];
const PRINTABLE_ASCII = /^[\x20-\x7e]+$/;

const entries = CURSE_TYPE_ORDER.map((curseType) => ({ curseType, ...CURSE_TABLE[curseType] }));
const texts = entries.flatMap((entry) => [entry.description, entry.exorcismStrategy]);

describe('Curse_Table constants', () => {
  it('R10.1 maps each curse type to its severity', () => {
    expect(Object.fromEntries(entries.map((entry) => [entry.curseType, entry.severity]))).toEqual({
      GLOBAL_POLLUTION: 'BLOOD_CURSE',
      VAR_HOISTING: 'HEX',
      IMPLICIT_COERCION: 'HEX',
      CALLBACK_HELL: 'BLOOD_CURSE',
      EVAL_INJECTION: 'FATAL',
      PROTOTYPE_POLLUTION: 'FATAL',
    });
    expect(Object.keys(CURSE_TABLE).sort()).toEqual([...CURSE_TYPE_ORDER].sort());
  });

  it('R10.2 R10.3 every description and strategy is printable ASCII of 10 to 500 characters after trimming', () => {
    for (const text of texts) {
      expect(text, text).toMatch(PRINTABLE_ASCII);
      expect(text.trim().length, text).toBeGreaterThanOrEqual(10);
      expect(text.trim().length, text).toBeLessThanOrEqual(500);
    }
  });

  it('R10.4 the six descriptions and the six strategies are pairwise different, and no description equals a strategy', () => {
    const descriptions = entries.map((entry) => entry.description);
    const strategies = entries.map((entry) => entry.exorcismStrategy);
    expect(new Set(descriptions).size).toBe(6);
    expect(new Set(strategies).size).toBe(6);
    for (const description of descriptions) expect(strategies).not.toContain(description);
  });

  it('R10.6 no text contains a Forbidden_Phrase, compared case-insensitively', () => {
    for (const text of texts) {
      for (const phrase of FORBIDDEN_PHRASES) expect(text.toLowerCase(), text).not.toContain(phrase);
    }
  });
});
