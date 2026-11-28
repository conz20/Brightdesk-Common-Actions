# Brightdesk Security Policy

**Repository:** Brightdesk-Common-Actions  
**Owner model:** Owner-controlled; repository access requires explicit approval for this repository and task.

## Supported versions

The Brightdesk 0.1.0 release is in preparation. Security fixes are assessed against the default `main` branch and the exact affected commit. Reusable workflow/action releases must be traceable to the exact action revision and dependency set.

## Reporting a vulnerability

Do not publish vulnerability details, exploit steps, credentials, private data or unreleased security information in public issues, pull requests, discussions or commits.

- **Public repositories:** Use GitHub's **Security → Report a vulnerability** option only when it is visible and enabled. A `SECURITY.md` file alone does not enable private vulnerability reporting.
- **If private reporting is unavailable:** Request a private reporting route without technical details, exploit code, secrets or sensitive material.
- **Private repositories:** Use an owner-approved private channel. Do not copy private source or workflow output to an unapproved external service.

No bug bounty or fixed response-time commitment is offered. Never attach personal information, credentials, tokens, private keys or recovery codes.

## Scope and workflow safety

This policy covers reusable GitHub Actions, composite actions, workflow scripts, token creation, runner selection, permissions, artifacts, caches, dependency pinning and automation outputs.

- Grant the minimum permission each job needs; read-only is the default.
- Pin third-party actions to immutable commit SHAs and review updates before adoption.
- Never expose private source, credentials or customer content in logs, artifacts, issue comments or public workflow summaries.
- Treat pull-request code as untrusted. Do not run fork-controlled code on privileged or owner-operated runners.
- Keep publishing and signing jobs separate from routine validation and require an explicit owner-controlled release gate.

## Response and handling

- Treat reports as confidential and share details only with people explicitly approved by the project owner.
- Preserve only the minimum non-sensitive evidence needed to reproduce the issue.
- Revoke or rotate exposed credentials; removing them from a later commit is not sufficient.
- Record the affected workflow/action, permission boundary, fix commit and verification.
- Coordinate public disclosure only after the issue and fix have been assessed.

## Repository access

A report, issue, pull request, fork or contribution does not grant repository access. CODEOWNERS requests review but does not enforce it unless a matching branch rule requires code-owner approval.

## Release security

Workflow changes must be validated on the exact PR head. Do not claim successful controls based on a skipped job, queued job or job that never allocated a runner. Keep signing keys and long-lived credentials outside source control.
