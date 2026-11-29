# Implementation Plan
## Preconditions
- Specs 06, 09, 10, and 12 are implemented (`CurseMarker` and the `curse-<id>` ids exist).
## Scope and conventions
- Work only inside `apps/web/`. The files of other specs that may change are listed in "Files of other specs touched" in `design.md`.
- `components/stages/stage-tabs.tsx` and `animations/refresh-motion.ts` are the only new client modules. No dependency is added.
- The content of the stage panels does not change. Only where it is rendered changes.
- Tests follow `testing-conventions.md`: `vitest run` only, an explicit `numRuns`, the first line of a property-based `it` body is `// Feature: 13-stage-tabs, Property <N>: <title>`, and test names start with `R<n>.<m>`.
## Tasks
- [ ] 1. Write `src/lib/stages/tabs.ts` and `tabs.test.ts` (Properties 1 and 2)
  - _Requirements: 2.1, 2.3, 3.2_
- [ ] 2. Write `src/animations/refresh-motion.ts`; remove the stage nav from `LINE_LINK_SELECTOR` and update `motion-math.test.ts`
  - _Requirements: 6.1, 6.2, 6.3_
- [ ] 3. Write `src/components/stages/stage-tabs.tsx` (Plain_Mode and Enhanced_Mode markup, click, keys, fragment listeners, `refreshMotion`)
  - _Requirements: 1.2, 1.3, 1.4, 2.1 to 2.4, 3.1 to 3.3, 4.1, 4.2, 5.1_
- [ ] 4. Compose the page
  - [ ] 4.1 Move the legacy source section into `src/components/stages/legacy-source.tsx`
    - _Requirements: 1.5, 4.3_
  - [ ] 4.2 Render `StageTabs` from `StageSections` with the three panels, the `source` prop, and the error fallback; remove `StageOverviewLoader` and `stage-overview.tsx`
    - _Requirements: 1.1, 1.5, 1.6, 3.4, 5.1, 5.3_
  - [ ] 4.3 Replace the overview and stage skeletons with `StageTabsSkeleton` in the page and `loading.tsx`
    - _Requirements: 5.2_
  - [ ] 4.4 Update `stage-sections.test.tsx` to the new markup
    - _Requirements: 1.1 to 1.6, 2.4, 4.1 to 4.3, 5.3_
- [ ] 5. Checkpoint: `pnpm exec turbo run build lint test --filter=@lazarus/web`; run the manual check of `design.md` (Owner, Member on a sample, Visitor, keyboard, deep links, reduced motion, JavaScript disabled) and report each result
