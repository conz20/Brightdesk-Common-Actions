# Brightdesk Common-Actions

## Repository purpose

Reusable, non-AI GitHub Actions and CI workflows shared by Brightdesk repositories.

## Current status

Bootstrap scope recorded; implementation is under development on the existing draft pull request.

## Immediate engineering goals

Implement reusable validation and verification actions with pinned, auditable dependencies; least-privilege permissions; deterministic inputs; and contract tests.

## Scope and safety boundaries

Engineering infrastructure only. No customer runtime dependency, telemetry, remote execution, or paid runner requirement.

## Supported development platforms

Brightdesk customer software is desktop-only: Windows, macOS, and Linux. This repository does not create Android, iPhone, iPad, or other mobile editions.

## Contribution and completion standard

Work is developed on a feature branch and reviewed through a pull request. Do not merge unverified changes or bypass required checks. Keep tests, documentation, and implementation aligned. Mark work complete only when the relevant current commit has passed its required verification.

## Brightdesk portfolio

This repository is part of the Brightdesk engineering portfolio. The customer suite contains exactly ten products: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace. Brightdesk-AI and shared engineering repositories are not additional customer products.
