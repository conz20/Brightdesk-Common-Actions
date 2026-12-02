# Brightdesk Common Actions

Reusable, non-AI quality checks and GitHub Actions for the Brightdesk repositories.

## Approved customer scope

Brightdesk customer software is desktop-only for Windows, macOS and Linux. The approved customer lineup is exactly ten products: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace. Brightdesk-AI is separate private engineering infrastructure, not an eleventh customer product.

## Implemented: README visual quality gate

The first shared quality gate is implemented and merged into `main`. It currently validates this repository; product-repository adoption remains separate work.

- Checks every local image referenced by every Markdown `README` file in the repository exists at the path relative to that README.
- Requires descriptive alternative text for HTML and Markdown images.
- Rejects remotely hosted README images so documentation remains self-contained.
- Rejects unsafe SVG patterns including scripts, event handlers, executable URLs, external CSS resources and embedded foreign content.
- Runs the regression suite with Node.js **26.14.0**.
- Uses a standard GitHub-hosted Ubuntu runner and pinned GitHub Actions. It does not depend on the owner's computer or a self-hosted runner.

Run locally:

```sh
npm test
npm run validate:readme-visuals
```

This gate checks reference integrity and basic SVG safety. It does **not** prove that a screenshot came from a running application, that the pictured feature works, or that an asset is legally cleared. Those claims require the Brightdesk-Assets manifest, exact tested-build evidence and human review.

## Proposed composite Node.js setup action

The review branch adds `actions/setup-node-26`, a reusable composite action for Brightdesk's exact Node.js **26.14.0** runtime.

- Pins `actions/setup-node` to an immutable commit.
- Verifies `node --version` after setup and fails if the runtime is not exactly `v26.14.0`.
- Exposes only an optional package-manager cache input; callers should enable it only when a lock file is present.
- Tests the action from this repository's manual GitHub-hosted Ubuntu workflow with `contents: read` permission only. The job is gated by an explicit owner confirmation that included compute is available; it has no automatic PR or push trigger.
- Keeps the composite-action contract check separate from the existing README visual validator; each workflow has a distinct purpose.

**Adoption status:** The action is not yet merged into `main` and is not yet adopted by a product repository. A previous branch self-test is historical only; this exact branch still requires successful verification. The Pages consumer pilot confirmed that GitHub currently denies cross-repository access to this private action. Do not change repository visibility, permissions, secrets or settings to bypass that restriction. Keep the pilot separate until an authorised access method is approved.

For a same-repository fixture, the workflow uses:

```yaml
- name: Set up Brightdesk Node.js
  uses: ./actions/setup-node-26
  with:
    package-manager-cache: 'false'
```

Consumer repositories must pin any approved cross-repository reference to an immutable commit or release tag. Do not use a moving branch.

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
