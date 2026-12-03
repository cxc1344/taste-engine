#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const srcSkill = path.join(repoRoot, 'skills', 'taste-engine');

const AGENTS = {
  claude:      { label: 'Claude Code',        project: '.claude/skills/taste-engine',    global: '.claude/skills/taste-engine' },
  dsh:         { label: 'DSH (DeepSeek)',      project: '.dsh/skills/taste-engine',       global: '.dsh/skills/taste-engine' },
  opencode:    { label: 'OpenCode',            project: '.opencode/skills/taste-engine',  global: '.config/opencode/skills/taste-engine', plugin: true },
  workbuddy:   { label: 'WorkBuddy IDE',       project: '.workbuddy/skills/taste-engine', global: '.workbuddy/skills/taste-engine', rule: '.workbuddy/rules/taste-engine.md' },
  codebuddy:   { label: 'CodeBuddy',           project: '.codebuddy/skills/taste-engine', global: '.codebuddy/skills/taste-engine', rule: '.codebuddy/rules/taste-engine.md' },
  cursor:      { label: 'Cursor',              project: '.cursor/skills/taste-engine',    global: '.cursor/skills/taste-engine', cursorRule: true },
  codex:       { label: 'Codex / Universal',   project: '.agents/skills/taste-engine',    global: '.agents/skills/taste-engine' },
  antigravity: { label: 'Google Antigravity',  project: '.agent/skills/taste-engine',     global: '.agent/skills/taste-engine' },
  gemini:      { label: 'Gemini CLI',          project: '.gemini/skills/taste-engine',    global: '.gemini/skills/taste-engine' },
  trae:        { label: 'Trae',                project: '.trae/skills/taste-engine',      global: '.trae/skills/taste-engine' },
  'trae-cn':   { label: 'Trae CN',             project: '.trae-cn/skills/taste-engine',   global: '.trae-cn/skills/taste-engine' },
  copilot:     { label: 'GitHub Copilot',      project: '.github/skills/taste-engine',    global: '.copilot/skills/taste-engine' },
};

const args = process.argv.slice(2);
const isGlobal = args.includes('--global') || args.includes('-g');
const isAll = args.includes('--all') || args.includes('-a');
const targetIdx = args.indexOf('--target');
const baseDir = isGlobal ? os.homedir() : (targetIdx !== -1 && args[targetIdx + 1] ? path.resolve(args[targetIdx + 1]) : process.cwd());
const agentsIdx = args.indexOf('--agents');

let selected = [];
if (isAll) {
  selected = Object.keys(AGENTS);
} else if (agentsIdx !== -1 && args[agentsIdx + 1]) {
  selected = args[agentsIdx + 1].split(',').map((s) => s.trim().toLowerCase()).filter((k) => AGENTS[k]);
} else {
  // Auto-detect existing agent folders in target; fallback to top 6 mainstream agents
  for (const [key, cfg] of Object.entries(AGENTS)) {
    const topFolder = cfg[isGlobal ? 'global' : 'project'].split('/')[0];
    if (fs.existsSync(path.join(baseDir, topFolder))) selected.push(key);
  }
  if (selected.length === 0) selected = ['claude', 'cursor', 'dsh', 'opencode', 'workbuddy', 'codebuddy', 'codex', 'antigravity'];
}

if (args.includes('--help') || args.includes('-h')) {
  console.log(`Taste Engine v3.5.0 Universal Installer\n\nUsage:\n  node scripts/install.mjs --all [--global] [--target <dir>]\n  node scripts/install.mjs --agents claude,dsh,opencode,workbuddy,codebuddy,cursor,codex,antigravity,gemini,trae,trae-cn,copilot\n`);
  process.exit(0);
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

console.log(`\nInstalling Taste Engine v3.5.0 into ${baseDir} (${isGlobal ? 'global' : 'project'} mode)...\n`);
for (const key of selected) {
  const cfg = AGENTS[key];
  const dest = path.join(baseDir, isGlobal ? cfg.global : cfg.project);
  copyDir(srcSkill, dest);

  // Install native OpenCode JS plugin
  if (cfg.plugin) {
    const pluginDir = path.join(baseDir, isGlobal ? '.config/opencode/plugins' : '.opencode/plugins');
    fs.mkdirSync(pluginDir, { recursive: true });
    fs.copyFileSync(path.join(repoRoot, '.opencode/plugins/taste-engine.js'), path.join(pluginDir, 'taste-engine.js'));
  }
  // Install Cursor .mdc rule
  if (cfg.cursorRule && !isGlobal) {
    const ruleDir = path.join(baseDir, '.cursor/rules');
    fs.mkdirSync(ruleDir, { recursive: true });
    fs.copyFileSync(path.join(repoRoot, '.cursor/rules/taste-engine.mdc'), path.join(ruleDir, 'taste-engine.mdc'));
  }
  // Install WorkBuddy / CodeBuddy rule
  if (cfg.rule) {
    const ruleDst = path.join(baseDir, cfg.rule);
    fs.mkdirSync(path.dirname(ruleDst), { recursive: true });
    fs.copyFileSync(path.join(repoRoot, '.codebuddy/rules/taste-engine.md'), ruleDst);
  }
  console.log(`  ✓ ${cfg.label.padEnd(20)} -> ${path.relative(baseDir, dest) || dest}`);
}
console.log(`\nDone! Installed for ${selected.length} agent(s). Run \`node <skill-dir>/scripts/intent.mjs list\` to verify.\n`);
