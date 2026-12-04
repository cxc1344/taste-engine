<div align="center">

# Taste Engine

**Stop shipping purple-gradient AI slop.**

An autonomous design & motion taste skill for **12 mainstream AI coding agents** — turning plain-talk requests into restrained editorial interfaces, big-tech layouts, elastic interruptible transitions, and authentic **Apple iOS 27 Liquid Glass**.

[![License: MIT](https://img.shields.io/badge/License-MIT-181816.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/Version-5.0.0-C96442.svg)](#)
[![Agents](https://img.shields.io/badge/Agents-12%20Supported-181816.svg)](#multi-agent-compatibility)
[![Zero Deps](https://img.shields.io/badge/Dependencies-Zero-181816.svg)](#quick-start)

[**Live Interactive Showcase**](https://cxc1344.github.io/#taste) · [**简体中文**](./README.zh-CN.md) · [**Quick Start**](#quick-start) · [**Compatibility**](#multi-agent-compatibility)

</div>

---

## Why Taste Engine?

Even with capable models, coding agents fail UI work in the same predictable ways:
1. **You speak plain language** (*"looks generic"*, *"hard cut"*, *"cramped"*, *"blurred glass"*), and the agent guesses randomly.
2. **They skip research and dump a one-shot template** — purple-to-cyan gradients, neon card halos, `✨ New` badges, and `transition: all`.
3. **Interfaces jump instead of gliding** — no View Transitions, no elastic spring recoil, no skeleton blur-up reveal.
4. **Fake "Liquid Glass"** — plain `opacity + blur` with broken contrast, stacked glass layers, and missing accessibility fallbacks.

**Taste Engine** turns taste into a deterministic engineering workflow — zero external dependencies, pure Node 20+.

---

## Style Worlds — A Style Is a World, Not a Theme

v5.0 replaces reskinnable "styles" with **7 genuinely different design worlds**. Each ships with a runnable specimen page (the craft bar), structural signatures and a never-list. The dealer picks far-apart worlds; you build a *new* page in that world — never a recolor of a template.

| | |
| :--- | :--- |
| ![Broadsheet Gazette](./docs/styles/broadsheet-gazette.png) | ![Neo-Brutal Pop](./docs/styles/neo-brutal-pop.png) |
| **Broadsheet Gazette** — a newspaper front page, not a "news theme" | **Neo-Brutal Pop** — block-party poster energy, hard shadows, zero rounding |
| ![Washi Sumi](./docs/styles/washi-sumi.png) | ![Mainframe Terminal](./docs/styles/mainframe-terminal.png) |
| **Washi Sumi** — a tea house on washi paper, enso circle, vertical type | **Mainframe Terminal** — the whole product lives inside a CRT terminal |

Also in the library: **Riso Overprint** （孔版叠印）, **Darkroom Filmstrip** （暗房胶片）, **Warm Editorial Calm** （暖调编辑）. Specimens live in [`skills/taste-engine/assets/styles/`](./skills/taste-engine/assets/styles/) — open them in a browser, they are real pages, not swatches.

---

## Field Test — One Skill, Five Models (Dec 2026, on v4.9)

Same brief, same skill, five different models. Every build was verified with the built-in `slop-check` audit plus a real-browser render check (desktop + mobile):

| Model | Test Build | Audit | Field Note |
| :--- | :--- | :---: | :--- |
| **Claude** (Sonnet 5.5) | Motion-Lab | 90/100 | The only build that invented new layout skeletons; reworked mobile into vertical frame-by-frame scrolling on its own |
| **GPT** | Interactive phone-agent showcase | 100/100 | Flawless execution — on a conservative, standard hero layout |
| **Step 5** (via Trae) | "Light Room" glass-ring page | 100/100 | Strongest process discipline (self-planned, self-verified); weakest material craft |
| **MiniMax M4** | Broadsheet "extra edition" page | 100/100 | Clean, restrained newspaper layout |
| **DeepSeek V4.1 Flash** | Style specimen page | 100/100 | Passed every gate at the lowest cost tier |

**The gate guarantees the floor; the model decides the ceiling.** v5.0's specimen library and real-browser QA grew directly out of this test.

---

## Quick Start

### Option 1: Universal `npx skills` CLI
``bash
npx skills add https://github.com/cxc1344/taste-engine --skill "taste-engine"
``

### Option 2: Multi-Agent Universal Installer (12 AI Tools)
``bash
git clone https://github.com/cxc1344/taste-engine.git
cd taste-engine

# Install into all 12 supported AI tools (add --global for user-wide)
node scripts/install.mjs --all

# Or pick specific agents
node scripts/install.mjs --agents claude,dsh,opencode,workbuddy,codebuddy,cursor,antigravity
``

### Option 3: Claude Code Plugin Marketplace
``text
/plugin marketplace add cxc1344/taste-engine
/plugin install taste-engine@taste-engine
``

---

## Core Architecture

| Pillar | What It Enforces |
| :--- | :--- |
| **Fast path** | `deal` → read the specimen → build a new page in that world → real-browser QA + style conformance + lint. No mandatory questionnaire. |
| **44 Plain-Talk Intent Rules** | Local zero-dep CLI (`scripts/intent.mjs`) translates everyday symptoms into exact engineering specs + paired traps (`Safe Area`, `Scroll Lock`, `Contrast`, `Zero CLS`). |
| **Claude-Grade Editorial Taste** | *Quiet Chrome, Rich Content* — warm stone/ink neutrals, optical typography, single punctuation accent (`<8%`), strict single-language purity, and a 15-rule AI-slop ban list. |
| **6 Big-Tech Layout Blueprints** | Structured layout grammars for **Anthropic Editorial**, **Apple Product Stage**, **Linear Precision Dark**, **Vercel Swiss Grid**, **Stripe Modular Flow**, and **Raycast Dense Utility** — plus strict multi-product IA separation and mobile CSS Grid `min-width: 0` anti-clipping. |
| **Elastic 120fps Motion & Skeleton Reveal** | Native `document.startViewTransition()`, elastic spring overshoot & recoil (`cubic-bezier(0.34, 1.38, 0.64, 1)`), 1:1 quiet skeleton → blur-up crossfade reveal, and compositor-only (`transform`/`opacity`/`clip-path`) redlines. |
| **Apple iOS 27 Liquid Glass Deep Spec** | Full static + motion physics: continuous **Clear ↔ Default ↔ Tinted** spectrum, edge refraction darkening, scroll-edge separation, dual-axis stacked glass decks (top-pinned vertical + fly-out diagonal), and `prefers-reduced-transparency` / `prefers-contrast` overrides. |
| **Automatic Finish Gate Linter** | Built-in `scripts/slop-check.mjs` runs automatically via `Stop` hooks (Claude Code / DSH) or native JS plugin (`OpenCode session.idle`) to block slop regressions before handoff. |

---

## Multi-Agent Compatibility

| AI Coding Tool | Skill Directory | Native Auto-Gate / Adapter |
| :--- | :--- | :--- |
| **Claude Code** | `.claude/skills/taste-engine/` | `hooks: Stop:` + `.claude-plugin/marketplace.json` |
| **DSH (DeepSeek Harness)** | `.dsh/skills/taste-engine/` & `.agents/skills/` | Claude-compatible `Stop` hook + `AGENTS.md` |
| **OpenCode** | `.opencode/skills/taste-engine/` | Native JS plugin `.opencode/plugins/taste-engine.js` (`session.idle`) |
| **WorkBuddy IDE** | `.workbuddy/skills/taste-engine/` | Auto-loaded `.workbuddy/rules/taste-engine.md` |
| **CodeBuddy** | `.codebuddy/skills/taste-engine/` | Auto-loaded `.codebuddy/rules/taste-engine.md` + `CODEBUDDY.md` |
| **Cursor** | `.cursor/skills/taste-engine/` | Auto-applied `.cursor/rules/taste-engine.mdc` |
| **Codex / `npx skills`** | `.agents/skills/taste-engine/` | `.agents/plugins/marketplace.json` + `AGENTS.md` |
| **Google Antigravity** | `.agent/skills/taste-engine/` | Open Agent Skills standard |
| **Gemini CLI** | `.gemini/skills/taste-engine/` | Open Agent Skills standard |
| **Trae / Trae-CN** | `.trae/skills/` & `.trae-cn/skills/` | Open Agent Skills standard |
| **GitHub Copilot** | `.github/skills/taste-engine/` | `.github/copilot-instructions.md` |

---

## Local CLI Verification

``bash
# Decode plain talk into exact design-engineering rules & traps
node skills/taste-engine/scripts/intent.mjs find --q "looks generic, hard cut transitions, iOS 27 liquid glass stack"

# Audit any HTML/CSS/React/Vue/Svelte directory against AI-slop & motion redlines
node skills/taste-engine/scripts/slop-check.mjs ./src

# Run built-in verification suite
npm test
``

---

## Repository Structure

``text
taste-engine/
├── skills/taste-engine/
│   ├── SKILL.md                          # Core router: fast path, 5 laws, Stop Hook
│   ├── data/plain-talk.json              # 44 bilingual plain-talk -> engineering rules
│   ├── references/
│   │   ├── 01-claude-aesthetic.md        # Warm editorial craft, single-language purity & 15 bans
│   │   ├── 02-bigtech-layouts.md         # 6 big-tech grids, IA separation & mobile min-width:0
│   │   ├── 03-fluid-transitions.md       # View Transitions, elastic recoil & blur-up skeleton
│   │   ├── 04-ios27-liquid-glass.md      # iOS 27 Liquid Glass static + dual-axis stacked decks
│   │   ├── 05-workflow-gate.md           # Mandatory live research + Goal + TodoList protocol
│   │   ├── 06-3d-and-data-craft.md
│   │   ├── 07-cinematic-motion-and-materials.md  # Pure-function inertia, cursor pressure, touch-pulse glow & PBR
│   │   ├── 08-cross-platform-motion.md           # Cast retrofit mode, 4-variant switcher, Compose & SwiftUI
│   │   ├── 09-honest-dashboards-and-svg.md       # Honest analytics, 1x crisp SVG icons & progressive blur
│   │   ├── 10-awwwards-micro-and-components.md   # Magnetic CTA, Gooey islands, brand menu & 60+ components
│   │   ├── 11-gpt-bold-and-anti-convergence.md   # Universal Power/Bold Mode, Look Ledger & Nothing minimalism
│   │   └── 12-styles-arttype-and-motion-lab.md   # Style Worlds & Specimens, 10 Art-Types & 12 Motion Lab
│   └── scripts/
│       ├── intent.mjs                    # Zero-dependency plain-talk lookup CLI
│       └── slop-check.mjs                # Deterministic anti-AI-slop linter (--hook supported)
├── scripts/install.mjs                   # One-command universal installer for 12 AI tools
├── .claude-plugin/                       # Claude Code marketplace & plugin manifests
├── .agents/plugins/                      # Agent-agnostic marketplace manifest
├── .opencode/plugins/taste-engine.js     # Native OpenCode session.idle plugin
├── .cursor/rules/taste-engine.mdc        # Cursor UI glob rule
├── .codebuddy/rules/taste-engine.md      # CodeBuddy / WorkBuddy rule
├── demo/index.html                       # Live interactive Before/After + iOS 27 Glass Lab
├── AGENTS.md / CODEBUDDY.md              # Universal agent instruction entrypoints
└── README.zh-CN.md                       # Chinese documentation
``

---

## License

MIT License © 2026 [cxc1344](https://github.com/cxc1344) · Showcase: [cxc1344.github.io/#taste](https://cxc1344.github.io/#taste)
