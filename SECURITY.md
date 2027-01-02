# Brightdesk Security Policy

## Supported versions

Brightdesk 0.1.0 is in preparation. Security fixes are made on `main` and assessed against the exact affected commit.

## Reporting a vulnerability

- **Public repositories:** Use the repository's **Security → Report a vulnerability** option only when GitHub private vulnerability reporting is enabled.
- If that private reporting option is unavailable, do not publish exploit details in a public issue, pull request, discussion, or commit. Request a private reporting route without including technical details.
- **Private repositories:** Keep reports within the repository's existing owner-approved private channel. Do not copy source code, credentials, customer content, or private build output to an external service.
- Use a minimal synthetic example. Never attach real customer files, personal information, authentication tokens, passwords, signing keys, recovery codes, private logs, recordings, transcripts, or other sensitive data.

## Scope

This policy covers source code, dependencies, build and release workflows, installers, update/download paths, local data handling, and repository configuration.

Brightdesk software is intended to remain local-first. Security changes must not silently introduce telemetry, advertising, cloud synchronisation, remote AI processing, or customer-content uploads.

## Workflow safety

These rules cover the reusable actions, workflows and scripts in this repository.

- Give each job the minimum permission it needs. Read-only is the default.
- Pin third-party actions to full commit SHAs and review updates before adopting them.
- Set `persist-credentials: false` on every checkout.
- Treat pull-request code as untrusted. Do not run it with secrets, write permissions or on owner-operated machines.
- Keep private source, credentials and customer content out of logs, artifacts, caches and workflow summaries.
- Keep publishing and signing separate from routine checks, behind an explicit owner-controlled release step.
- Do not count a skipped, queued or unstarted job as a passed check.

## Response and handling

- Treat reports as confidential and share details only with people explicitly approved by Brightdesk.
- Preserve the minimum non-sensitive evidence needed to investigate and reproduce the issue.
- Revoke or rotate any credential that may have been exposed. Removing it in a later commit is not enough.
- Record the affected component, fix, and verification without retaining unnecessary sensitive material.
- Do not claim that a vulnerability-reporting feature is enabled unless its GitHub setting has been checked.

## Repository access

A report, issue, pull request, fork, or contribution does not grant repository access. Collaboration permissions remain repository-specific and require explicit Brightdesk owner approval.
