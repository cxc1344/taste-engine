<div align="center">

# Taste Engine

> **v5.7.0** — 现有 38 套设计世界，新增折日纸构与光谱回环。设计判断优先——先想清读者、决策与证据再选风格；新增动效反馈规范，Forge 两次评审不过保留原创方向、不再自动退回现成风格；Taste Gate 可信化（测量、hook 覆盖、React 支持）。见[设计判断](references/23-design-judgment.md)与[动效反馈](references/24-motion-feedback.md)。

> **v5.2** — 新增第 18 号参考《触感物理与程序化拟音》：把开源动效库 **xiaxia-motion-library**（MIT，25 期主题 / 228 组独立动效）蒸馏进引擎——严格可打断的线性叠加弹簧、体积守恒的挤压拉伸、零 WebGL 的 SDF 光学玻璃、卡片运动原型、零素材 Web Audio 微拟音，并与 20 个设计世界逐一配对。（v5.1 新增国风水墨、硬件合成器、街机 CRT、剪纸层叠、动态字墙 5 个风格，风格改由 AI 自己选。）


**彻底告别紫蓝渐变 AI 模板味。**

面向 **14 款主流 AI 编程工具** 的开源自主审美与动效引擎——把大白话精准翻译成编辑级高级排版、一线大厂网格纪律、弹性可中断转场与苹果 **iOS 27 液态玻璃** 静动态规范。

[![License: MIT](https://img.shields.io/badge/License-MIT-181816.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/Version-5.7.0-C96442.svg)](#)
[![Agents](https://img.shields.io/badge/支持工具-14%20款主流%20Agent-181816.svg)](#多工具原生兼容矩阵)
[![Zero Deps](https://img.shields.io/badge/外部依赖-零依赖-181816.svg)](#快速开始)

[**在线交互实验室**](https://cxc1344.github.io/#taste) · [**English**](./README.md) · [**快速开始**](#快速开始) · [**兼容矩阵**](#多工具原生兼容矩阵)

</div>

---

<div align="center">

![五个模型，同一道题，同一个 skill](./docs/five-models-one-skill.gif)

*同一道题、五个前沿模型——Gemini 4 Neon、MiniMax M4、Claude Sonnet 5.5、MiniMax M3.1 Flash、GLM-5.4——每一页都由 Taste Engine 执导。*

</div>

---

## 为什么需要 Taste Engine？

即使模型能力越来越强，AI 写界面依然反复栽在四个老问题上：
1. **你说大白话**（“看着有点土”“切页面太生硬”“太挤了”“要苹果液态玻璃”“鱼骨图渐变出图”），AI 只能盲猜乱改。
2. **跳过调研一把梭吐模板**——紫蓝霓虹渐变、发光卡片、`✨ New` 徽章和满屏 `transition: all`。
3. **页面切换生硬跳切**——没有原生页面过渡、没有展开缩回弹性回弹、没有静默骨架渐进出图。
4. **假液态玻璃**——只写个 `opacity + blur`，玻璃叠玻璃导致字看不清，更忽略无障碍降级。

**Taste Engine** 把高级审美工程化为可执行的确定性工作流——零外部依赖，纯 Node 20+ 本地运行。

---

## 快速开始

### 方式一：通用 `npx skills` 一行安装
``bash
npx skills add https://github.com/cxc1344/taste-engine --skill "taste-engine"
``

### 方式二：多工具万能安装器（一键覆盖 14 款 AI 工具）
``bash
git clone https://github.com/cxc1344/taste-engine.git
cd taste-engine

# 一键安装到项目内全部 14 款主流工具（加 --global 安装到全局）
node scripts/install.mjs --all

# 或按需指定工具（参数为 --<id>，例如 --claude；GPT 系可用 --gpt）
node scripts/install.mjs --claude --dsh --opencode --workbuddy --codebuddy --cursor --antigravity
``

### 方式三：Claude Code 插件市场
``text
/plugin marketplace add cxc1344/taste-engine
/plugin install taste-engine@taste-engine
``

---

## 六大核心能力

| 模块 | 解决什么问题 |
| :--- | :--- |
| **先选风格，再动手** | **大白话解码 → 按匹配度选风格（拿不准就出草图让你挑）→ 用真实内容起稿**。只有涉及真实品牌、产品、人物或“当前趋势”时才联网调研。 |
| **审美门禁** | `scripts/critique.mjs` 在真实浏览器里测量页面，再加一份书面评审；38 个样板全部通过同一道门禁。React / Vue / Svelte / Astro 用 `--url` 指向开发服务器。 |
| **93 条大白话意图词典** | 本地零依赖脚本（`scripts/intent.mjs`）把口语秒转精准前端与动效参数，并自动成对提醒隐藏坑点（安全区、滚动锁、零跳动、对比度）。 |
| **Claude 级编辑审美与反 AI 味** | 坚持*克制壳层，聚焦内容*——温润纸白/深炭墨中性色阶、单一强调色（占比 `<8%`）、严格单语纯净（杜绝中英混杂）与 15 条 AI 味死刑清单。 |
| **12 套大厂排版与分类隔离铁律** | 内置 Anthropic、Apple、Linear、Vercel、Stripe、Raycast 排版蓝图；强制多产品独立视图分类隔离与移动端 CSS Grid `min-width: 0` 防截断。 |
| **弹性 120 帧动效与鱼骨图出图** | 原生 `document.startViewTransition()`、展开缩回弹性伸缩回弹、1:1 鱼骨图（骨架屏）模糊淡入出图、合成层只动 `transform`/`opacity`/`clip-path`。 |
| **苹果 iOS 27 液态玻璃深解析** | 完整覆盖 Clear ↔ Default ↔ Tinted 连续透明度滑块、边缘暗化扩散、滚动边缘压暗、上下/侧面双轴液态玻璃卡片堆叠（点后卡前卡飞走、新卡渐隐浮出）及无障碍独立覆写。 |

---

## 多工具原生兼容矩阵

| AI 编程工具 | 技能目录 | 原生自动门禁 / 适配层 |
| :--- | :--- | :--- |
| **Claude Code** | `.claude/skills/taste-engine/` | 原生 `hooks: Stop:` + `.claude-plugin/marketplace.json` |
| **DSH (DeepSeek Harness)** | `.dsh/skills/taste-engine/` 与 `.agents/skills/` | 兼容 `Stop` 钩子 + `AGENTS.md` |
| **OpenCode** | `.opencode/skills/taste-engine/` | 原生 JS 事件插件 `.opencode/plugins/taste-engine.js`（`session.idle` 自动审计） |
| **WorkBuddy IDE** | `.workbuddy/skills/taste-engine/` | 自动加载 `.workbuddy/rules/taste-engine.md` |
| **CodeBuddy** | `.codebuddy/skills/taste-engine/` | 自动加载 `.codebuddy/rules/taste-engine.md` + `CODEBUDDY.md` |
| **Cursor** | `.cursor/skills/taste-engine/` | 自动匹配 UI 文件的 `.cursor/rules/taste-engine.mdc` |
| **Codex / `npx skills`** | `.agents/skills/taste-engine/` | `.agents/plugins/marketplace.json` + `AGENTS.md` |
| **Codex CLI** | `.codex/skills/taste-engine/` | 开放 Agent Skills 标准（`--codex-home`） |
| **Dots** | `.dots/agents/skills/taste-engine/` | 开放 Agent Skills 标准（`--dots`） |
| **Google Antigravity** | `.agent/skills/taste-engine/` | 开放 Agent Skills 标准 |
| **Gemini CLI** | `.gemini/skills/taste-engine/` | 开放 Agent Skills 标准 |
| **Trae / Trae-CN** | `.trae/skills/` 与 `.trae-cn/skills/` | 开放 Agent Skills 标准 |
| **GitHub Copilot** | `.github/skills/taste-engine/` | `.github/copilot-instructions.md` |

---

## 本地 CLI 实测命令

``bash
# 大白话反查工程规范与避坑提醒
node skills/taste-engine/scripts/intent.mjs find --q "看着有点土，切页面很机械，还要苹果iOS27液态玻璃"

# 静态反 AI 味与动效红线审计
node skills/taste-engine/scripts/slop-check.mjs ./src

# 运行内置自检测试
npm test
``

---

## 开源协议

MIT License © 2026 [橙C诚 (cxc1344)](https://github.com/cxc1344) · 在线演示：[cxc1344.github.io/#taste](https://cxc1344.github.io/#taste)
