import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { CurseRow } from '@/lib/data/types';
import { buildLineMarkers, curseTypeAnchor, markerLabel, SEVERITY_ORDER, severityRank } from './line-markers';
import { buildScannerView, severityLabel } from './scanner-view';

const CURSE_TYPES = ['GLOBAL_POLLUTION', 'VAR_HOISTING', 'IMPLICIT_COERCION', 'CALLBACK_HELL', 'EVAL_INJECTION', 'PROTOTYPE_POLLUTION'];

const curseArbitrary: fc.Arbitrary<CurseRow> = fc.record({
  id: fc.uuid(),
  curseType: fc.constantFrom(...CURSE_TYPES),
  severity: fc.constantFrom('HEX', 'BLOOD_CURSE', 'FATAL'),
  lineNumber: fc.integer({ min: -3, max: 40 }),
  description: fc.string({ maxLength: 30 }),
  exorcismStrategy: fc.string({ maxLength: 30 }),
});
const viewArbitrary = fc.tuple(fc.array(curseArbitrary, { maxLength: 25 }), fc.integer({ min: 1, max: 35 })).map(([curses, lineCount]) => buildScannerView(curses, lineCount));

describe('R4 curse markers', () => {
  it('R4.1 has one marker for each Marked_Line and none for any other line (Requirement 4)', () => {
    // Feature: 12-grimoire-and-curse-guidance, Property 1: Markers match the marked lines
    fc.assert(
      fc.property(viewArbitrary, (view) => {
        const markers = buildLineMarkers(view.entries);
        expect([...markers.keys()].sort((a, b) => a - b)).toEqual([...view.markedLines].sort((a, b) => a - b));
        for (const [line, marker] of markers) expect(marker.line).toBe(line);
      }),
      { numRuns: 200 },
    );
  });

  it('R4.5 keeps the curses of a line in the order of the Hex Scanner list, with the stored text and the Grimoire link (Requirement 4)', () => {
    // Feature: 12-grimoire-and-curse-guidance, Property 2: Items keep the list order
    fc.assert(
      fc.property(viewArbitrary, (view) => {
        const markers = buildLineMarkers(view.entries);
        for (const [line, marker] of markers) {
          const expected = view.entries.filter((entry) => entry.anchor !== null && entry.lineNumber === line);
          expect(marker.items.map((item) => item.id)).toEqual(expected.map((entry) => entry.id));
          marker.items.forEach((item, index) => {
            const entry = expected[index]!;
            expect(item).toEqual({
              id: entry.id,
              label: entry.label,
              curseType: entry.curseType,
              severity: entry.severity,
              severityLabel: severityLabel(entry.severity),
              description: entry.description,
              grimoireHref: `/grimoire#${curseTypeAnchor(entry.curseType)}`,
            });
          });
        }
      }),
      { numRuns: 200 },
    );
  });

  it('R4.1 R4.2 shows the most serious severity and names the line and every curse in the label (Requirement 4)', () => {
    // Feature: 12-grimoire-and-curse-guidance, Property 3: Marker severity and label
    fc.assert(
      fc.property(viewArbitrary, (view) => {
        for (const marker of buildLineMarkers(view.entries).values()) {
          const lowest = Math.min(...marker.items.map((item) => severityRank(item.severity)));
          expect(severityRank(marker.severity)).toBe(lowest);
          expect(marker.items.some((item) => item.severity === marker.severity)).toBe(true);
          const label = markerLabel(marker);
          expect(label.startsWith(`Line ${marker.line}: `)).toBe(true);
          expect(label).toBe(`Line ${marker.line}: ${marker.items.map((item) => `${item.label}, ${item.severityLabel}`).join('; ')}`);
        }
      }),
      { numRuns: 200 },
    );
  });

  it('R4.2 labels a line with two curses as in the requirement example (Requirement 4)', () => {
    const view = buildScannerView(
      [
        { id: 'a', curseType: 'VAR_HOISTING', severity: 'HEX', lineNumber: 12, description: 'd', exorcismStrategy: 's' },
        { id: 'b', curseType: 'EVAL_INJECTION', severity: 'FATAL', lineNumber: 12, description: 'd', exorcismStrategy: 's' },
      ],
      20,
    );
    const marker = buildLineMarkers(view.entries).get(12)!;
    expect(marker.severity).toBe('FATAL');
    expect(markerLabel(marker)).toBe('Line 12: Eval injection, FATAL; Var hoisting, HEX');
  });

  it('R4.1 ranks the severities from FATAL to HEX and unknown values last', () => {
    expect(SEVERITY_ORDER).toEqual(['FATAL', 'BLOOD_CURSE', 'HEX']);
    expect(['HEX', 'SOMETHING', 'FATAL', 'BLOOD_CURSE'].sort((a, b) => severityRank(a) - severityRank(b))).toEqual(['FATAL', 'BLOOD_CURSE', 'HEX', 'SOMETHING']);
    expect(curseTypeAnchor('EVAL_INJECTION')).toBe('eval-injection');
  });
});
