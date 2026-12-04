# ProjectPilot AI — Tasks

Last updated: 2026-12-05

## Completed

- [x] Create the `lead-tool` GitHub repository.
- [x] Add the seven ProjectPilot memory/documentation files under `projectpilot/`.
- [x] Add and successfully run the ProjectPilot Memory Check workflow.
- [x] Add the manual Gemini-powered `ProjectPilot AI Agent` workflow.
- [x] Add the `GEMINI_API_KEY` repository secret (user-confirmed; never expose its value).
- [x] Successfully run the AI workflow on `main` and generate the `projectpilot-ai-report` artifact.
- [x] Synchronize memory documents (`PROJECT_STATUS.md`, `TASKS.md`, `ROADMAP.md`) to resolve stale status.
- [x] Add the scheduled read-only monitoring workflow.
- [x] Complete Phase 2 repository inspection.
- [x] Create the Phase 3 approval-based Pull Request workflow.
- [x] Generate the first AI-proposed Pull Request for human review.

## Next tasks — priority order

1. [ ] Review and safely merge the current AI-generated Pull Request after checking all changes.
2. [ ] Run ProjectPilot AI Agent again and verify that its report recognizes completed setup work.
3. [ ] Inspect the repository file tree and existing workflows.
4. [ ] Define which projects should be tracked using verified status information.
5. [ ] Improve scheduled monitoring and safe issue/error detection.
6. [ ] Test approval-based code changes using draft Pull Requests and human review.

## Do not do yet

- [ ] Do not allow the AI agent to merge Pull Requests automatically.
- [ ] Do not allow automatic deployment.
- [ ] Do not expose API keys, tokens, passwords, customer data, or `.env` files.
- [ ] Do not grant unrestricted repository write access to the AI agent.
- [ ] Do not merge unreviewed or untested changes.
-
