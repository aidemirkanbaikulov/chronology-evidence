# Chronology and Evidence

A local-first workspace for mapping a legal dispute. It connects events, claims, disputed facts, source fragments and follow-up tasks in a single case file. The interface is in Russian. [Руководство на русском](README.ru.md).

**Test release 0.4.0.** Use fictional data only. The application does not decide whether a fact is proven, assign the burden of proof, or send case data to an AI service.

[Download the offline build](https://github.com/aidemirkanbaikulov/chronology-evidence/releases/tag/v0.4.0) · [Sample evidence matrix (PDF)](examples/Matrix.pdf) · [Report a problem](https://github.com/aidemirkanbaikulov/chronology-evidence/issues)

Choose **Chronology-Offline-0.4.0.zip** under Assets, extract it, and open **Chronology.html** in a desktop browser. No installation or account is required. The sample dispute is already loaded.

![Evidence matrix in the fictional repair dispute](docs/screenshots/matrix-1440.png)

## Follow a source across a case

Press Ctrl+K or Command+K and search for **F-002**. The first result is the disputed fact itself. Other results reference it. In the right pane, compare the letter and the inspection record. Select **H-001** as the destination to see one shortest path to the hearing. A path describes what was linked, not what was proven.

![Traceable references in the fictional case](docs/screenshots/connections-1440.png)

## Why a graph instead of a spreadsheet?

A contractor says the work was finished. An inspection lists unfinished items. A letter may support what the contractor said, but not establish that the customer received it. Each relationship needs its own reference, direction and explanation.

Open the fictional case and try this:

1. In **Матрица доказывания**, open F-002. Compare the contractor's letter D-002 with inspection record D-003.
2. Open F-003. The same letter is context for the separate question of receipt. Edit the document once; both references resolve to the same record.
3. In **Обзор дела**, create a task from F-004. Completing the task does not mark the missing document as received.
4. Export a hearing worksheet or a workbook. The workbook keeps one row per relationship so a reviewer can follow each reference.

![Case overview](docs/screenshots/overview-1440.png)

## Build from source

Use Node.js 20.20 or a newer compatible version. Installing dependencies requires network access. The built application does not.

~~~sh
npm ci
npm run build
~~~

Open **dist/Chronology.html** directly in a desktop browser. No web server, API key or account is needed. All example files in [examples](examples/) are fictional. Try the [sample project](examples/Demo.json), [workbook](examples/Case.xlsx) or [hearing plan](examples/Preparation.pdf).

## Data and privacy

- Undo and redo are held only in memory (up to 30 changes each). After saving, use **Сверить копию** to read back a JSON or encrypted file and compare it without replacing the current case.
- **План работы** highlights open tasks scheduled after a linked hearing. It never alters a date.
- Text excerpts contain only manually chosen codes and titles plus your edits. Review every line: this is not automatic anonymization.
- The active case lives in memory. Save explicitly before closing. The lock button exports an encrypted .case file. There is no password recovery.
- Ordinary JSON includes private notes. PDF, DOCX and XLSX are not encrypted. Removing the notes column is not anonymization.
- The application stores source references, not the original evidence files. Keep originals separately.
- No independent security review has been completed. Do not submit client data in reports, issues, pull requests or screenshots.

## Reusable components and tests

The [domain module](src/domain.js) validates typed links and dates without React or the DOM. [Preparation rules](src/prep.js) derive explicit checks and a hearing plan from the same data. [Report adapters](src/reports.js) build spreadsheets and word-processing documents. The browser UI is separate from these modules.

~~~sh
npm test
npx playwright install chromium
npm run e2e
node tests/forms.js
node tests/workflows.js
~~~

See [test results](TEST-REPORT.md), [development notes](docs/DEVELOPMENT.md), [privacy boundaries](docs/SECURITY.md) and [contribution guidelines](CONTRIBUTING.md). Linux WebKit tests are not a substitute for Safari on macOS.

## Where help is useful

Reproduce the file round trip on Safari, test keyboard navigation and screen readers, or help separate Russian labels from the stored schema for localization. Use synthetic examples and include expected versus observed behavior.

## License status

This public test release is pending a license decision. No open-source license has been granted yet. Dependency notices are in [docs/licenses](docs/licenses/).
