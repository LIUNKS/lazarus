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
- [ ] 1. Export `CURSE_TABLE`, `CURSE_TYPE_ORDER`, and `CurseInfo` from `packages/mcp-curse-scanner/src/lib.ts`; run that package's build, lint, and tests
  - _Requirements: 1.2_
- [ ] 2. Write `src/lib/glossary/terms.ts` and `terms.test.ts`
  - _Requirements: 1.1 to 1.7_
- [ ] 3. Write `src/app/grimoire/page.tsx` and its static markup test
  - _Requirements: 2.1 to 2.6_
- [ ] 4. Replace the Morgue link with the Grimoire link and label the logo link in `site-header.tsx`; write a static check of the header (no header test exists yet)
  - _Requirements: 3.1 to 3.4_
- [ ] 5. Checkpoint: `pnpm --filter @lazarus/web lint` and `pnpm --filter @lazarus/web test`; open `/grimoire` as a Visitor and as a Member in `next dev`
- [ ] 6. Curse markers
  - [ ] 6.1 Write `src/lib/stages/line-markers.ts` and `line-markers.test.ts` (Properties 1 to 3)
    - _Requirements: 4.1, 4.2, 4.5_
  - [ ] 6.2 Check the installed Radix Popover API, then add `src/components/ui/popover.tsx` (shadcn wrapper) and write `src/components/curse-marker.tsx`
    - _Requirements: 4.3 to 4.7_
  - [ ] 6.3 Replace `severityByLine` with `markers` in `CodeView` and the corpse page; update `code-view.test.tsx`
    - _Requirements: 4.1, 4.2, 4.7, 4.8, 4.9_
- [ ] 7. Write `SeverityLegend`; add it, the curse type links, and the `curse-<id>` ids to `HexScannerPanel`; update `hex-scanner-panel.test.tsx`
  - _Requirements: 5.1 to 5.3_
- [ ] 8. Checkpoint: `pnpm exec turbo run build lint test --filter=@lazarus/web...`; in `next dev`, check a sample corpse with a mouse (hover), the keyboard (Tab, Enter, Escape), touch emulation (tap, no hover), and JavaScript disabled
