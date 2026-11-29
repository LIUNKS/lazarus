# Requirements Document
## Introduction
Lazarus names its parts after a graveyard (Morgue, Crypt, Corpse, Curse, Séance, Reincarnation) and marks curses with three severities and three glyphs, but no page explains these words or symbols. A reader of a corpse page also has to scroll from a marked line of the source down to the Hex Scanner list to learn what the curse is. This spec adds the explanations where the reader needs them:
1. **Glossary module:** one pure module with the meaning of every term, severity, curse type, corpse status, and Laboratory state.
2. **The Grimoire:** a public page that renders the glossary as a dictionary.
3. **Navigation:** the "Morgue" link (a duplicate of the Lazarus logo link) is replaced by a "Grimoire" link.
4. **Curse markers:** the margin glyph of a cursed source line opens a popover with the curses of that line. The Hex Scanner list stays as the detailed explanation.
5. **Severity legend:** the Hex Scanner panel explains its glyphs and links each curse type to the Grimoire.

**Prerequisites.** `02-scanner-and-verifier` (`CURSE_TABLE`, `CURSE_TYPE_ORDER`), `04-web-shell-auth` (site header, `NavLink`), `06-resurrection-ui` (corpse page, `CodeView`, `HexScannerPanel`, `buildScannerView`, `SeverityGlyph`, `FORBIDDEN_TERMS`, `VERIFICATION_LABELS`), `09-motion-ux` (`ScanBeam` around the source view).

**Out of scope:** renaming curse types, severities, or statuses (the technical names stay as they are in the database, the scanner, and the UI); database changes; new dependencies; tabs on the corpse page (spec `13-stage-tabs`); translations.
## Glossary
- **Visitor**, **Member**, **Corpse_Page**, **Morgue_Page**: As defined in `04-web-shell-auth`.
- **Forbidden_Terms**: As defined in `06-resurrection-ui` (`apps/web/src/lib/stages/wording.ts`).
- **Curse_Table**: `CURSE_TABLE` of `packages/mcp-curse-scanner`, the only source of the severity, description, and exorcism strategy of each curse type.
- **Glossary_Module**: `apps/web/src/lib/glossary/terms.ts`, the pure module that holds every text of this spec.
- **Grimoire_Page**: The route `/grimoire`.
- **Marked_Line**: A line of the legacy source view that has at least one stored curse (`ScannerView.markedLines`).
- **Curse_Marker**: The control in the margin of a Marked_Line.
- **Curse_Popover**: The popover that a Curse_Marker opens.
- **Hover_Device**: A device that matches the media query `(hover: hover) and (pointer: fine)` (a mouse or a trackpad).
- **Severity_Legend**: The explanation of the severities in the Hex Scanner panel.
## Requirements
### Requirement 1: One source for every explanation
**User Story:** As a maintainer, I want every explanation in one module, so that the Grimoire, the legend, and the popover never contradict each other or the scanner.
#### Acceptance Criteria
1. THE Glossary_Module SHALL be a pure module (no framework imports, no `process.env`), and THE Grimoire_Page, THE Severity_Legend, and THE Curse_Popover SHALL take their explanatory texts from it.
2. THE Glossary_Module SHALL hold one entry for each curse type of `CURSE_TYPE_ORDER`, in that order, with the technical name, the label of `curseLabel`, and the severity, description, and exorcism strategy of the Curse_Table, and SHALL NOT repeat those three texts as literals.
3. THE Glossary_Module SHALL hold one entry for each severity, ordered `FATAL`, `BLOOD_CURSE`, `HEX`, with the label of `severityLabel`, a rank, a meaning, and the curse types of that severity computed from the Curse_Table.
4. THE Glossary_Module SHALL hold one entry for each corpse status, with the label of `statusPresentation`, and one entry for each Laboratory state, with the label of `VERIFICATION_LABELS`.
5. THE Glossary_Module SHALL give every entry an anchor id that is unique across the module and consists of lowercase letters, digits, and hyphens.
6. No text of the Glossary_Module or of the components of this spec SHALL contain a Forbidden_Term.
7. THE application SHALL keep the technical curse names (for example `GLOBAL_POLLUTION` and "Global pollution") wherever it shows them today, and SHALL NOT introduce a themed name for a curse type.
### Requirement 2: The Grimoire
**User Story:** As a judge or a new member, I want a dictionary of the words and symbols of Lazarus, so that I can understand every page without guessing.
#### Acceptance Criteria
1. THE Grimoire_Page SHALL be readable by Visitors and Members, and SHALL NOT read the database or call an LLM.
2. THE Grimoire_Page SHALL show the heading "The Grimoire", one introductory sentence, and these sections in order: Places, The resurrection, Severities, Curse types, Corpse statuses, Laboratory states.
3. THE Grimoire_Page SHALL render each section as a description list in which each term is followed by its definition, and SHALL give each term element the anchor id of its entry.
4. THE Grimoire_Page SHALL show each severity with its glyph, its label, its rank, its meaning, and links to the curse types of that severity; the glyph SHALL be decorative.
5. THE Grimoire_Page SHALL show each curse type with its technical name in code type, its label, its severity, its description, and its exorcism strategy.
6. THE Grimoire_Page SHALL set the document title to "The Grimoire".
### Requirement 3: Navigation
**User Story:** As a visitor, I want each navigation link to lead somewhere different, so that the header is not redundant.
#### Acceptance Criteria
1. THE primary navigation SHALL NOT contain a link labeled "Morgue".
2. THE primary navigation SHALL show a "Grimoire" link to `/grimoire` to every viewer as its first link, followed for a Member by the existing "Crypt" and "Import" links.
3. THE Lazarus logo link SHALL keep its target `/`, and its accessible name SHALL be "Lazarus, The Morgue".
4. WHILE the current path is `/grimoire`, THE "Grimoire" link SHALL carry `aria-current="page"`.
### Requirement 4: Curse markers in the legacy source
**User Story:** As a reader of a corpse page, I want to see what a marked line means where I am reading, so that I do not have to scroll to the Hex Scanner list.
#### Acceptance Criteria
1. THE legacy source view SHALL render, for each Marked_Line, a Curse_Marker that is a `button` showing the glyph of the most serious severity on that line, with a target of at least 24 by 24 CSS pixels.
2. THE accessible name of a Curse_Marker SHALL name the line number and, for each curse of the line, its label and its severity label (for example "Line 12: Eval injection, FATAL").
3. WHEN a Curse_Marker is activated by click, tap, Enter, or Space, THE Curse_Popover SHALL open next to it.
4. WHILE the device is a Hover_Device, WHEN the pointer rests on a Marked_Line, THE Curse_Popover of that line SHALL open, and WHEN the pointer has left both the line and the popover, THE Curse_Popover SHALL close. On other devices, hovering SHALL NOT open it.
5. THE Curse_Popover SHALL list every curse of its line in the order of the Hex Scanner list, each with its label, its severity (glyph and label), its stored description, a link "Details in the Hex Scanner" to that curse in the list, and a link to the curse type in the Grimoire.
6. WHEN Escape is pressed or the user clicks outside, THE open Curse_Popover SHALL close, and focus SHALL return to its Curse_Marker if focus was inside the popover. At most one Curse_Popover SHALL be open at a time.
7. THE Curse_Popover SHALL render stored text as text only, never as markup.
8. THE line marker, the hidden text "Curse on this line", and the Hex Scanner list SHALL stay as they are, so the source view without JavaScript and the detailed explanation are unchanged.
9. THE source view of the Laboratory, which has no Marked_Lines, SHALL render no Curse_Marker.
### Requirement 5: Severity legend and curse type links in the Hex Scanner
**User Story:** As a reader of the Hex Scanner, I want to know what each symbol and category means, so that the counts and badges make sense.
#### Acceptance Criteria
1. WHILE at least one curse is stored, THE Hex Scanner panel SHALL show, before the list of curses by line, a native `details` element with the summary "What the symbols mean", closed by default, that lists each severity with its glyph, label, rank, meaning, and the labels of its curse types, and ends with a link to `/grimoire`.
2. THE badges of the "Curses by type" summary SHALL be links to the entry of their curse type on the Grimoire_Page.
3. Each item of the list of curses by line SHALL have the id `curse-<id>` of its stored curse and SHALL be placed below the site header when it is the target of a link.
