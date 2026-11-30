import { CURSE_TABLE, CURSE_TYPE_ORDER } from '@lazarus/mcp-curse-scanner';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CORPSE_STATUSES as STATUS_ORDER } from '@/lib/data/types';
import { curseLabel, severityLabel } from '@/lib/stages/scanner-view';
import { VERIFICATION_LABELS } from '@/lib/stages/verification';
import { containsForbiddenTerm } from '@/lib/stages/wording';
import { statusPresentation } from '@/lib/ui/status';
import { CORPSE_STATUSES, CURSE_TYPES, curseTypeAnchor, LAB_STATES, PLACES, RESURRECTION_TERMS, SEVERITIES, SEVERITY_ORDER } from './terms';

const ALL_ENTRIES = [...PLACES, ...RESURRECTION_TERMS, ...SEVERITIES, ...CURSE_TYPES, ...CORPSE_STATUSES, ...LAB_STATES];

describe('R1 glossary module', () => {
  it('R1.2 has one entry per curse type, in scanner order, with the texts of the Curse_Table (Requirement 1)', () => {
    expect(CURSE_TYPES.map((entry) => entry.curseType)).toEqual([...CURSE_TYPE_ORDER]);
    for (const entry of CURSE_TYPES) {
      const info = CURSE_TABLE[entry.curseType];
      expect(entry.label).toBe(curseLabel(entry.curseType));
      expect(entry.severity).toBe(info.severity);
      expect(entry.description).toBe(info.description);
      expect(entry.strategy).toBe(info.exorcismStrategy);
      expect(entry.anchor).toBe(curseTypeAnchor(entry.curseType));
    }
  });

  it('R1.2 does not repeat the texts of the Curse_Table as literals (Requirement 1)', () => {
    const source = readFileSync(new URL('./terms.ts', import.meta.url), 'utf8');
    for (const info of Object.values(CURSE_TABLE)) {
      expect(source).not.toContain(info.description.slice(0, 40));
      expect(source).not.toContain(info.exorcismStrategy.slice(0, 40));
    }
  });

  it('R1.3 orders the severities FATAL, BLOOD_CURSE, HEX, and their curse types partition the six types (Requirement 1)', () => {
    expect(SEVERITY_ORDER).toEqual(['FATAL', 'BLOOD_CURSE', 'HEX']);
    expect(SEVERITIES.map((entry) => entry.severity)).toEqual(['FATAL', 'BLOOD_CURSE', 'HEX']);
    for (const entry of SEVERITIES) {
      expect(entry.label).toBe(severityLabel(entry.severity));
      expect(entry.rank.length).toBeGreaterThan(0);
      expect(entry.meaning.length).toBeGreaterThan(20);
      for (const curseType of entry.curseTypes) expect(CURSE_TABLE[curseType].severity).toBe(entry.severity);
    }
    const grouped = SEVERITIES.flatMap((entry) => entry.curseTypes);
    expect([...grouped].sort()).toEqual([...CURSE_TYPE_ORDER].sort());
    expect(new Set(grouped).size).toBe(CURSE_TYPE_ORDER.length);
  });

  it('R1.4 has one entry per corpse status and per Laboratory state, with the existing labels (Requirement 1)', () => {
    expect(CORPSE_STATUSES.map((entry) => entry.term)).toEqual(STATUS_ORDER.map((status) => statusPresentation(status).label));
    expect(LAB_STATES.map((entry) => entry.term).sort()).toEqual(Object.values(VERIFICATION_LABELS).sort());
    expect(LAB_STATES).toHaveLength(Object.keys(VERIFICATION_LABELS).length);
  });

  it('R1.5 gives every entry a unique anchor of lowercase letters, digits, and hyphens (Requirement 1)', () => {
    const anchors = ALL_ENTRIES.map((entry) => entry.anchor);
    expect(new Set(anchors).size).toBe(anchors.length);
    for (const anchor of anchors) expect(anchor).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(anchors).toContain('status-failed');
    expect(anchors).toContain('lab-failed');
  });

  it('R1.6 contains no Forbidden_Term in any text (Requirement 1)', () => {
    for (const entry of ALL_ENTRIES) {
      for (const value of Object.values(entry)) {
        if (typeof value === 'string') expect(containsForbiddenTerm(value), value).toBe(false);
      }
    }
  });
});
