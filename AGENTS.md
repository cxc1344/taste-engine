# AGENTS.md — Taste Engine v5.1.0

This repository ships the **Taste Engine** autonomous design & motion skill (`skills/taste-engine/SKILL.md`), compatible with **Claude Code, DSH (DeepSeek Harness), OpenCode, WorkBuddy, CodeBuddy, Cursor, Codex, Google Antigravity, Gemini CLI, Trae, Trae-CN, Windsurf, and GitHub Copilot**.

## Mandatory UI Workflow
Whenever asked to design, build, polish, or review any frontend/mobile interface:
1. **Decode Plain Talk**: Run `node skills/taste-engine/scripts/intent.mjs find --q "<user's exact words>"`.
2. **Live Research + Playbooks**: Search live web benchmarks for the target domain and read the matched files under `skills/taste-engine/references/`.
3. **Goal + TodoList**: Output a concise `Goal` and numbered `TodoList`, executing step-by-step.
4. **Finish Gate**: Run `node skills/taste-engine/scripts/slop-check.mjs <target>` and resolve all `ERROR` violations before handoff.
