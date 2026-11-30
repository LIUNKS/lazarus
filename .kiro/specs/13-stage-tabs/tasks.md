# Implementation Plan
## Preconditions
- Specs 06, 09, 10, and 12 are implemented (`CurseMarker` and the `curse-<id>` ids exist).
## Scope and conventions
- Work only inside `apps/web/`. The files of other specs that may change are listed in "Files of other specs touched" in `design.md`.
- `components/stages/stage-tabs.tsx` and `animations/refresh-motion.ts` are the only new client modules. No dependency is added.
- The content of the stage panels does not change. Only where it is rendered changes.
- Tests follow `testing-conventions.md`: `vitest run` only, an explicit `numRuns`, the first line of a property-based `it` body is `// Feature: 13-stage-tabs, Property <N>: <title>`, and test names start with `R<n>.<m>`.
## Tasks
- [x] 1. Write `src/lib/stages/tabs.ts` and `tabs.test.ts` (Properties 1 and 2)
  - _Requirements: 2.1, 2.3, 3.2_
- [x] 2. Write `src/animations/refresh-motion.ts`; remove the stage nav from `LINE_LINK_SELECTOR` and update `motion-math.test.ts`
  - _Requirements: 6.1, 6.2, 6.3_
  - Task note: `motion-math.test.ts` had no check of `LINE_LINK_SELECTOR`, so one was added. The selector keeps only `a[href^="#source-line-"]`.
- [x] 3. Write `src/components/stages/stage-tabs.tsx` (Plain_Mode and Enhanced_Mode markup, click, keys, fragment listeners, `refreshMotion`)
  - _Requirements: 1.2, 1.3, 1.4, 2.1 to 2.4, 3.1 to 3.3, 4.1, 4.2, 5.1_
  - Task note: the fragment and the Enhanced_Mode flag are read with `useSyncExternalStore` (server snapshot: no fragment, not enhanced) instead of `setState` in a mount effect, which the `react-hooks` lint rule of the repository rejects. Hydration uses the server snapshot, so the first client render matches the server HTML, and React then renders the client values. The last stage a fragment selected is kept in state, so a fragment that says nothing about the stage keeps the selection. A selected verified Laboratory keeps its emerald glow and gets an inner ring as its selection mark.
- [x] 4. Compose the page
  - [x] 4.1 Move the legacy source section into `src/components/stages/legacy-source.tsx`
    - _Requirements: 1.5, 4.3_
  - [x] 4.2 Render `StageTabs` from `StageSections` with the three panels, the `source` prop, and the error fallback; remove `StageOverviewLoader` and `stage-overview.tsx`
    - _Requirements: 1.1, 1.5, 1.6, 3.4, 5.1, 5.3_
    - Task note: changes outside the file list of `design.md`: `test/stages-boundaries.test.ts` (06) R9.8 listed exactly two client modules under `components/stages/`; `stage-tabs.tsx` is the third, as the design requires. Its R15.1 check named `StagesSkeleton` in the page and `loading.tsx`; it now names `StageTabsSkeleton`. The `Reveal` around the tabs keeps `className="space-y-10"`, because `animations/scroll-progress.test.tsx` (09) checks that exact markup.
  - [x] 4.3 Replace the overview and stage skeletons with `StageTabsSkeleton` in the page and `loading.tsx`
    - _Requirements: 5.2_
  - [x] 4.4 Update `stage-sections.test.tsx` to the new markup
    - _Requirements: 1.1 to 1.6, 2.4, 4.1 to 4.3, 5.3_
    - Task note: the helper passes the legacy source without Curse_Markers by default, because the 06 checks count the buttons of the stage controls and the markers of 12 are buttons too; one test renders the markers and finds them in the Hex Scanner panel. The 06 failure test now expects the source and no stepper (Requirement 5 criterion 3).
- [ ] 5. Checkpoint: `pnpm exec turbo run build lint test --filter=@lazarus/web`; run the manual check of `design.md` (Owner, Member on a sample, Visitor, keyboard, deep links, reduced motion, JavaScript disabled) and report each result
  - Status (2026-11-29): `pnpm exec turbo run build lint test --filter=@lazarus/web` passed (103 files, 1,260 tests).
  - Manual check in `next dev` as a Visitor on the sample `invoice-totals`: Enhanced_Mode adds the `tablist` "Resurrection stages", `tab` roles with `aria-selected`, `aria-controls`, and one tab stop, and `tabpanel`s labeled by their tabs; a click on Laboratory showed only its panel, replaced the fragment with `#laboratory` with no new history entry and no scroll, kept focus on the tab, and left no `[data-reveal]` element at opacity 0; ArrowRight, ArrowLeft, Home, and End moved and selected with wrap-around, and Tab from the tab moved focus into its panel; a fresh load of `#laboratory` opened the Laboratory; `#source-line-3` selected the Hex Scanner with the line visible; `#main` kept the selection; back and forward followed the fragment; in mobile emulation (375 px) a tap selected a tab with no horizontal scroll; the server HTML has the plain `nav` of three links, the `noscript` style, only the Hex Scanner panel without `hidden`, and every section and line id. The console showed no hydration warning from the tabs (only the pre-existing `data-evidence-handclassName` warning of `verification-evidence.tsx`).
  - Not run: the Owner action (message kept across a tab change) and the Member view of a sample, which need a GitHub sign-in; reduced motion, which the browser tool cannot emulate (the tab change itself has no animation). The panels stay mounted (static test R1.1), which is what keeps a `StageActions` message. This checkpoint stays open until those three checks are done.
