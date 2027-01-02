# QuizBank Audit

A dependency-free question-bank toolkit for educators: check GIFT, CSV and TSV banks, export Moodle GIFT, and create printable quiz variants. Question text stays on your device.

**[Open the web app](https://silentr88.github.io/quizbank-audit/)** · [Русский](README.ru.md) · [Report a problem](https://github.com/SilentR88/quizbank-audit/issues)

## Quick start

1. Open the web app, or download this repository and open `index.html` without a server.
2. Choose **GIFT example** or **Table example**, paste a bank or open a UTF-8 file. For CSV/TSV use the following headers: `question`, `A`, `B`, `C`, `D`, `correct`; optional: `title`. Use A–D for one correct answer. Leave unused options blank, with no gaps.
3. Run the audit. Select an error or warning to highlight its source row. Correct errors and review warnings before exporting.
4. Download the GIFT file or matching answer key. In Moodle, use Question bank → Import → GIFT format. Review the imported questions before use.
5. For classroom worksheets, enter a seed and generate variants A/B. Download or print the student sheet and save its matching answer key separately.

## Write or repair a question

Start with **Add question** on an empty page. Enter a prompt, fill A and B, select the correct answer and check the student preview. Save the question. Automatic mode creates a GIFT bank. Choose CSV / TSV before starting to create a TSV instead.

For an existing bank, run the audit and choose a question number. Clicking a diagnostic for a parsed question selects it for editing. **Edit question** opens the same form. Saving reruns the audit and clears generated variants. **Undo edit** restores up to ten changes in this tab. Typing in the source or loading a different bank resets this history.

**Download source** saves the current bank in its original format once errors are resolved. It retains extra table columns and the delimiter. A title needs a `title` column. Edited GIFT items use plain text and any internal comments move above the item. The browser may normalize line endings. Repair unparsed blocks in the source. Save your work before leaving the page.

## Import a GIFT question bank

Paste the following into the app and run the audit. Expect two questions, no errors and keys B, A.

```text
::Capital::[plain]Which city is in Italy? {~Oslo =Rome ~Vienna}

::Arithmetic::[plain]What is 2 + 3? {
  =5
  ~4
}
```

Automatic detection accepts plain-text single-answer multiple choice. To override detection, choose **Moodle GIFT** or **CSV / TSV**. Separate questions with a blank line. Use 2–4 nonempty options with one `=` and one to three `~` markers. Titles and the `[plain]` prefix are optional. Keep each stem and each option on one line. Escape literal control characters with a backslash. Full lines starting with `//` are ignored, including comment metadata. Re-export normalizes spacing and adds a title to untitled questions.

Unsupported blocks prevent export of the entire bank. Keep the original file if it contains feedback, categories, weights, formatted text or other question types. The report links to source lines.

## Moodle compatibility

On 2 January 2027, [a disposable Moodle 4.5.10 course](https://github.com/SilentR88/quizbank-audit/actions/runs/53296638516/job/165052849564) imported four synthetic questions in three forms (original, A and B) using PHP 8.3 and PostgreSQL 16. The test read back 12 questions and 39 answer fractions. It checked course category, prompts, option order, single-answer mode and grades against the original keys.

To repeat the [test](.github/workflows/moodle-course.yml), open **Actions → Moodle course import → Run workflow** with repository write access. The server-side test excludes the browser upload form and student attempts. Preview your own questions before assigning a quiz.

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
node cli.cjs bank.gift --format gift --gift checked.txt
```

The CLI detects GIFT, comma CSV, semicolon CSV and TSV. Override with `--format auto|gift|table`. Exit codes: 0 = success; 1 = errors (or any warning under `--strict`); 2 = invalid arguments or I/O error. Output GIFT files are never overwritten by the CLI.

## Scope and limitations

Version 0.4.0 supports single-answer multiple choice with 2–4 plain-text options. CSV supports comma or semicolon separators, quoted fields and escaped double quotes; one question must occupy one physical line. TSV uses literal tabs with no quotes or embedded tabs. The audit rejects inputs larger than 2 million JavaScript characters. Images, weighted answers and matching remain unsupported. Exact normalized duplicates and conservative near-duplicate warnings cannot establish pedagogical correctness. Check imports on your target Moodle version. No independent adoption or compatibility certification is claimed. See [Moodle GIFT documentation](https://docs.moodle.org/500/en/GIFT).

## Reproducible checks and educator feedback

Run `npm run benchmark` to generate synthetic banks of 100, 1,000 and 5,000 questions, measure audit, shuffling and export times, and verify that four deliberately inserted faults are detected. This measures a narrow synthetic workload, not classroom adoption. See [BENCHMARK.md](BENCHMARK.md) for a sample result and limitations.

Try the [10-minute educator pilot](PILOT.md) and report anonymized feedback. See the [security policy](SECURITY.md) and [maintenance workflow](MAINTAINERS.md).

## Contributing

Real examples and feedback from educators are welcome. Use anonymized or synthetic questions, not student data or restricted assessments. See [CONTRIBUTING.md](CONTRIBUTING.md) and [ROADMAP.md](ROADMAP.md).

MIT license. This is an independent project, not affiliated with Moodle or OpenAI.
