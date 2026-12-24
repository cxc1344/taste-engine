#!/usr/bin/env node
/**
 * Taste Engine — Unified Universal 14-Agent Installer (`scripts/install.mjs`)
 * Installs the single unified `taste-engine` skill (with built-in Power Mode & Style Previewer)
 * into Claude Code, ChatGPT/Codex, Dots, DSH, OpenCode, WorkBuddy, CodeBuddy, Cursor,
 * Antigravity, Gemini CLI, Trae, Trae CN, and GitHub Copilot.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const skillSrc = path.join(repoRoot, 'skills/taste-engine');
const { version } = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));

const args = process.argv.slice(2);
const isGlobal = args.includes('--global');
const isAll = args.includes('--all');
const isGpt = args.includes('--gpt') || args.includes('--codex') || args.includes('--dots');
const targetIdx = args.indexOf('--target');
const baseDir = targetIdx !== -1 && args[targetIdx + 1]
  ? path.resolve(args[targetIdx + 1])
  : (isGlobal ? os.homedir() : process.cwd());

const AGENTS = [
  { id: 'claude',      label: 'Claude Code',          dir: '.claude/skills',      gpt: false },
  { id: 'codex',       label: 'ChatGPT / Codex',      dir: '.agents/skills',      gpt: true },
  { id: 'codex-home',  label: 'Codex CLI (~/.codex)', dir: '.codex/skills',       gpt: true },
  { id: 'dots',        label: 'Dots (~/.dots)',       dir: '.dots/agents/skills', gpt: true },
  { id: 'dsh',         label: 'DSH (DeepSeek)',       dir: '.dsh/skills',         gpt: false },
  { id: 'opencode',    label: 'OpenCode',             dir: '.opencode/skills',    gpt: false },
  { id: 'workbuddy',   label: 'WorkBuddy IDE',        dir: '.workbuddy/skills',   gpt: false },
  { id: 'codebuddy',   label: 'CodeBuddy',            dir: '.codebuddy/skills',   gpt: false },
  { id: 'cursor',      label: 'Cursor',               dir: '.cursor/skills',      gpt: false },
  { id: 'antigravity', label: 'Google Antigravity',   dir: '.agent/skills',       gpt: false },
  { id: 'gemini',      label: 'Gemini CLI',           dir: '.gemini/skills',      gpt: false },
  { id: 'trae',        label: 'Trae',                 dir: '.trae/skills',        gpt: false },
  { id: 'trae-cn',     label: 'Trae CN',              dir: '.trae-cn/skills',     gpt: false },
  { id: 'copilot',     label: 'GitHub Copilot',       dir: '.github/skills',      gpt: false },
];

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

const selected = isGpt
  ? AGENTS.filter((a) => a.gpt)
  : (isAll ? AGENTS : AGENTS.filter((a) => args.includes(`--${a.id}`)));

const finalAgents = selected.length ? selected : AGENTS;
console.log(`\nInstalling Taste Engine v${version} (Unified Edition) into ${baseDir} (${isGlobal ? 'global' : 'project'} mode)...\n`);

for (const a of finalAgents) {
  copyDir(skillSrc, path.join(baseDir, a.dir, 'taste-engine'));
  console.log(`  ✓ ${a.label.padEnd(22)} -> ${a.dir}/taste-engine`);
}

console.log(`\nDone! Installed for ${finalAgents.length} agent target(s).`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('💡 强力模式提示 (Power Mode):');
console.log('   • 本技能内置强力模式，并提供可运行的风格预览。拿不准风格时，AI 会先询问你：');
console.log('     1) 偏爱哪种风格（并现场生成预览图给你选）  2) 是否开启「强力模式」');
console.log('   • 特别提示：如果你当前使用的是 GPT / Codex 模型，强烈建议在提问时选择「开启强力模式」，');
console.log('     因为 GPT 模型代码稳健但默认审美偏保守，开启后将强制打破模板味、拉满构图与动效！');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
