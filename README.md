# QuizBank Audit

An offline, dependency-free question-bank quality checker and Moodle GIFT exporter for teachers and maintainers of educational repositories. [Русский](README.ru.md)

## Quick start

1. Download this repository and open `index.html` in a browser. No installation, account, server or network connection is required.
2. Load an example or paste a TSV table copied from a spreadsheet. Required headers: `question`, `A`, `B`, `C`, `D`, `correct`; optional: `title`. Use A–D to indicate one correct answer. Leave unused options blank.
3. Run the audit. Correct errors; review warnings. Download the GIFT file or answer key. In Moodle, use Question bank → Import → GIFT format. Review the imported questions before use.

## What the audit checks

- Missing questions, too few answer options, invalid correct-answer keys, malformed rows, repeated options.
- Duplicate question text/titles (case, whitespace and Unicode-normalized), gaps in choices.
- A simple answer-position heuristic: warning if at least ten four-option questions have 60% or more of their keys in one position. This is a review signal, not proof of poor question quality.
- UTF-8 GIFT export and answer key; machine-readable JSON audit. All processing is local.

## Command-line / CI

Requires Node.js 20+; no npm dependencies.

```sh
npm test
node cli.cjs examples/sample.tsv
node cli.cjs examples/sample.tsv --gift questions.txt
node cli.cjs examples/sample.tsv --strict
```

Exit codes: 0 = success; 1 = errors (or any warning under `--strict`); 2 = invalid arguments or I/O error. Output GIFT files are never overwritten by the CLI.

## Scope and limitations

Version 0.1.0 is a starting point, not a complete Moodle validator. It supports single-answer multiple choice with 2–4 options and plain text only. TSV has one question per line and no embedded tabs, multiline or quoted cells. No existing GIFT import, images, weighted answers or matching. Exact normalized duplicates only; pedagogical accuracy and Moodle's own import must be checked separately. No independent adoption or compatibility certification is claimed. See [Moodle GIFT documentation](https://docs.moodle.org/500/en/GIFT).

## Contributing

Real examples and feedback from educators are welcome. Use anonymized or synthetic questions, not student data or restricted assessments. See [CONTRIBUTING.md](CONTRIBUTING.md) and [ROADMAP.md](ROADMAP.md).

MIT license. This is an independent project, not affiliated with Moodle or OpenAI.
