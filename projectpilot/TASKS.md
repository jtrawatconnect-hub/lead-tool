# ProjectPilot AI — Tasks

Last updated: 2026-12-04

## Completed

- [x] Create the `lead-tool` GitHub repository.
- [x] Add the seven ProjectPilot memory/documentation files under `projectpilot/`.
- [x] Add and successfully run the ProjectPilot Memory Check workflow.
- [x] Add the manual Gemini-powered `ProjectPilot AI Agent` workflow.
- [x] Add the `GEMINI_API_KEY` repository secret (user-confirmed; never expose its value).
- [x] Successfully run the AI workflow on `main` and generate the `projectpilot-ai-report` artifact.

## Next tasks — priority order

1. [ ] Replace the stale `PROJECT_STATUS.md`, `TASKS.md`, and `ROADMAP.md` with the synchronized versions from this update.
2. [ ] Run `ProjectPilot AI Agent` again and verify that its report recognizes the completed setup work.
3. [ ] Inspect the repository file tree and existing workflows before adding further automation.
4. [ ] Define which projects should be tracked and add only verified status information for each.
5. [ ] Design scheduled monitoring (for example, a daily workflow) and test it without granting write permissions.
6. [ ] Add safe issue/error detection and prioritized recommendations based on available repository data.
7. [ ] Only after read-only monitoring is reliable, design an approval-based change flow using a branch and pull request. Require human review before merge or deployment.

## Do not do yet

- [ ] Do not give the agent write access to repository contents.
- [ ] Do not let the agent merge pull requests or deploy automatically.
- [ ] Do not put API keys, tokens, passwords, customer data, or `.env` files in the repository or reports.
