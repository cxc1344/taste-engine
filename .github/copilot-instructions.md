# AGENTS.md — Taste Engine

This repository ships the **Taste Engine** autonomous design & motion skill (`skills/taste-engine/SKILL.md`), compatible with **Claude Code, DSH (DeepSeek Harness), OpenCode, WorkBuddy, CodeBuddy, Cursor, Codex, Google Antigravity, Gemini CLI, Trae, Trae-CN, Windsurf, and GitHub Copilot**.

## Mandatory UI Workflow
Whenever asked to design, build, polish, or review any frontend/mobile interface, follow `skills/taste-engine/SKILL.md`. In short (`<skill-root>` is `skills/taste-engine` here):
1. **Decode plain talk**: `node <skill-root>/scripts/intent.mjs find --q "<user's exact words>"`, then read the matched files under `references/`.
2. **Choose the style by fit**: `scripts/choose.mjs --catalog`, then `--pick`, or `--sketch` and let the user choose when unsure. Off-catalog styles go through `scripts/forge.mjs`. Never recolour a specimen.
3. **Research only when it matters**: a real brand, product or person, or a request for "current" trends. Otherwise start from the actual content.
4. **Build**, then prove it in order: `scripts/qa.mjs` (360, 390, 768 and 1440px), `scripts/style-check.mjs --style <id>`, `scripts/diverge.mjs`, `scripts/critique.mjs` (Taste Gate and written review), `scripts/slop-check.mjs`. Resolve every `ERROR` before handoff.
5. **React, Vue, Svelte, Astro**: start the dev server and pass the page's source file with its route to `qa.mjs` and `critique.mjs`, e.g. `critique.mjs src/app/page.tsx --url http://localhost:3000/`.
