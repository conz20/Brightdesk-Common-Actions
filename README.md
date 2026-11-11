# Brightdesk Common Actions

Reusable, non-AI GitHub Actions and CI workflows for Brightdesk repositories.

> **Status:** First composite action implemented. Current-head private-runner CI verification is pending; no product workflow has been migrated yet.

## Implemented foundation

- `actions/setup-node-24` is a reusable composite action that installs the exact Brightdesk Node.js version **24.22.2**.
- The action uses a pinned immutable `actions/setup-node` commit and exposes an optional package-manager cache input.
- It checks the actual `node --version` after setup and fails when the runtime differs from `v24.22.2`.
- `scripts/verify-action-contract.mjs` checks the composite action and confirms that the repository workflow is configured to exercise it. This configuration check does not claim that CI has completed.
- `test/setup-node-action.test.mjs` covers the pinned action, exact runtime, least-privilege workflow permissions and self-consumer fixture. The contract result distinguishes configured self-consumption from a completed test run.
- `.github/workflows/quality.yml` calls the composite action locally, then installs from the lock file and runs the contract tests.
- The repository uses Node.js 24.22.2 and has no third-party runtime dependencies.

## Commands

```sh
npm ci --no-audit --no-fund
npm run check:node
npm run check
npm test
npm run verify
```

## Using the action

Within this repository's own workflows, the action is exercised as:

```yaml
- name: Set up Brightdesk Node.js
  uses: ./actions/setup-node-24
  with:
    package-manager-cache: 'true'
```

A consumer repository should use a reviewed immutable commit or release tag for the action reference. Do not depend on a moving branch. Before migrating a product workflow, run the action in a real consumer pull request, verify that its permissions and cache behavior fit that repository, and compare its results with the existing workflow.

## Next acceptance gates

1. Verify the action and fixture workflow on Node.js 24.22.2 in CI.
2. Test it in one real Brightdesk consumer without replacing the consumer's existing quality gate.
3. Confirm the consumer's Node version, lockfile behavior, permissions and workflow results.
4. Only then consider a narrowly scoped reusable workflow for checks that genuinely share the same contract.

## Security boundaries

- This repository contains non-AI CI infrastructure only. AI prompts, model adapters, agent orchestration and AI validation remain in Brightdesk-AI.
- Use least-privilege workflow permissions and immutable third-party action references.
- Do not request secrets or broaden repository permissions unless a specific, reviewed consumer contract requires them.
- Do not expose private source, credentials or unredacted logs in public artifacts.
- Do not replace working product workflows in bulk.
