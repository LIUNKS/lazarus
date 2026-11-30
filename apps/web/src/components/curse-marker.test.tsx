import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildLineMarkers, markerLabel } from '@/lib/stages/line-markers';
import { buildScannerView } from '@/lib/stages/scanner-view';
import { containsForbiddenTerm } from '@/lib/stages/wording';
import { SCRIPT_ESCAPED, SCRIPT_TEXT, curseRow } from '@/lib/testing/stage-fixtures';
import { CodeView } from './code-view';
import { CurseMarkerDetails } from './curse-marker';

const CODE = 'var a = 1;\nif (a == 1) {\n  eval(text);\n}\n';
const CURSES = [
  curseRow({ id: 'c-var', curseType: 'VAR_HOISTING', severity: 'HEX', lineNumber: 1 }),
  curseRow({ id: 'c-eq', curseType: 'IMPLICIT_COERCION', severity: 'HEX', lineNumber: 2 }),
  curseRow({ id: 'c-eval', curseType: 'EVAL_INJECTION', severity: 'FATAL', lineNumber: 3, description: SCRIPT_TEXT }),
  curseRow({ id: 'c-var-3', curseType: 'VAR_HOISTING', severity: 'HEX', lineNumber: 3 }),
  // A line outside the source has no marker.
  curseRow({ id: 'c-far', curseType: 'CALLBACK_HELL', severity: 'BLOOD_CURSE', lineNumber: 99 }),
];
const view = buildScannerView(CURSES, 4);
const markers = buildLineMarkers(view.entries);
const count = (html: string, text: string) => html.split(text).length - 1;

describe('R4 curse markers in CodeView', () => {
  const html = renderToStaticMarkup(<CodeView code={CODE} markedLines={view.markedLines} markers={markers} />);

  it('R4.1 R4.2 renders one button per Marked_Line, named by the line and its curses (Requirement 4)', () => {
    expect(count(html, '<button')).toBe(view.markedLines.size);
    expect(count(html, '<button')).toBe(3);
    for (const marker of markers.values()) expect(html).toContain(`aria-label="${markerLabel(marker)}"`);
    expect(html).toContain('aria-label="Line 3: Eval injection, FATAL; Var hoisting, HEX"');
    // The target is at least 24 by 24 CSS pixels (h-6 is 24 px, w-7 is 28 px).
    expect(html).toMatch(/<button[^>]*class="[^"]*\bh-6\b[^"]*\bw-7\b/);
    expect(html).toContain('aria-haspopup="dialog"');
  });

  it('R4.8 keeps the line marker and the hidden text of each marked line (Requirement 4)', () => {
    expect(count(html, 'Curse on this line')).toBe(3);
    expect(html).toMatch(/<li id="source-line-3" class="[^"]*border-curse/);
    expect(html).toMatch(/<li id="source-line-4" class="[^"]*border-transparent/);
  });

  it('R4.9 renders no Curse_Marker without markers, as in the Laboratory (Requirement 4)', () => {
    const plain = renderToStaticMarkup(<CodeView code={CODE} label="Resurrected TypeScript" idPrefix="modern" tone="verified" />);
    expect(plain).not.toContain('<button');
    const markedOnly = renderToStaticMarkup(<CodeView code={CODE} markedLines={view.markedLines} />);
    expect(markedOnly).not.toContain('<button');
    expect(count(markedOnly, 'Curse on this line')).toBe(3);
  });
});

describe('R4 curse popover content', () => {
  const marker = markers.get(3)!;
  const html = renderToStaticMarkup(<CurseMarkerDetails marker={marker} />);

  it('R4.5 lists every curse of the line in list order with its severity, description, and both links (Requirement 4)', () => {
    expect(html.indexOf('Eval injection')).toBeLessThan(html.indexOf('Var hoisting'));
    expect(html).toContain('href="#curse-c-eval"');
    expect(html).toContain('href="#curse-c-var-3"');
    expect(count(html, 'Details in the Hex Scanner')).toBe(2);
    expect(html).toContain('href="/grimoire#eval-injection"');
    expect(html).toContain('Eval injection in the Grimoire');
    expect(html).toContain('href="/grimoire#var-hoisting"');
    expect(html).toContain('>FATAL<');
    expect(html).toContain('>HEX<');
  });

  it('R4.7 renders a stored description as text only (Requirement 4)', () => {
    expect(html).toContain(SCRIPT_ESCAPED);
    expect(html).not.toContain(SCRIPT_TEXT);
  });

  it('R4.4 R4.6 opens on hover only for a fine pointer, and keeps focus on the marker for a hover popover (Requirement 4)', () => {
    const source = readFileSync(new URL('./curse-marker.tsx', import.meta.url), 'utf8');
    expect(source).toContain("'(hover: hover) and (pointer: fine)'");
    expect(source).toMatch(/onOpenAutoFocus=\{\(event\) => \{\s*if \(hovered\) event\.preventDefault\(\);/);
    // A link of the popover keeps focus where it leads, so the page does not scroll back to the marker.
    expect(source).toMatch(/onCloseAutoFocus=\{\(event\) => \{\s*if \(hovered \|\| navigating\.current\) event\.preventDefault\(\);/);
    expect(source).not.toContain('dangerouslySetInnerHTML');
    // Only types come from the stage modules, so no scanner code reaches the client bundle.
    expect(source).toContain("import type { LineMarker } from '@/lib/stages/line-markers';");
    expect(source).not.toMatch(/from '@\/lib\/glossary|from '@lazarus\//);
  });

  it('R1.6 authors no Forbidden_Term (Requirement 1)', () => {
    for (const file of ['./curse-marker.tsx', './ui/popover.tsx', './code-view.tsx']) {
      expect(containsForbiddenTerm(readFileSync(new URL(file, import.meta.url), 'utf8')), file).toBe(false);
    }
  });
});
