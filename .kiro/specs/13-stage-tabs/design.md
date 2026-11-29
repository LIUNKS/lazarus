# Design Document
## Overview
One new client component, `StageTabs`, owns the selection. The server renders the tab list and all three panels in one tree. The stage panels themselves are unchanged Server Components, passed to `StageTabs` as `ReactNode` props.

The selection lives in the URL fragment, not in a query parameter, for three reasons:
- the existing tombstone links (`#hex-scanner`, ...) and line links (`#source-line-12`) are fragments;
- a fragment change never makes a server request;
- without JavaScript the same links jump to the sections.
### Why not the Radix Tabs of shadcn
The Radix Tabs triggers are buttons that do nothing without JavaScript, and Radix keeps the value in React state only. Requirement 4 needs links that work without the script, and Requirement 2 needs the fragment as the source of the selection. The WAI-ARIA tabs pattern for three tabs is small, so `StageTabs` implements it directly and keeps the visual of the existing tombstones.
## Pure module (`lib/stages/tabs.ts`)
```ts
export const STAGE_TAB_IDS = ['hex-scanner', 'seance-chamber', 'laboratory'] as const;
export type StageTabId = (typeof STAGE_TAB_IDS)[number];
export const DEFAULT_TAB: StageTabId = 'hex-scanner';
/** null when the fragment says nothing about the selection (keep the current one). */
export function tabForHash(hash: string): StageTabId | null;
export function nextTabIndex(key: string, index: number, count: number): number | null;
export const tabId = (id: StageTabId) => `${id}-tab`;
export const panelId = (id: StageTabId) => `${id}-panel`;
```
- `tabForHash` decodes the fragment the same way as `hashTarget` (09) and works like this:
  - a Stage_Id gives that tab;
  - `source-heading`, `source-line-<digits>`, and `curse-<anything>` give `hex-scanner`;
  - anything else gives `null`.
- On entering Enhanced_Mode the page uses `tabForHash(location.hash) ?? DEFAULT_TAB`. On a later change it uses `tabForHash(...) ?? current`.
- `nextTabIndex` handles `ArrowRight` and `ArrowLeft` (with wrap-around), `Home`, and `End`. Any other key gives `null`.
## `StageTabs` (`components/stages/stage-tabs.tsx`, `'use client'`)
Props:
- `summaries: StageSummary[]`
- `panels: Record<StageTabId, ReactNode>`

State:
- `selected` (initially `DEFAULT_TAB`)
- `enhanced` (initially `false`, set to `true` in the mount effect)

Because both values start the same on the server and on the first client render, hydration matches.

Markup:
```html
<nav aria-label="Resurrection stages">
  <ol class="grid grid-cols-3 ..." role="tablist"?>             <!-- role only when enhanced -->
    <li role="presentation"?>
      <a id="hex-scanner-tab" href="#hex-scanner"
         role="tab"? aria-selected? aria-controls="hex-scanner-panel"? tabIndex={selected ? 0 : -1}?>
        icon, name, state            <!-- the current tombstone markup of StageOverview -->
      </a>
    </li> ...
  </ol>
</nav>
<noscript><style>{'[data-stage-panel][hidden]{display:block}'}</style></noscript>
<div id="hex-scanner-panel" data-stage-panel role="tabpanel"? aria-labelledby="hex-scanner-tab"? hidden={id !== selected}>
  {panels['hex-scanner']}
</div> ...
```
- The attributes marked `?` are rendered only while `enhanced` is true. In Plain_Mode the stepper is a plain `nav` of links, and every link is tabbable (Requirement 4.1).
- `hidden` follows `selected` in both modes, so the server HTML shows only the Hex Scanner panel (Requirement 2.4). The `noscript` style shows all panels when scripting is off (Requirement 4.2).
- The Selected_Tab gets `border-foreground bg-secondary`, and the others keep `border-border bg-card`. A verified Laboratory keeps its emerald glow (Requirement 1.4).
- Click handler: it ignores modified clicks, then calls `preventDefault()`, `select(id)`, and `history.replaceState(null, '', '#' + id)`. Because React handles the event before the document listener of `AnchorGlide`, that listener sees `defaultPrevented`. Enter on a focused link raises the same click. Space is handled in `onKeyDown`.
- Arrow keys, Home, and End use `nextTabIndex`, then focus and select the new tab.
- `hashchange` and `popstate` listeners apply `tabForHash(location.hash) ?? current`.
- After `selected` changes (not on the first render), the component calls `refreshMotion()` in the next animation frame.
## Motion (`src/animations/refresh-motion.ts`, `'use client'`)
- `refreshMotion()` calls `ScrollTrigger.refresh()` from `./gsap`. A trigger inside a panel that was `display: none` then gets its real position: it plays when it enters the viewport, or at once if the panel is already in view.
- `once: true` triggers that already fired keep their final state.
- `LINE_LINK_SELECTOR` (09) loses its `nav[aria-label="Resurrection stages"] a[href^="#"]` part and keeps `a[href^="#source-line-"]` (Requirement 6.2).
- No tab transition is animated, so reduced motion needs no extra rule (Requirement 6.3).
## Page composition
`app/corpses/[id]/page.tsx`:
```
header (title, badges, date, Delete)
Notice (if any)
<Suspense fallback={<StageTabsSkeleton />}>
  <StageSections corpse viewer scannerView source={<LegacySource .../>} />
</Suspense>
AnchorGlide, ScrollProgress
SampleInvite (samples)
```
- `LegacySource` (`components/stages/legacy-source.tsx`, Server Component) is the current `section aria-labelledby="source-heading"` with `ScanBeam` and `CodeView`, moved out of the page unchanged.
- `StageSections` loads the stage data once. On success it renders `ReadonlyNotice` and then `StageTabs`:
  - `panels['hex-scanner']` is the `source`, a `FenceDivider`, and the Hex Scanner `StageSection`;
  - the other two panels are their `StageSection`s.
- On failure `StageSections` renders the `source` followed by `ErrorState` (Requirement 5.3).
- `StageOverviewLoader` and the separate overview `Suspense` are removed. The stepper and the panels now load together, so the source waits for `loadStages`. That is one small query, and its result is cached per request with `cache()`.
- `StageSectionsView` keeps its synchronous signature, with the extra `source` prop, so the static markup tests keep working.
- `StageTabsSkeleton` (`stages-skeleton.tsx`) shows three tombstone placeholders and one `h-80` panel. `loading.tsx` uses it in place of `StageOverviewSkeleton`, the source placeholder, and `StagesSkeleton`.
## Files of other specs touched
| File | Owner | Change |
|---|---|---|
| `apps/web/src/app/corpses/[id]/page.tsx` | 04/06/09/10/12 | Composition above. |
| `apps/web/src/app/corpses/[id]/loading.tsx` | 06 | `StageTabsSkeleton`. |
| `apps/web/src/components/stages/stage-sections.tsx` | 06 | `StageTabs`, `source` prop, error fallback; removes `StageOverviewLoader`. |
| `apps/web/src/components/stages/stage-overview.tsx` | 06 | Removed; its tombstone markup moves into `StageTabs`. |
| `apps/web/src/components/stages/stages-skeleton.tsx` | 06 | `StageTabsSkeleton` replaces the two skeletons. |
| `apps/web/src/animations/motion-math.ts` | 09 | `LINE_LINK_SELECTOR` without the stage nav. |
| `stage-sections.test.tsx`, `motion-math.test.ts` | 06/09 | Updated where the markup or the selector changed. |
## Testing
- `lib/stages/tabs.test.ts` (property-based, `numRuns: 200`):
  - Property 1: for any string, `tabForHash` returns a Stage_Id or `null`. Stage_Ids map to themselves, and Hex_Hashes map to `hex-scanner`.
  - Property 2: `nextTabIndex` always returns an index in range. ArrowRight followed by ArrowLeft returns to the start. Home gives 0 and End gives `count - 1`.
- `stage-sections.test.tsx` (static markup):
  - the three `data-stage-panel` wrappers come in order, and only `hex-scanner-panel` has no `hidden`;
  - the legacy source comes before `id="hex-scanner"` inside the first panel;
  - the `noscript` style is present;
  - the Plain_Mode nav has three links without `role="tab"`;
  - the section ids are unchanged;
  - a failed load renders the source and the error state without the nav.
- Manual check in `next dev`, as an Owner, a Member on a sample, and a Visitor:
  - clicks and taps;
  - the keyboard (Tab, arrows, Home, End);
  - `#laboratory` and `#source-line-3` deep links, and back and forward;
  - an owner action that succeeds and shows its message, then a tab change and a return to it;
  - reduced motion;
  - JavaScript disabled (all panels visible, the links jump to the sections).
