# Background action and recovery source review

**Reviewed source:** `storytold/artcraft`, tag `artcraft-v0.41.1`, commit `07ebde1454d4bc99f0d9add90618fb4d871f6b1d`.

## What the source contains

ArtCraft has provider-oriented job submission and worker modules, including job creation, polling, status URLs, provider identifiers, cost estimates, remote media references and job checkpoints. These modules depend on the upstream hosted service model and are not reusable as Brightdesk's local desktop task runner.

## Brightdesk decision

Do not import provider queues, polling clients, hosted job URLs, credentials, API schemas, billing/cost logic or customer-content upload paths. They would add network and provider dependencies that Brightdesk does not permit.

The general ideas of bounded work, explicit progress, cancellation, restart-safe checkpoints and idempotent recovery have already been translated into Brightdesk's own local-work architecture and repository contracts. A reusable action must remain deterministic, local and owned by its consumer.

## Quality-gate boundary

This repository owns reusable, non-AI GitHub Actions and quality checks. A local product operation is not a GitHub Action, and a CI workflow is not a customer runtime service. Keep those two layers separate.

- Pin third-party GitHub Actions to immutable commits.
- Use least-privilege workflow permissions.
- Keep workflows compatible with the approved GitHub-hosted runner policy.
- Do not add paid overage, self-hosted runner requirements or secrets to support an ArtCraft workflow.
- Require exact-head evidence before marking a shared action adopted by a consumer repository.

## Adoption status

No ArtCraft background worker, hosted queue, provider status client or CI workflow has been copied to this repository. The local-work ideas are expressed in Brightdesk-owned architecture documents; the source-specific exclusions are retained here to prevent future accidental reintroduction.