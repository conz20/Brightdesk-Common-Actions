# Brightdesk Common Actions

Reusable, non-AI GitHub Actions and CI workflows for Brightdesk repositories.

<badge>Bootstrap repository — implementation not yet present</badge>

## Purpose

Reduce duplicated CI configuration while keeping permissions narrow, action versions pinned and product-specific release rules explicit.

## Current status

The verified repository currently contains only this README. No reusable action, composite action, workflow template, test fixture or release package has been confirmed.

## Planned responsibilities

- Reusable quality-gate and README-freshness workflows.
- Node.js 24.22.2 setup and lockfile verification.
- Rust formatting, lint and test workflow building blocks.
- Dependency and licence checks.
- Documentation and generated-file consistency checks.
- Non-publishing cross-platform build orchestration where free runners permit it.

## Security rules

This repository is non-AI infrastructure. AI prompts, model adapters, agent orchestration and AI-specific validation stay in Brightdesk-AI. Use least-privilege permissions, pin third-party actions to immutable commit SHAs, avoid secrets where possible and never expose private source or raw logs in public artifacts.

## Initial acceptance gate

Add one small reusable workflow, test it in a dedicated fixture repository or branch, verify its permissions and pinning, then migrate one consumer. Do not replace working product workflows in bulk. A workflow is reusable only after a real consumer passes it.