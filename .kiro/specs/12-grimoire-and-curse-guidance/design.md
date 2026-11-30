# Design Document
## Overview
All explanatory text lives in one pure module, `apps/web/src/lib/glossary/terms.ts`. Three places render it:
- `/grimoire`, a static Server Component page;
- the Severity_Legend, a Server Component in the Hex Scanner panel;
- the Curse_Popover, the only new client module, which gets plain data from the server-rendered `CodeView`.

The curse texts come from `CURSE_TABLE` of the scanner, so the Grimoire and the scanner cannot drift apart. The database, the pipeline, and the scanner logic do not change.
## Glossary module (`lib/glossary/terms.ts`)
It imports only pure modules: `CURSE_TABLE` and `CURSE_TYPE_ORDER` (from `@lazarus/mcp-curse-scanner`), `curseLabel` and `severityLabel` (`lib/stages/scanner-view.ts`), `statusPresentation` (`lib/ui/status.ts`), and `VERIFICATION_LABELS` (`lib/stages/verification.ts`).
```ts
interface TermEntry { anchor: string; term: string; definition: string }
interface SeverityEntry { anchor: string; severity: Severity; label: string; rank: string; meaning: string; curseTypes: CurseType[] }
interface CurseTypeEntry { anchor: string; curseType: CurseType; label: string; severity: Severity; description: string; strategy: string }
export const SEVERITY_ORDER: readonly Severity[];          // ['FATAL', 'BLOOD_CURSE', 'HEX']
export const PLACES: readonly TermEntry[];
export const RESURRECTION_TERMS: readonly TermEntry[];
export const SEVERITIES: readonly SeverityEntry[];        // curseTypes filtered from CURSE_TYPE_ORDER by CURSE_TABLE severity
export const CURSE_TYPES: readonly CurseTypeEntry[];      // description and strategy read from CURSE_TABLE
export const CORPSE_STATUSES: readonly TermEntry[];       // term = statusPresentation(status).label
export const LAB_STATES: readonly TermEntry[];            // term = VERIFICATION_LABELS[state]
export function curseTypeAnchor(curseType: string): string;  // 'EVAL_INJECTION' -> 'eval-injection'
export function severityRank(severity: string): number;      // index in SEVERITY_ORDER; unknown values rank last
```
Anchors: curse types use the kebab-case type (`eval-injection`); severities `severity-fatal`, `severity-blood-curse`, `severity-hex`; statuses `status-<kebab>`; Laboratory states `lab-<kebab>`. The prefixes keep `FAILED` (a status and a state) unique.
### Texts
Severities (the rank and meaning were approved by the user):
| Severity | Rank | Meaning |
|---|---|---|
| `FATAL` | Most serious | A security risk: the code can run injected text as code, or input can change the prototype of every object. |
| `BLOOD_CURSE` | Serious | Shared mutable state or deeply nested control flow that changes how the code behaves and makes it hard to test. |
| `HEX` | Least serious | A readability and maintenance risk: scoping or comparisons that can surprise the next reader. |

Places:
- **The Morgue**: The home page. It lists the sample corpses that anyone can open and, after sign-in, your latest corpses.
- **The Crypt**: Your private history after you sign in with GitHub. Only you can see the corpses in it.
- **The Grimoire**: This page. It explains every term, symbol, and state that Lazarus shows.

The resurrection:
- **Corpse**: A legacy JavaScript module stored in Lazarus (ES3, ES5 with jQuery, or legacy Node). Sample corpses are read-only and show precomputed results.
- **Curse**: A finding of the Hex Scanner: a legacy pattern with a type, a severity, and the exact line where it appears.
- **Hex Scanner**: A static analyzer that parses the source and reports every curse with its line. It is deterministic: the same source always gives the same curses.
- **Exorcism strategy**: The fix that the Hex Scanner suggests for a curse type.
- **Séance**: The extraction of the business logic of a corpse into a spec: EARS requirements, a design, and input and output invariants. The owner approves the spec before the reincarnation.
- **Séance Chamber**: The stage of the corpse page that shows the séance spec.
- **Reincarnation**: Strict TypeScript generated from the approved spec, together with a property-based test that compares it with the legacy function.
- **Laboratory**: The stage of the corpse page that shows the reincarnation and its equivalence evidence.
- **Equivalence evidence**: The number of generated inputs on which the legacy and the modern function gave the same outcome in a fast-check run. It is empirical evidence about the inputs that ran, not a statement about every possible input.

Corpse statuses:
- **Infected**: No séance is stored yet.
- **In séance**: A séance spec is stored, and no equivalence check has passed or failed yet.
- **Resurrected**: The stored equivalence check of the reincarnation passed.
- **Failed**: The stored equivalence check found an input on which the legacy and the modern function differ.

Laboratory states:
- **Verified**: The property-based test passed. The evidence states the exact number of generated inputs.
- **Failed**: The test found an input on which the two functions differ, and the page shows it.
- **Not verified yet**: A reincarnation is stored, but no test result is.
- **Incomplete**: A passing result is stored without a valid run count, so no evidence can be shown.
## Grimoire page (`app/grimoire/page.tsx`)
- It is a Server Component with `metadata = { title: 'The Grimoire' }` and no data access.
- It renders an `h1`, one introductory sentence, and six `section`s, each with an `h2` and a `<dl>`.
- Each `<dt>` carries the anchor id and `scroll-mt-20`.
- Severity terms show `SeverityGlyph` (decorative) before the label, and the definition links to the curse types of that severity.
- Curse type terms show the label and the technical name in `<code>`. The definition shows the severity, the description, and "Exorcism strategy: ...".
## Navigation (`components/site-header.tsx`)
- `<NavLink href="/">Morgue</NavLink>` becomes `<NavLink href="/grimoire">Grimoire</NavLink>`, rendered for every viewer before the Member links.
- The logo link gets `aria-label="Lazarus, The Morgue"`. The label contains the visible text, as WCAG 2.5.3 requires.
## Curse markers
### Pure model (`lib/stages/line-markers.ts`)
```ts
interface MarkerItem { id: string; label: string; curseType: string; severity: string; severityLabel: string; description: string; grimoireHref: string }
interface LineMarker { line: number; severity: string; items: MarkerItem[] }
export function buildLineMarkers(entries: readonly ScannerEntry[]): Map<number, LineMarker>;
export function markerLabel(marker: LineMarker): string;   // "Line 12: Eval injection, FATAL; Var hoisting, HEX"
```
- Only entries whose `anchor` is not null are used, so the keys equal `ScannerView.markedLines`.
- `items` keep the order of the Hex Scanner list.
- `severity` is the item with the lowest `severityRank`. For example, a line with a `HEX` and a `FATAL` curse shows the skull.
- `grimoireHref` is `/grimoire#<curseTypeAnchor>`.
### `CodeView` (`components/code-view.tsx`)
- The prop `severityByLine` is replaced by `markers?: ReadonlyMap<number, LineMarker>`.
- The margin cell of a marked line stops being `aria-hidden` and contains `<CurseMarker marker={...} />`.
- Every other part of the line stays as it is: the crimson border, the `sr-only` text, the line number, and the code.
- `CodeView` stays a Server Component.
- The corpse page builds `markers` from `scannerView.entries` and removes its local `severityByLine` loop.
### `CurseMarker` (`components/curse-marker.tsx`, `'use client'`)
- It is built on `components/ui/popover.tsx`, the shadcn wrapper of the Radix Popover from the installed `radix-ui` package, so no dependency is added.
- The trigger is a `button` (`aria-label={markerLabel(marker)}`, `h-6 w-7`) that contains `SeverityGlyph`.
- The open state is controlled. `openedBy: 'press' | 'hover'` records why the popover opened.
  - A press (click, tap, Enter, Space) toggles the popover. Radix moves focus into the content and returns it to the trigger on Escape.
  - Hover: in an effect, only if `matchMedia('(hover: hover) and (pointer: fine)').matches`, the component listens to `pointerenter` and `pointerleave` on `button.closest('li')`. It opens after 200 ms and closes 150 ms after the pointer has left both the line and the content. The content cancels the close on `pointerenter`.
  - When the popover was opened by hover, `onOpenAutoFocus` and `onCloseAutoFocus` call `preventDefault()`, so hovering never moves focus.
- Content (`side="right"`, `align="start"`, portalled, `max-w-sm`): one block per item.
  - The label, and a `Badge` with the glyph and the severity label.
  - The stored description as text.
  - A link "Details in the Hex Scanner" (`#curse-<id>`) and a link "<label> in the Grimoire" (`grimoireHref`).
- At most one popover is open at a time: Radix closes an open popover on an outside pointer down, and a hover popover closes when the pointer leaves its line.
- Check the installed `radix-ui` Popover API (props of `Root`, `Content`, and `Trigger`) before writing the component.
## Hex Scanner panel (`components/stages/hex-scanner-panel.tsx`)
- `SeverityLegend` (`components/stages/severity-legend.tsx`, Server Component) is a `<details>` with the summary "What the symbols mean". It renders `SEVERITIES` as a list (glyph, label, rank, meaning, curse type labels) and ends with "All terms in the Grimoire" (`/grimoire`). It is inserted after the summary badges, before the list of curses by line.
- The "Curses by type" badges are wrapped in links to `/grimoire#<curseTypeAnchor>`.
- Each `li` of the list of curses by line gets `id="curse-<id>"` and `scroll-mt-20`.
## Files of other specs touched
| File | Owner | Change |
|---|---|---|
| `packages/mcp-curse-scanner/src/lib.ts` | 02 | Additive: export `CURSE_TABLE`, `CURSE_TYPE_ORDER`, and the type `CurseInfo`. |
| `apps/web/src/components/site-header.tsx` | 04 | Grimoire link instead of Morgue; logo `aria-label`. |
| `apps/web/src/components/code-view.tsx` | 06 | `markers` instead of `severityByLine`; `CurseMarker` in the margin. |
| `apps/web/src/components/stages/hex-scanner-panel.tsx` | 06 | Legend, type links, item ids. |
| `apps/web/src/app/corpses/[id]/page.tsx` | 04/06/09/10 | Builds `markers` with `buildLineMarkers`. |
| `code-view.test.tsx`, `hex-scanner-panel.test.tsx` | 06 | Updated to the new markup only where it changed. |
## Testing
- `lib/glossary/terms.test.ts`:
  - one entry per curse type in `CURSE_TYPE_ORDER` order, with the texts equal to `CURSE_TABLE`;
  - the severity groups partition the six types;
  - one entry per corpse status and per Laboratory state, with the labels of the existing functions;
  - the anchors are unique and match `^[a-z0-9-]+$`;
  - no Forbidden_Term in any text.
- `lib/stages/line-markers.test.ts` (property-based, `numRuns: 200`):
  - the keys equal `buildScannerView(...).markedLines`;
  - the items of a line are the entries of that line, in the same order;
  - the marker severity has the lowest rank of its items;
  - `markerLabel` names the line and every item.
- Static markup tests:
  - The Grimoire page has the section order, the `<dt id>` anchors, and no Forbidden_Term.
  - The header has no "Morgue" link, the first link goes to `/grimoire`, and the logo has its label.
  - `CodeView` renders one `button` per marked line with the label from `markerLabel` and none for the Laboratory view, and a description containing `<script>` is escaped.
  - The Hex Scanner panel has the closed `details`, the type links, and the `curse-<id>` ids.
- Manual check in `next dev`:
  - With a mouse: hover opens and closes the popover.
  - With the keyboard: Tab, Enter, and Escape return focus to the marker.
  - With touch emulation: a tap opens the popover and hover does nothing.
  - With JavaScript disabled: the source view and the Hex Scanner list are unchanged.
