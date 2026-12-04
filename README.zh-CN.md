<div align="center">

# Taste Engine

**彻底告别紫蓝渐变 AI 模板味。**

面向 **12 款主流 AI 编程工具** 的开源自主审美与动效引擎——把大白话精准翻译成编辑级高级排版、一线大厂网格纪律、弹性可中断转场与苹果 **iOS 27 液态玻璃** 静动态规范。

[![License: MIT](https://img.shields.io/badge/License-MIT-181816.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/Version-5.0.0-C96442.svg)](#)
[![Agents](https://img.shields.io/badge/支持工具-12%20款主流%20Agent-181816.svg)](#多工具原生兼容矩阵)
[![Zero Deps](https://img.shields.io/badge/外部依赖-零依赖-181816.svg)](#快速开始)

[**在线交互实验室**](https://cxc1344.github.io/#taste) · [**English**](./README.md) · [**快速开始**](#快速开始) · [**兼容矩阵**](#多工具原生兼容矩阵)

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

## 风格世界——风格是一个世界，不是一套换皮

v5.0 砍掉了可换皮的「风格」，换成 **7 个真正不同的设计世界**。每个世界自带一张可直接运行的样板页（工艺标尺）、结构签名与 never 清单。发牌器专挑相距最远的世界；你要在那个世界里新建一页——永远不是给模板换个颜色。

| | |
| :--- | :--- |
| ![报纸头版](./docs/styles/broadsheet-gazette.png) | ![新粗野波普](./docs/styles/neo-brutal-pop.png) |
| **报纸头版**——是一张报纸，不是一个「新闻主题」 | **新粗野波普**——街区派对海报，硬阴影，零圆角 |
| ![和纸水墨](./docs/styles/washi-sumi.png) | ![主机终端](./docs/styles/mainframe-terminal.png) |
| **和纸水墨**——和纸上的茶寮、圆相、竖排 | **主机终端**——整个产品活在一台 CRT 终端里 |

库里还有：**孔版叠印**、**暗房胶片**、**暖调编辑**。样板页在 [`skills/taste-engine/assets/styles/`](./skills/taste-engine/assets/styles/)，用浏览器打开就是真页面，不是色板。

---

## 实测——同一个 Skill，五个模型（2026 年 12 月，基于 v4.9）

同一份需求、同一套 skill，交给五个不同模型各做一页，全部过内置 `slop-check` 审计 + 真浏览器双端渲染验收：

| 模型 | 测试成品 | 审计 | 实测手记 |
| :--- | :--- | :---: | :--- |
| **Claude**（Sonnet 5.5） | Motion-Lab | 90/100 | 唯一自创版式骨架的成品；移动端自发改为竖向逐帧滚动 |
| **GPT** | 手机 Agent 交互展台 | 100/100 | 执行无可挑剔，构图是最稳妥的标准 Hero |
| **Step 5**（经 Trae） | 「光室」玻璃环页 | 100/100 | 流程纪律最强（自列计划、真浏览器自验），材质工艺最弱 |
| **MiniMax M4** | 报纸「号外」页 | 100/100 | 干净克制的报纸版式 |
| **DeepSeek V4.1 Flash** | 风格标本页 | 100/100 | 最低成本档，全部闸门通过 |

**门禁保的是下限，上限仍由模型决定。** v5.0 的样板库与真浏览器 QA，正是从这轮实测里长出来的。

---

## 快速开始

### 方式一：通用 `npx skills` 一行安装
``bash
npx skills add https://github.com/cxc1344/taste-engine --skill "taste-engine"
``

### 方式二：多工具万能安装器（一键覆盖 12 款 AI 工具）
``bash
git clone https://github.com/cxc1344/taste-engine.git
cd taste-engine

# 一键安装到项目内全部 12 款主流工具（加 --global 安装到全局）
node scripts/install.mjs --all

# 或按需指定工具
node scripts/install.mjs --agents claude,dsh,opencode,workbuddy,codebuddy,cursor,antigravity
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
| **Gate 0 · 强制前置调研门禁** | 写第一行 UI 代码前强制执行：**大白话解码 → 实时联网检索案例与规范 → 加载对应参考库 → 输出明确 `Goal` 与分步 `TodoList`**，拒绝一把梭偷懒。 |
| **69 条大白话意图词典** | 本地零依赖脚本（`scripts/intent.mjs`）把口语秒转精准前端与动效参数，并自动成对提醒隐藏坑点（安全区、滚动锁、零跳动、对比度）。 |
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
