# Changelog

## 0.4.0 — Visual question editor

- Create and edit single-answer questions in English or Russian with a live student preview.
- Validate the selected key, reject duplicate choices and recheck the bank on save.
- Undo up to ten form edits and download the edited GIFT, CSV or TSV source.
- Keep additional table columns and preserve unrelated questions during an edit.
- Keep the current bank on file read errors and ignore stale file reads.

## 0.3.0 — GIFT import

- Read single-answer GIFT in the browser and CLI with automatic or manual format selection.
- Block unsupported features with diagnostics and original line numbers.
- Add a bilingual GIFT example and explain the supported subset and normalization.
- Exercise round trips, answer preservation, format handling and mixed valid/invalid banks.

## 0.2.0 — CSV import and classroom variants

- Detect UTF-8 comma/semicolon CSV with quoted fields and original TSV input.
- Warn about very similar questions with a bounded token-similarity scan.
- Filter issues and jump directly to their source row.
- Generate reproducible variants A/B with shuffled questions and balanced correct-answer positions by option count; export separate student sheets, answer keys and GIFT.
- Add print/PDF styling and CSV templates.
- Add 11 regression tests for CSV, similarity limits, deterministic variants and answer-key correctness (22 tests total).

- Add a reproducible synthetic benchmark, educator pilot protocol, security and maintenance documentation.

## 0.1.0 — initial public version

- Offline English/Russian browser UI, TSV input, audit checks, GIFT/answer-key/JSON downloads.
- Dependency-free JavaScript core and Node.js command-line interface.
- Unit tests and GitHub Actions configuration.
