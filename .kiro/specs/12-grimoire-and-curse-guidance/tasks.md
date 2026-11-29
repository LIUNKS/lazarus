# Implementation Plan
## Preconditions
- Specs 02, 04, 06, and 09 are implemented.
- `radix-ui` (1.8.x) is installed in `apps/web` and exports `Popover`. No dependency is added.
## Scope and conventions
- Work inside `apps/web/`. The files of other specs that may change are listed in "Files of other specs touched" in `design.md`. The only file outside `apps/web/` is the additive export in `packages/mcp-curse-scanner/src/lib.ts`.
- `components/curse-marker.tsx` and `components/ui/popover.tsx` are the only new client modules.
- Curse types, severities, and statuses keep their technical names. No themed renames.
- Tests follow `testing-conventions.md`: `vitest run` only, an explicit `numRuns`, the first line of a property-based `it` body is `// Feature: 12-grimoire-and-curse-guidance, Property <N>: <title>`, and test names start with `R<n>.<m>`.
## Tasks
- [x] 1. Export `CURSE_TABLE`, `CURSE_TYPE_ORDER`, and `CurseInfo` from `packages/mcp-curse-scanner/src/lib.ts`; run that package's build, lint, and tests
  - _Requirements: 1.2_
- [x] 2. Write `src/lib/glossary/terms.ts` and `terms.test.ts`
  - _Requirements: 1.1 to 1.7_
  - Task note: `curseTypeAnchor`, `severityRank`, and `SEVERITY_ORDER` are defined in `lib/stages/line-markers.ts` and re-exported by `terms.ts`. The 06 boundary test (`test/stages-boundaries.test.ts`, R9.8) lets a module of `lib/stages/` import only other stage modules, `lib/ui/format`, `lib/ui/status`, and `lib/data/types`, so `line-markers.ts` cannot import the Glossary_Module; defining the helpers there keeps one source for both.
- [x] 3. Write `src/app/grimoire/page.tsx` and its static markup test
  - _Requirements: 2.1 to 2.6_
  - Task note: the page sets `metadata.title` to "The Grimoire"; the root layout template appends the site name, so the browser shows "The Grimoire | Lazarus", like "The Crypt" (Requirement 2 criterion 6).
- [x] 4. Replace the Morgue link with the Grimoire link and label the logo link in `site-header.tsx`; write a static check of the header (no header test exists yet)
  - _Requirements: 3.1 to 3.4_
- [x] 5. Checkpoint: `pnpm --filter @lazarus/web lint` and `pnpm --filter @lazarus/web test`; open `/grimoire` as a Visitor and as a Member in `next dev`
  - Task note (2026-11-29): lint and the web tests passed; `/grimoire` answered 200 to a Visitor in `next dev` and rendered the six sections. The Member view was checked from the source: the page reads no session or data.
- [x] 6. Curse markers
  - [x] 6.1 Write `src/lib/stages/line-markers.ts` and `line-markers.test.ts` (Properties 1 to 3)
    - _Requirements: 4.1, 4.2, 4.5_
  - [x] 6.2 Check the installed Radix Popover API, then add `src/components/ui/popover.tsx` (shadcn wrapper) and write `src/components/curse-marker.tsx`
    - _Requirements: 4.3 to 4.7_
    - Task note: installed `radix-ui` 1.8.1 (`@radix-ui/react-popover` 1.3): `Root` takes `open`, `onOpenChange`, and `modal`; `Content` takes `side`, `align`, `onOpenAutoFocus`, and `onCloseAutoFocus`. The popover body is the exported `CurseMarkerDetails`, so a static test can check its markup (Radix renders no closed content on the server). A link of the popover also skips the focus return: without that, Radix focused the marker again after "Details in the Hex Scanner" and the page scrolled back to the source line (found in the manual check of task 8).
  - [x] 6.3 Replace `severityByLine` with `markers` in `CodeView` and the corpse page; update `code-view.test.tsx`
    - _Requirements: 4.1, 4.2, 4.7, 4.8, 4.9_
- [x] 7. Write `SeverityLegend`; add it, the curse type links, and the `curse-<id>` ids to `HexScannerPanel`; update `hex-scanner-panel.test.tsx`
  - _Requirements: 5.1 to 5.3_
- [x] 8. Checkpoint: `pnpm exec turbo run build lint test --filter=@lazarus/web...`; in `next dev`, check a sample corpse with a mouse (hover), the keyboard (Tab, Enter, Escape), touch emulation (tap, no hover), and JavaScript disabled
  - Task note (2026-11-29): `pnpm exec turbo run build lint test --filter=@lazarus/web...` passed for the web app (102 files, 1,243 tests). Under that parallel load four tests of `@lazarus/pbt-verifier` and one of `@lazarus/sandbox-runner` hit their 30,000 ms timeout; run alone, both packages pass (224 and 259 tests). Manual check in `next dev` on the sample `batch-calculator`: hover opens the popover after 200 ms without moving focus and closes it after the pointer leaves; Enter opens it and Escape closes it with focus back on the marker; in mobile emulation `(hover: hover) and (pointer: fine)` is false, a tap opens it inside the viewport with no horizontal scroll, and the link to the Hex Scanner lands on the curse; the server HTML (no JavaScript) has every source line, the hidden texts, the list with the `curse-<id>` ids, and the closed legend, and no popover content.
