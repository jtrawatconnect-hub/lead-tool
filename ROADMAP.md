# ProjectPilot AI Roadmap

## Phase 1 — Shared Project Memory
- [ ] Add this documentation folder to the repository.
- [ ] Verify repository structure and access.
- [ ] Confirm project inventory and current status with the owner.
- [ ] Establish a simple update routine for status, tasks, decisions, and errors.

## Phase 2 — AI Tool Workflow
- [ ] Decide which AI tools will be used (for example ChatGPT and Claude).
- [ ] Define a shared handoff format so each tool can read the same project notes.
- [ ] Add only the integrations that are actually available and authorized.
- [ ] Document what each integration can and cannot access.

## Phase 3 — GitHub Automation
- [ ] Inspect existing CI workflows before adding new ones.
- [ ] Add non-destructive checks (format/lint/test) appropriate to the actual codebase.
- [ ] Produce build/test summaries.
- [ ] Avoid duplicate workflows and accidental deployments.

## Phase 4 — AI-assisted Changes
- [ ] Create task branches and pull requests for proposed code changes.
- [ ] Require human review before merging.
- [ ] Keep secrets in approved secret storage, never in repository files.
- [ ] Add rollback guidance for deployment changes.

## Phase 5 — Dashboard and Notifications
- [ ] Choose a hosting option and estimate ongoing costs.
- [ ] Build a mobile-friendly project dashboard.
- [ ] Add status/error notifications with user consent.
- [ ] Add scheduled summaries only after the core workflow is reliable.

## Release principle
Start with free or low-cost options where practical. Verify current limits and pricing before depending on a service. No automatic production deployment until explicitly approved by the owner.
