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

## 风格世界 — 15 张可运行样板

v5 砍掉旧的 25 个换皮风格，换成**设计世界**：每个世界带一整张可运行的样板页、结构签名和 never 清单。发牌器选世界，Agent 读样板，然后**另起一页**——`diverge.mjs` 会拦下只换字的照抄页。

|  |  |
| :--- | :--- |
| ![报纸头版](docs/styles/broadsheet.png) | ![新粗野波普](docs/styles/neo-brutal.png) |
| **报纸头版** — 1920s 日报头版，密度就是奢侈 | **新粗野波普** — 贴纸字块、硬偏移阴影、分步动效 |
| ![和纸水墨](docs/styles/washi.png) | ![高定黑金](docs/styles/maison-noir.png) |
| **和纸水墨** — 80% 留白，一枚朱红印 | **高定黑金** — 巴黎高定：黑、象牙、一道香槟金细线 |
| ![主机终端](docs/styles/terminal.png) | ![液态玻璃](docs/styles/liquid-glass.png) |
| **主机终端** — 一切都是字符 | **液态玻璃 iOS 27** — 在真实内容上折射 |

全部 15 个：[报纸头版](skills/taste-engine/assets/styles/broadsheet-gazette.html) · [新粗野波普](skills/taste-engine/assets/styles/neo-brutal-pop.html) · [主机终端](skills/taste-engine/assets/styles/mainframe-terminal.html) · [孔版叠印](skills/taste-engine/assets/styles/riso-overprint.html) · [和纸水墨](skills/taste-engine/assets/styles/washi-sumi.html) · [高定黑金](skills/taste-engine/assets/styles/maison-noir.html) · [暗房胶片](skills/taste-engine/assets/styles/darkroom-filmstrip.html) · [暖调编辑](skills/taste-engine/assets/styles/warm-editorial-calm.html) · [包豪斯构成](skills/taste-engine/assets/styles/bauhaus-construct.html) · [蓝图制图](skills/taste-engine/assets/styles/blueprint-draft.html) · [黏土玩具](skills/taste-engine/assets/styles/clay-toybox.html) · [液态玻璃](skills/taste-engine/assets/styles/liquid-glass-ios27.html) · [驾驶舱高密度](skills/taste-engine/assets/styles/cockpit-dense.html) · [植物手账](skills/taste-engine/assets/styles/field-notes-botanical.html) · [克莱因单色](skills/taste-engine/assets/styles/klein-monolith.html)

字体**打包在技能内**（55 个子集化 WOFF2，OFL 协议）——样板离线渲染一致，不依赖 CDN。

---

## 五模型实测（2026 年 12 月）

同一份 skill、同一类需求、五个模型，用 skill 自带门禁加独立真浏览器渲染验收：

| 模型 | 结果 |
| :--- | :--- |
| **Claude**（Motion-Lab 炫技页，v4.9） | **90/100** — 唯一自创骨架的；手机端重构成竖向逐帧滚动 |
| **GPT**（手机 Agent 展示页，v4.9） | 审计 100/100、零报错 — 真交互控制台，但骨架是标准 SaaS Hero |
| **Step 5**（玻璃环页，v4.9） | 审计 100/100、零报错 — 流程模范，但「玻璃」主角是点阵粒子环 |
| **MiniMax M4**（报纸号外，v4.9） | 审计 100/100、零报错 — 干净、克制、保守 |
| **DeepSeek V4.1 Flash**（终端页，v4.9） | 审计 100/100 — 门禁满分 |
| **GPT**（主机终端观测站，v5.0） | 100/100、风格 conformant、浏览器 0 报错 — 执行无瑕，无惊喜 |
| **MiniMax M4**（暗房胶片观测日志，v5.0） | 100/100 且 **FINISH 0** — 真折射玻璃镜头 Hero；作者评：「像是给 Claude 蒸馏了」 |

**结论：**门禁保下限——谁都能过线；天花板仍由模型决定。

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
