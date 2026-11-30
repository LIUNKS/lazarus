// Every explanation of the words and symbols of Lazarus (12-grimoire-and-curse-guidance, Requirement 1). Pure module: no
// framework imports, no process.env. The Grimoire page, the severity legend, and the curse popover read their texts from
// here. The severity, description, and exorcism strategy of each curse type come from the Curse_Table of the scanner.
import { CURSE_TABLE, CURSE_TYPE_ORDER, type CurseType, type Severity } from '@lazarus/mcp-curse-scanner';
import { CORPSE_STATUSES as STATUS_ORDER, type CorpseStatus } from '@/lib/data/types';
import { curseTypeAnchor, SEVERITY_ORDER as STAGE_SEVERITY_ORDER, severityRank } from '@/lib/stages/line-markers';
import { curseLabel, severityLabel } from '@/lib/stages/scanner-view';
import { VERIFICATION_LABELS, type VerificationState } from '@/lib/stages/verification';
import { statusPresentation } from '@/lib/ui/status';

export { curseTypeAnchor, severityRank };

export interface TermEntry {
  anchor: string;
  term: string;
  definition: string;
}

export interface SeverityEntry {
  anchor: string;
  severity: Severity;
  label: string;
  rank: string;
  meaning: string;
  curseTypes: CurseType[];
}

export interface CurseTypeEntry {
  anchor: string;
  curseType: CurseType;
  label: string;
  severity: Severity;
  description: string;
  strategy: string;
}

export const SEVERITY_ORDER: readonly Severity[] = STAGE_SEVERITY_ORDER;

const kebab = (value: string) => curseTypeAnchor(value);

/** `BLOOD_CURSE` becomes `severity-blood-curse`. */
export function severityAnchor(severity: string): string {
  return `severity-${kebab(severity)}`;
}

export const PLACES: readonly TermEntry[] = [
  {
    anchor: 'the-morgue',
    term: 'The Morgue',
    definition: 'The home page. It lists the sample corpses that anyone can open and, after sign-in, your latest corpses.',
  },
  {
    anchor: 'the-crypt',
    term: 'The Crypt',
    definition: 'Your private history after you sign in with GitHub. Only you can see the corpses in it.',
  },
  {
    anchor: 'the-grimoire',
    term: 'The Grimoire',
    definition: 'This page. It explains every term, symbol, and state that Lazarus shows.',
  },
];

export const RESURRECTION_TERMS: readonly TermEntry[] = [
  {
    anchor: 'corpse',
    term: 'Corpse',
    definition: 'A legacy JavaScript module stored in Lazarus (ES3, ES5 with jQuery, or legacy Node). Sample corpses are read-only and show precomputed results.',
  },
  {
    anchor: 'curse',
    term: 'Curse',
    definition: 'A finding of the Hex Scanner: a legacy pattern with a type, a severity, and the exact line where it appears.',
  },
  {
    anchor: 'hex-scanner',
    term: 'Hex Scanner',
    definition: 'A static analyzer that parses the source and reports every curse with its line. It is deterministic: the same source always gives the same curses.',
  },
  {
    anchor: 'exorcism-strategy',
    term: 'Exorcism strategy',
    definition: 'The fix that the Hex Scanner suggests for a curse type.',
  },
  {
    anchor: 'seance',
    term: 'Séance',
    definition: 'The extraction of the business logic of a corpse into a spec: EARS requirements, a design, and input and output invariants. The owner approves the spec before the reincarnation.',
  },
  {
    anchor: 'seance-chamber',
    term: 'Séance Chamber',
    definition: 'The stage of the corpse page that shows the séance spec.',
  },
  {
    anchor: 'reincarnation',
    term: 'Reincarnation',
    definition: 'Strict TypeScript generated from the approved spec, together with a property-based test that compares it with the legacy function.',
  },
  {
    anchor: 'laboratory',
    term: 'Laboratory',
    definition: 'The stage of the corpse page that shows the reincarnation and its equivalence evidence.',
  },
  {
    anchor: 'equivalence-evidence',
    term: 'Equivalence evidence',
    definition:
      'The number of generated inputs on which the legacy and the modern function gave the same outcome in a fast-check run. It is empirical evidence about the inputs that ran, not a statement about every possible input.',
  },
];

const SEVERITY_TEXTS: Readonly<Record<Severity, { rank: string; meaning: string }>> = {
  FATAL: {
    rank: 'Most serious',
    meaning: 'A security risk: the code can run injected text as code, or input can change the prototype of every object.',
  },
  BLOOD_CURSE: {
    rank: 'Serious',
    meaning: 'Shared mutable state or deeply nested control flow that changes how the code behaves and makes it hard to test.',
  },
  HEX: {
    rank: 'Least serious',
    meaning: 'A readability and maintenance risk: scoping or comparisons that can surprise the next reader.',
  },
};

export const SEVERITIES: readonly SeverityEntry[] = SEVERITY_ORDER.map((severity) => ({
  anchor: severityAnchor(severity),
  severity,
  label: severityLabel(severity),
  rank: SEVERITY_TEXTS[severity].rank,
  meaning: SEVERITY_TEXTS[severity].meaning,
  curseTypes: CURSE_TYPE_ORDER.filter((curseType) => CURSE_TABLE[curseType].severity === severity),
}));

export const CURSE_TYPES: readonly CurseTypeEntry[] = CURSE_TYPE_ORDER.map((curseType) => ({
  anchor: curseTypeAnchor(curseType),
  curseType,
  label: curseLabel(curseType),
  severity: CURSE_TABLE[curseType].severity,
  description: CURSE_TABLE[curseType].description,
  strategy: CURSE_TABLE[curseType].exorcismStrategy,
}));

const STATUS_DEFINITIONS: Readonly<Record<CorpseStatus, string>> = {
  INFECTED: 'No séance is stored yet.',
  IN_SEANCE: 'A séance spec is stored, and no equivalence check has passed or failed yet.',
  RESURRECTED: 'The stored equivalence check of the reincarnation passed.',
  FAILED: 'The stored equivalence check found an input on which the legacy and the modern function differ.',
};

export const CORPSE_STATUSES: readonly TermEntry[] = STATUS_ORDER.map((status) => ({
  anchor: `status-${kebab(status)}`,
  term: statusPresentation(status).label,
  definition: STATUS_DEFINITIONS[status],
}));

const LAB_STATE_ORDER: readonly VerificationState[] = ['VERIFIED', 'FAILED', 'NOT_RUN', 'INCOMPLETE'];

const LAB_DEFINITIONS: Readonly<Record<VerificationState, string>> = {
  VERIFIED: 'The property-based test passed. The evidence states the exact number of generated inputs.',
  FAILED: 'The test found an input on which the two functions differ, and the page shows it.',
  NOT_RUN: 'A reincarnation is stored, but no test result is.',
  INCOMPLETE: 'A passing result is stored without a valid run count, so no evidence can be shown.',
};

export const LAB_STATES: readonly TermEntry[] = LAB_STATE_ORDER.map((state) => ({
  anchor: `lab-${kebab(state)}`,
  term: VERIFICATION_LABELS[state],
  definition: LAB_DEFINITIONS[state],
}));

