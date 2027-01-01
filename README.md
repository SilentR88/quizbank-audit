# QuizBank Audit

A dependency-free question-bank toolkit for educators: check CSV/TSV banks, export Moodle GIFT, and create printable quiz variants. All question processing takes place in the browser.

**[Open the web app](https://silentr88.github.io/quizbank-audit/)** · [Русский](README.ru.md) · [Report a problem](https://github.com/SilentR88/quizbank-audit/issues)

## Quick start

1. Open the web app, or download this repository and open `index.html` without a server.
2. Load an example, download a template, paste a spreadsheet, or open a UTF-8 CSV/TSV file. Required headers: `question`, `A`, `B`, `C`, `D`, `correct`; optional: `title`. Use A–D for one correct answer. Leave unused options blank, with no gaps.
3. Run the audit. Select an error or warning to highlight its source row. Correct errors and review warnings before exporting.
4. Download the GIFT file or matching answer key. In Moodle, use Question bank → Import → GIFT format. Review the imported questions before use.
5. For classroom worksheets, enter a seed and generate variants A/B. Download or print the student sheet and save its matching answer key separately.

## What the audit checks

- Missing text, too few options, invalid correct-answer keys, malformed rows, repeated options, and gaps.
- Duplicate question text/titles (case, whitespace and Unicode-normalized).
- Very similar questions: token-set Jaccard similarity of at least 0.8, with at least five distinct tokens in each question. This conservative heuristic runs on banks up to 2,000 rows.
- Possible answer-position bias: a warning if at least ten questions have four options and 60% or more of their keys in one position. Warnings are review signals, not proof of poor question quality.

## Classroom variants

Generated versions preserve each question and its correct answer while shuffling question order and options. Correct-answer positions are balanced within each group of questions with the same option count. A fixed seed and label reproduce the same order in this version. Small banks may yield identical versions by chance. Review both sheets before an assessment; this is not a cryptographic anti-cheating system.

Student worksheets contain no explicit answer markers. Print to paper or PDF, download plain text, or export the selected variant to Moodle GIFT. Each variant key must be kept separate.

## Command-line / CI

Requires Node.js 20+; no npm dependencies.

```sh
npm test
node cli.cjs examples/sample.tsv
node cli.cjs examples/sample.tsv --gift questions.txt
node cli.cjs examples/sample.tsv --strict
```

The same CLI automatically detects comma CSV, semicolon CSV, and TSV. Exit codes: 0 = success; 1 = errors (or any warning under `--strict`); 2 = invalid arguments or I/O error. Output GIFT files are never overwritten by the CLI.

## Scope and limitations

Version 0.2.0 supports single-answer multiple choice with 2–4 plain-text options. CSV supports comma or semicolon separators, quoted fields and escaped double quotes; one question must occupy one physical line. TSV uses literal tabs with no quotes or embedded tabs. The audit rejects inputs larger than 2 million JavaScript characters. No existing GIFT import, images, weighted answers or matching. Exact normalized duplicates and conservative near-duplicate warnings cannot establish pedagogical correctness. Moodle's own import must be checked separately. No independent adoption or compatibility certification is claimed. See [Moodle GIFT documentation](https://docs.moodle.org/500/en/GIFT).

## Reproducible checks and educator feedback

Run `npm run benchmark` to generate synthetic banks of 100, 1,000 and 5,000 questions, measure audit, shuffling and export times, and verify that four deliberately inserted faults are detected. This measures a narrow synthetic workload, not classroom adoption. See [BENCHMARK.md](BENCHMARK.md) for a sample result and limitations.

Try the [10-minute educator pilot](PILOT.md) and report anonymized feedback. See the [security policy](SECURITY.md) and [maintenance workflow](MAINTAINERS.md).

## Contributing

Real examples and feedback from educators are welcome. Use anonymized or synthetic questions, not student data or restricted assessments. See [CONTRIBUTING.md](CONTRIBUTING.md) and [ROADMAP.md](ROADMAP.md).

MIT license. This is an independent project, not affiliated with Moodle or OpenAI.
