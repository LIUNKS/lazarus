// The curse markers of the legacy source view (12-grimoire-and-curse-guidance, Requirement 4). Pure module: no framework
// imports, no process.env. The Glossary_Module re-exports the anchor and rank helpers, so both use the same rules.
import { severityLabel, type ScannerEntry } from './scanner-view';

/** Severities from the most to the least serious. */
export const SEVERITY_ORDER = ['FATAL', 'BLOOD_CURSE', 'HEX'] as const;

export interface MarkerItem {
  id: string;
  label: string;
  curseType: string;
  severity: string;
  severityLabel: string;
  description: string;
  grimoireHref: string;
}

export interface LineMarker {
  line: number;
  /** The most serious severity of the line, shown as the glyph of the marker. */
  severity: string;
  /** The curses of the line, in the order of the Hex Scanner list. */
  items: MarkerItem[];
}

/** The index of a severity in SEVERITY_ORDER. An unknown value ranks after every known one. */
export function severityRank(severity: string): number {
  const index = (SEVERITY_ORDER as readonly string[]).indexOf(severity);
  return index === -1 ? SEVERITY_ORDER.length : index;
}

/** `EVAL_INJECTION` becomes `eval-injection`, the anchor of the curse type on the Grimoire page. */
export function curseTypeAnchor(curseType: string): string {
  return curseType
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** One marker per line that exists in the source and has at least one curse (the keys equal `ScannerView.markedLines`). */
export function buildLineMarkers(entries: readonly ScannerEntry[]): Map<number, LineMarker> {
  const markers = new Map<number, LineMarker>();
  for (const entry of entries) {
    if (entry.anchor === null) continue;
    const item: MarkerItem = {
      id: entry.id,
      label: entry.label,
      curseType: entry.curseType,
      severity: entry.severity,
      severityLabel: severityLabel(entry.severity),
      description: entry.description,
      grimoireHref: `/grimoire#${curseTypeAnchor(entry.curseType)}`,
    };
    const marker = markers.get(entry.lineNumber);
    if (marker === undefined) {
      markers.set(entry.lineNumber, { line: entry.lineNumber, severity: entry.severity, items: [item] });
    } else {
      marker.items.push(item);
      if (severityRank(entry.severity) < severityRank(marker.severity)) marker.severity = entry.severity;
    }
  }
  return markers;
}

/** The accessible name of a marker, for example "Line 12: Eval injection, FATAL; Var hoisting, HEX". */
export function markerLabel(marker: LineMarker): string {
  return `Line ${marker.line}: ${marker.items.map((item) => `${item.label}, ${item.severityLabel}`).join('; ')}`;
}
