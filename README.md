# Brightdesk Common Actions

Reusable, non-AI quality checks and GitHub Actions for the Brightdesk repositories.

## Approved customer scope

Brightdesk customer software is desktop-only for Windows, macOS and Linux. The approved customer lineup is exactly ten products: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace. Brightdesk-AI is separate private engineering infrastructure, not an eleventh customer product.

## Implemented: README visual quality gate

The first shared quality gate is implemented on this branch:

- Checks every local image referenced by every Markdown `README` file in the repository exists at the path relative to that README.
- Requires descriptive alternative text for HTML and Markdown images.
- Rejects remotely hosted README images so documentation remains self-contained.
- Rejects unsafe SVG patterns including scripts, event handlers, executable URLs, external CSS resources and embedded foreign content.
- Runs the regression suite with Node.js **24.22.2**.
- Uses a private self-hosted macOS ARM64 runner and pinned GitHub Actions. It does not request paid hosted runners.

Run locally:

```sh
npm test
npm run validate:readme-visuals
```

This gate checks reference integrity and basic SVG safety. It does **not** prove that a screenshot came from a running application, that the pictured feature works, or that an asset is legally cleared. Those claims require the Brightdesk-Assets manifest, exact tested-build evidence and human review.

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

## Next rollout

After this workflow passes its own tests, migrate the visual-reference check into the Suite and ten product repositories without replacing their existing working checks. Then add exact-build screenshot capture and evidence registration to the native product verification workflows. A shared check is not considered adopted until a real consumer repository passes it.
