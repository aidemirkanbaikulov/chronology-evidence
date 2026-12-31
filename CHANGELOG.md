# Changelog

## 0.4.1 · MIT distribution

The source tree and offline package now include the MIT license. Updated the contribution guide and CI actions. The application HTML and case file formats are unchanged from 0.4.0.

## 0.4.0 · Trace sources and verify saved cases

- Search across records, quoted fragments and page references. Internal notes are opt-in. Trace one shortest path between records and create a linked task without leaving the search results.
- Review dated tasks and hearings together. Surface deadlines after a linked hearing, restore dismissed prompts and sort undated tasks last.
- Undo and redo up to 30 changes in the active tab. A new case clears the history. Reopen a saved JSON or encrypted copy for comparison without switching cases.
- Create an editable, opt-in text excerpt. Changing the draft invalidates approval. Restricted materials are excluded from the picker. This does not anonymize text automatically.
- Keep the v2 project format unchanged. Add unit and offline browser coverage, including the new workflows in GitHub Actions.

## 0.3.0 · First public test release

This release combines three local development stages. There were no earlier public releases.

- Case graph: stable record IDs, typed links, source fragments, separate factual and legal questions, chronology and evidence matrix.
- Preparation: review prompts, contradictory materials, tasks, hearing worksheets and spreadsheet imports.
- Portability: a single HTML file, optional encrypted .case files, JSON migration, XLSX and DOCX generation, and browser PDF printing.

The user interface is in Russian. Desktop Chrome and Chromium and the Linux WebKit engine were tested offline. Native Safari, real mobile devices and independent security review remain outstanding. Use fictional data only.
