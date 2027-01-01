# Maintenance workflow

QuizBank Audit is maintained in the public repository by its owner. No independent review or external adoption is implied by commits from the owner.

- Triage reproducible bug reports before new features. Ask for a minimal synthetic fixture when necessary.
- Keep changes grouped by purpose in a branch and pull request. A failing check blocks release.
- Run the unit suite, the synthetic benchmark, and browser smoke checks before tagging releases.
- For format changes, add regression fixtures and verify imports in a disposable Moodle course before claiming compatibility.
- Record limitations and breaking changes in the changelog.
- Use the educator pilot to learn which workflows matter. Publish results only with consent and do not collect student data or manufacture usage metrics.
- Release only when there is a tested, user-visible improvement or an important fix.

For contributors: see [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and [ROADMAP.md](ROADMAP.md).
