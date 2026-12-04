# ProjectPilot AI — Phase 1

This folder is the shared project memory and planning area for ProjectPilot AI.

## Purpose
Keep a durable, tool-neutral record of project status, roadmap, tasks, decisions, errors, and security rules. ChatGPT, Claude, and other tools can use these files when the user provides or authorizes access to them.

## Start here
1. Read `PROJECT_STATUS.md`.
2. Read `TASKS.md` and `ROADMAP.md`.
3. Before changing code, record the proposed change and its risk.
4. Update the relevant status/task/error/decision file after approved work.

## Important boundaries
- This repository is named `lead-tool`; do not overwrite or restructure existing lead-tool files.
- ProjectPilot documentation is isolated in `/projectpilot/`.
- No AI tool has automatic access to every other tool's private chat history. Add relevant summaries here.
- Never commit API keys, passwords, tokens, private customer data, or `.env` files.
- AI-generated code changes should be reviewed before merging or deploying.
