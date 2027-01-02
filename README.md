# Brightdesk Common Actions

> **Portfolio contract:** This repository follows the [Brightdesk Portfolio Charter](https://github.com/conz20/Brightdesk-suite/blob/main/docs/architecture/BRIGHTDESK_PORTFOLIO_CHARTER.md) alongside its repository-specific requirements.


Reusable, non-AI quality checks and GitHub Actions for the Brightdesk repositories.

## Approved customer scope

Brightdesk customer software is desktop-only for Windows, macOS and Linux. The approved customer lineup is exactly ten products: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace. Brightdesk-AI is separate private engineering infrastructure, not an eleventh customer product.

## Implemented: README visual quality gate

The first shared quality gate is implemented and merged into `main`. It currently validates this repository; product-repository adoption remains separate work.

- Checks every local image referenced by every Markdown `README` file in the repository exists at the path relative to that README.
- Requires descriptive alternative text for HTML and Markdown images.
- Rejects remotely hosted README images so documentation remains self-contained.
- Rejects unsafe SVG patterns including scripts, event handlers, executable URLs, external CSS resources and embedded foreign content.
- Runs the regression suite with Node.js **26.15.1**.
- Uses GitHub-hosted Ubuntu and immutable GitHub Actions pins. It does not depend on the owner's computer or a third-party hosted runner.

Run locally:

```sh
npm test
npm run validate:readme-visuals
```

This gate checks reference integrity and basic SVG safety. It does **not** prove that a screenshot came from a running application, that the pictured feature works, or that an asset is legally cleared. Those claims require the Brightdesk-Assets manifest, exact tested-build evidence and human review.


## Shared GitHub Actions workflow security review

The separate manual quality workflow now includes two local, development-only checks:

- **actionlint 1.7.12** validates workflow syntax and common workflow errors.
- **zizmor 1.34.0** statically audits the workflows and the reusable actions in `actions/` for GitHub Actions security risks. The official Linux binary is checksum-verified before execution.

The contract tests also require every checkout to set `persist-credentials: false` and every external action to be pinned to a full commit SHA. These tests run on every pull request.

Both scanners inspect this repository's checked-in files; neither executes workflow code or requires code-scanning upload permissions. The quality workflow intentionally remains manually dispatched and requires the explicit included-compute confirmation. Do not enable paid overage or trigger it automatically.

## Composite Node.js setup action

`actions/setup-node-26` is a reusable composite action pinned to Node.js **26.15.1 LTS** and immutable `actions/setup-node` v7.2.0.

- Verifies the exact installed runtime after setup.
- Keeps package-manager caching optional and disabled by default.
- Uses only `contents: read` permissions.
- Its contract workflow is manual-only, uses GitHub-hosted Ubuntu, and requires an explicit confirmation that included Actions compute is available. It does not use personal/self-hosted runners or enable paid overage.
- This private action is not adopted by product repositories. The earlier Pages consumer attempt was denied cross-repository access; no visibility, permission, credential or secret change is proposed to bypass that restriction.

The shared action is not considered adopted until an authorised access method is reviewed and a real consumer passes its exact-head checks.

## Permanent visual documentation rules

- Use original Brightdesk artwork and branding. Do not copy Microsoft, Adobe or other third-party logos, product icons, screenshots, code or trade dress.
- Use Microsoft Fluent guidance as a quality reference for hierarchy, spacing, typography, icon clarity, keyboard access, contrast and responsive behaviour; retain Brightdesk's own identity.
- Label mock-ups and design diagrams as artwork. Never call them screenshots.
- A verified product screenshot must be captured from the real running build and tied to the exact product, platform, version, source commit and successful workflow evidence in Brightdesk-Assets.
- Product UI changes must update the relevant README visuals in the same change. Do not replace a missing screenshot with generated or composited UI.
- Use diagrams in engineering repositories only when they explain a real architecture, workflow or boundary. Do not add decorative screenshots to infrastructure repositories.
- Keep images local to the repository and package customer-facing assets locally. Do not introduce a runtime CDN or remote asset fetch.

## Ownership boundaries

- **Brightdesk-Common-Actions:** reusable non-AI CI checks and workflows.
- **Brightdesk-Assets:** approved artwork, screenshot files, provenance, rights evidence and screenshot verification records.
- **Brightdesk-Design-System:** design tokens, reusable UI components and visual/interaction standards.
- **Brightdesk-Fonts:** font binaries, provenance and licence records.
- **Brightdesk-Type-Preview:** local font-preview contracts and generation.

## Scope and security

This is engineering infrastructure, not a customer product. AI prompts, model adapters, agent orchestration and AI-specific validation remain in private Brightdesk-AI. Use least-privilege permissions, pin third-party actions to immutable commit SHAs, avoid secrets where possible and never expose private source or raw logs in public artifacts.

## Contribution and completion standard

- Develop changes on a feature branch and submit a pull request.
- Do not bypass required checks or merge unverified changes.
- Keep tests, documentation and implementation aligned.
- Mark a capability complete only when the relevant exact commit has passed its required verification.
- Do not replace existing product workflows in bulk; migrate one consumer at a time and preserve working checks.

## Next rollout

- Migrate the README visual-reference check into the Suite and ten product repositories only after review, without replacing their existing working checks.
- Add exact-build screenshot capture and evidence registration to native product verification workflows.
- Resolve private cross-repository action access through an explicitly authorised method before adopting the shared Node setup action. Do not change visibility, permissions, credentials or secrets to bypass the current access restriction.
- A shared check is not considered adopted until a real consumer repository passes it.


## Current development runtime

The current quality-check runtime is Node.js **26.15.1 LTS**, pinned in the package manifest and GitHub-hosted workflow.
