# ProjectPilot AI — Roadmap

Last updated: 2026-12-04

## Phase 1 — Shared project memory and manual AI report
**Status: Core setup complete; memory synchronization is the immediate follow-up.**

- [x] Create the ProjectPilot documentation structure.
- [x] Add the Memory Check GitHub Actions workflow and observe a successful run.
- [x] Add the Gemini AI report workflow and repository secret.
- [x] Generate the first `projectpilot-ai-report` artifact successfully on `main`.
- [ ] Synchronize memory documents with verified completed work and confirm the next report is accurate.

## Phase 2 — Repository inspection and project baseline
**Status: Not started / not verified.**

- [ ] Review repository files and existing CI/build workflows.
- [ ] Record the repository structure and identify the projects actually present.
- [ ] Establish verified status, tests, known errors, and owners for each selected project.

## Phase 3 — Read-only automatic monitoring
**Status: Planned.**

- [ ] Add a scheduled GitHub Actions trigger after repository inspection.
- [ ] Collect only available, relevant repository signals (commits, workflow results, issues, and documented tasks).
- [ ] Generate a dated report and retain it as an artifact.
- [ ] Keep permissions read-only and test failure handling.

## Phase 4 — Task and error intelligence
**Status: Planned.**

- [ ] Detect stale tasks and newly failed workflows from verified sources.
- [ ] Prioritize blockers and recommend next actions.
- [ ] Clearly distinguish verified facts from AI suggestions and unknowns.

## Phase 5 — Human-approved code changes
**Status: Planned; not authorized or implemented.**

- [ ] Propose changes on a separate branch.
- [ ] Open a pull request with a summary, evidence, and tests.
- [ ] Require explicit human review and approval before merge.
- [ ] Keep deployment manual unless separately reviewed and authorized.

## Safety principles

- Never commit secrets or private customer data.
- Begin with read-only permissions.
- Do not claim tests, inspections, or project completion unless verified.
- Do not merge or deploy AI-generated changes without human approval.
