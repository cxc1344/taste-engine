/**
 * Taste Engine — what the gates look at (`targets.mjs`)
 * Finds the UI files a session touched, and ties a dev-server render (`--url`) to the source files that produced it.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

export const UI_EXT = /\.(html|css|scss|jsx|tsx|vue|svelte|astro)$/i;
export const FRAMEWORK_EXT = /\.(jsx|tsx|vue|svelte|astro)$/i;
const SCRIPT_EXT = /\.(js|mjs|ts)$/i;
const NOT_UI_SOURCE = /\.(test|spec|stories)\.\w+$/i;
export const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'taste-qa', 'taste-choice', 'taste-forge']);
const digest = (x) => crypto.createHash('sha256').update(x).digest('hex');

const skipped = (rel) => rel.split(/[\\/]/).slice(0, -1).some((s) => SKIP_DIRS.has(s) || (s.startsWith('.') && s !== '.' && s !== '..'));

/** Files of an installed copy of this skill are its own calibration material, not the user's pages. */
function inInstalledSkill(file) {
  for (let d = path.dirname(file); d !== path.dirname(d); d = path.dirname(d)) {
    if (path.basename(d) === 'taste-engine' && !fs.existsSync(path.join(d, '.git'))
      && fs.existsSync(path.join(d, 'SKILL.md')) && fs.existsSync(path.join(d, 'scripts', 'slop-check.mjs'))) return true;
  }
  return false;
}

/** UI files changed in the working tree, relative to cwd; without any, those modified in the last 90 minutes. */
export function changedUiFiles(cwd = process.cwd()) {
  cwd = fs.realpathSync(cwd);
  const git = (...a) => execFileSync('git', a, { cwd, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 });
  try {
    const top = git('rev-parse', '--show-toplevel').replace(/\r?\n$/, '');
    // -z: names are never quoted (non-ASCII, spaces). -uall: pages inside a brand-new directory are listed one by one.
    const parts = git('status', '--porcelain', '-z', '--untracked-files=all').split('\0');
    const files = [];
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].length < 4) continue;
      const status = parts[i].slice(0, 2), rel = parts[i].slice(3);
      if (/[RC]/.test(status)) i++;   // the next field is the old name
      const abs = path.resolve(top, rel);
      if (UI_EXT.test(rel) && !skipped(rel) && fs.existsSync(abs) && !inInstalledSkill(abs)) files.push(path.relative(cwd, abs));
    }
    if (files.length) return files;
  } catch {}
  const cutoff = Date.now() - 90 * 60 * 1000, out = [];
  (function walk(d, depth) {
    if (depth > 4) return;
    let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f, depth + 1);
      else if (UI_EXT.test(e.name) && !inInstalledSkill(f)) { try { if (fs.statSync(f).mtimeMs >= cutoff) out.push(path.relative(cwd, f)); } catch {} }
    }
  })(cwd, 0);
  return out;
}

/** The empty index.html (or app.html) a bundler mounts components into: the components are the page, not this file. */
export function isAppShell(file) {
  const txt = fs.readFileSync(file, 'utf-8');
  if (/%sveltekit\.body%/.test(txt)) return true;
  if (!fs.existsSync(path.join(path.dirname(path.resolve(file)), 'package.json'))) return false;
  const body = (txt.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? txt).replace(/<!--[\s\S]*?-->|<(script|noscript|style)\b[\s\S]*?<\/\1>|<[^>]+>/gi, '').trim();
  return !body && /<script\b[^>]*\bsrc=["']\.?\/?src\/[^"']+\.(?:jsx?|tsx?|mjs)["']/i.test(txt);
}

/** Nearest directory with a package.json; the file's own directory when there is none. */
export function projectRoot(file) {
  const start = path.dirname(path.resolve(file));
  for (let d = start; ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, 'package.json'))) return d;
    if (d === path.dirname(d)) return start;
  }
}

function sourceFiles(root, ext) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
      const f = path.join(d, e.name);
      if (e.isDirectory()) { if (!inInstalledSkill(path.join(f, 'x'))) walk(f); }
      else if (ext(e.name) && !NOT_UI_SOURCE.test(e.name)) out.push(f);
    }
  })(root);
  return out.sort();
}

/** One hash over every UI source file of the project: any component or stylesheet edit makes the render stale. */
export function sourceState(file) {
  const root = projectRoot(file);
  const files = sourceFiles(root, (n) => UI_EXT.test(n));
  return { root, sha: digest(files.map((f) => path.relative(root, f) + '\0' + digest(fs.readFileSync(f))).join('\n')) };
}

/** Source text of the project (UI + scripts), for checks that must see code the DOM does not show. */
export function sourceText(file, limit = 4e6) {
  let out = '';
  for (const f of sourceFiles(projectRoot(file), (n) => UI_EXT.test(n) || SCRIPT_EXT.test(n))) {
    if (out.length > limit) break;
    out += fs.readFileSync(f, 'utf-8') + '\n';
  }
  return out;
}

/** Reads `--url` and rejects anything that is not http(s). */
export function parseUrl(value) {
  if (!value) return null;
  const u = new URL(value);
  if (!/^https?:$/.test(u.protocol)) throw new Error('--url must be http(s), e.g. http://localhost:3000/');
  return u.href;
}

/** Name used for screenshots: the file name, or the route when a dev server renders it. */
export function targetName(file, url) {
  if (!url) return path.basename(file, '.html');
  const u = new URL(url);
  return ('route-' + (u.pathname + u.search).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')).replace(/-$/, '') || 'route';
}

/** The stamp of a dev-server render that covers `file` and is still current, or the reason there is none. */
export function coveringStamp(file, stamps) {
  const abs = path.resolve(file);
  const covering = stamps.filter((s) => s.url && s.sources && !path.relative(s.sources.root, abs).startsWith('..'));
  if (!covering.length) return { why: 'never rendered from a dev server' };
  const now = sourceState(abs).sha;
  const current = covering.filter((s) => s.sources.sha === now);
  return current.length ? { stamps: current } : { why: 'source edited after the last run' };
}
