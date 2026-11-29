# Requirements Document
## Introduction
The corpse page is one long column: header, the tombstone stepper, the legacy source, and then the Hex Scanner, the Séance Chamber, and the Laboratory one below the other. To reach the Laboratory, a reader scrolls past the whole source and the séance spec. This spec turns the tombstone stepper into a tab list: each tombstone selects one stage, and only that stage is shown below the stepper.
- The legacy source moves into the Hex Scanner tab, above the Hex Scanner section. With the Curse_Popover of `12-grimoire-and-curse-guidance`, a reader can see what a marked line means on hover, and the detailed list stays below the source.
- The tabs are progressive enhancement. Without JavaScript, the tombstones stay links to the sections and every section is shown, as today.

**Prerequisites.** `06-resurrection-ui` (corpse page, `StageOverview`, `StageSections`, `StageSection`, `StageActions`, stage skeletons), `09-motion-ux` (`AnchorGlide`, `ScrollProgress`, `ScanBeam`, `Reveal`, `StageIconDraw`, `EvidenceArrival`, `LINE_LINK_SELECTOR`), `10-onboarding-invites` (`SampleInvite`), `12-grimoire-and-curse-guidance` (`CurseMarker`, `curse-<id>` ids).

**Out of scope:** tabs or filters on `/crypt`; changes to the content of the stage panels; new routes, data, or dependencies; a remembered tab choice across visits.
## Glossary
- **Corpse_Page**, **Visitor**, **Member**, **Owner**: As defined in `04-web-shell-auth` and `06-resurrection-ui`.
- **Stage_Ids**: `hex-scanner`, `seance-chamber`, `laboratory`, in this order.
- **Stage_Tab**: A tombstone of the stepper when it acts as a tab.
- **Stage_Panel**: The content shown for one Stage_Tab. The Hex Scanner panel holds the legacy source view and the Hex Scanner section; the other two hold their section.
- **Selected_Tab**: The Stage_Tab whose Stage_Panel is shown.
- **Enhanced_Mode**: The state of the page after the client script of the tabs has run. Before it runs, or without JavaScript, the page is in **Plain_Mode**.
- **Hex_Hash**: A URL fragment that points into the Hex Scanner panel: `#source-heading`, `#source-line-<n>`, or `#curse-<id>`.
## Requirements
### Requirement 1: The stepper selects a stage
**User Story:** As a reader of a corpse page, I want to switch between the stages from the tombstones, so that I see one stage at a time without scrolling past the others.
#### Acceptance Criteria
1. THE Corpse_Page SHALL render the tombstone stepper directly below the header, with the same icons, names, and state words as today, and SHALL render the Stage_Panels directly below it.
2. IN Enhanced_Mode, THE stepper SHALL follow the WAI-ARIA tabs pattern:
   - a `tablist` labeled "Resurrection stages";
   - each Stage_Tab has role `tab`, `aria-selected`, and `aria-controls` that points to its Stage_Panel;
   - each Stage_Panel has role `tabpanel` and is labeled by its tab.
3. IN Enhanced_Mode, exactly one Stage_Panel SHALL be visible: the panel of the Selected_Tab. The other panels SHALL carry the `hidden` attribute.
4. THE Selected_Tab SHALL be visibly marked (border and background) in addition to `aria-selected`, so the selection is not conveyed by color alone.
5. THE Hex Scanner panel SHALL contain, in this order, the legacy source section (heading "Legacy source", the source view with its Curse_Markers, wrapped in `ScanBeam`) and the Hex Scanner section.
6. THE `ReadonlyNotice` SHALL stay above the stepper, and THE `SampleInvite` SHALL stay below the Stage_Panels.
### Requirement 2: Selection and the URL
**User Story:** As a reader, I want a link to a stage to open that stage, so that I can share it and come back to it.
#### Acceptance Criteria
1. WHEN the page enters Enhanced_Mode with a fragment that is a Stage_Id, THE Selected_Tab SHALL be that stage. WITH a Hex_Hash, THE Selected_Tab SHALL be the Hex Scanner. WITH any other fragment or none, THE Selected_Tab SHALL be the Hex Scanner.
2. WHEN a Stage_Tab is selected, THE page SHALL replace the URL fragment with its Stage_Id without adding a history entry and without scrolling.
3. WHEN the fragment changes later (back and forward navigation, a link on the page, or an edited URL), THE Selected_Tab SHALL follow the rule of criterion 1, except that a fragment that is neither a Stage_Id nor a Hex_Hash SHALL keep the current selection.
4. THE server-rendered HTML SHALL show the Hex Scanner panel and mark the other two panels `hidden`, so the page does not change height when it enters Enhanced_Mode without a fragment.
### Requirement 3: Keyboard and focus
**User Story:** As a keyboard user, I want the tabs to work as tabs, so that I can move between stages and into the content predictably.
#### Acceptance Criteria
1. IN Enhanced_Mode, only the Selected_Tab SHALL be in the Tab sequence. Tab from it SHALL move focus into its Stage_Panel.
2. WHEN a Stage_Tab has focus, ArrowRight and ArrowLeft SHALL move focus to the next and previous Stage_Tab (wrapping around) and select it; Home and End SHALL do the same for the first and last.
3. Selecting a tab by click, tap, Enter, or Space SHALL keep focus on the Stage_Tab.
4. WHEN a stage action succeeds, THE focus SHALL still move to the heading of its section, as `06-resurrection-ui` defines, because that section is in the Selected_Tab.
### Requirement 4: The page works without the script
**User Story:** As a reader without JavaScript, I want every stage on one page, so that nothing is hidden from me.
#### Acceptance Criteria
1. IN Plain_Mode, THE stepper SHALL be a `nav` labeled "Resurrection stages" with one link per stage to `#<Stage_Id>`, and every link SHALL be in the Tab sequence.
2. WITHOUT JavaScript, every Stage_Panel SHALL be visible. A `noscript` style SHALL override the `hidden` attribute of the panels, so no content depends on the script to be shown.
3. THE section ids `hex-scanner`, `seance-chamber`, and `laboratory` and the line ids `source-line-<n>` SHALL stay as they are, so existing links keep working in both modes.
### Requirement 5: State, loading, and errors
**User Story:** As an owner running a stage, I want switching tabs to keep my results and messages, so that I do not lose work.
#### Acceptance Criteria
1. Hidden Stage_Panels SHALL stay mounted, so the message and the wait of a `StageActions` control survive a tab change and the page refresh after a success.
2. WHILE the stage data loads, THE Corpse_Page SHALL show a skeleton with three tombstones and one panel, in the same layout as the loaded page.
3. IF the stage data fails to load, THEN THE Corpse_Page SHALL show the legacy source section and the error state of the stages, without a stepper.
### Requirement 6: Motion
**User Story:** As a reader, I want the animations of a stage to behave when its tab opens, so that no content stays invisible.
#### Acceptance Criteria
1. WHEN a Stage_Panel becomes visible, THE scroll-based animations in it (`Reveal` with `trigger="scroll"`, `StageIconDraw`, `EvidenceArrival`) SHALL either play or show the server-rendered final state. No content SHALL stay hidden.
2. THE `AnchorGlide` SHALL keep gliding to `#source-line-<n>` links, and SHALL NOT handle clicks on Stage_Tabs.
3. WITH `prefers-reduced-motion: reduce`, THE tab change SHALL be immediate.
