# Security policy

QuizBank Audit processes question text locally; the browser application has no analytics, accounts, remote inference or third-party runtime dependencies. GitHub Pages serves the files and may keep its own standard hosting logs. The command-line tool reads files locally and only writes a GIFT file when explicitly requested.

## Supported versions

The latest published release is the supported version. Earlier releases are not maintained separately.

## Reporting vulnerabilities

Use the repository's [Security tab](https://github.com/SilentR88/quizbank-audit/security) and its private vulnerability reporting option if available. If unavailable, open a public issue **without** sensitive details, request a private contact channel, and wait before sharing a proof of concept. Do not include real exams, student data, credentials, or exploit details in public issues.

Include the version, environment, minimal synthetic reproduction and expected versus actual behavior. Please allow time for investigation before publicly disclosing details.

## Scope

Potential leaks, unsafe handling of untrusted input or output, browser script injection, and incorrect answer keys that can silently affect assessment integrity are worth reporting. The audit is an aid, not a guarantee of assessment quality or confidentiality. Keep answer keys apart from student worksheets.
