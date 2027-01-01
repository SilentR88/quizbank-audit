# Roadmap

Completed in 0.2:
- CSV import and TSV compatibility.
- Bounded near-duplicate detection.
- Filtered reports with source-line navigation.
- Reproducible printable variants and matching keys.

Next:
- Test GIFT imports with real Moodle installations and document version-specific compatibility.
- Collect feedback from volunteer teachers using anonymized sample questions.
- Add configurable similarity and answer-position thresholds and accessible report navigation refinements.
- Evaluate import/export for additional GIFT question types without compromising correctness.
- Document and release verified improvements.


Priorities after 0.2:
1. **Compatibility** — reproduce GIFT imports in test Moodle installations; publish a version matrix with real results.
2. **Authoring** — import a documented single-answer GIFT subset (warn or reject unsupported syntax); round-trip tests; visual question editor with explicit correct-answer selection.
3. **Classroom** — configurable variant count, course/topic filters, difficulty metadata, scoring rules and separate teacher keys; define correctness tests first.
4. **Integration** — portable JSON audit output and examples for CI; evaluate Moodle XML and packaging only once the tested subset is stable.
5. **Education pilot** — invite independent teachers, collect anonymized feedback with consent, convert actual defects to issues, and measure improvements against reproducible fixtures.

No usage targets are presented as achieved. Releases depend on functionality and verification, not arbitrary commit counts.
