# Reproducible synthetic benchmark

Run `npm run benchmark` with Node.js 20+ from the repository directory. The script generates TSV input; no private questions, network requests or external dependencies are needed.

Example run (Linux x64, Node v24.24.0, 2027-01-01; median of seven runs after a warm-up, milliseconds):

| Synthetic rows | Audit | Variant | GIFT export | Injected faults detected |
|---:|---:|---:|---:|---:|
| 100 | 0.76 | 0.17 | 0.16 | 4/4 |
| 1,000 | 7.68 | 0.72 | 1.22 | 4/4 |
| 5,000 | 65.62 | 5.27 | 8.82 | 4/4 |

The faults are missing question text, invalid correct-answer key, duplicate option and duplicate question. The script asserts the expected issue codes, blocks export of every defective bank, and checks the variant row count.

Timing varies with hardware and environment; this is one local run, not a speed guarantee. Synthetic questions are short and do not exercise pairwise near-duplicate comparisons; the 5,000-row bank exceeds the similarity limit and the app explicitly warns that this scan is skipped. This measures neither pedagogical correctness nor actual user adoption, and is not a Moodle import test.
