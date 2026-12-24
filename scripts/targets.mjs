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
export const SCRIPT_EXT = /\.[cm]?[jt]s$/i;
const watched = name => UI_EXT.test(name) || SCRIPT_EXT.test(name);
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
      if (watched(rel) && !skipped(rel) && fs.existsSync(abs) && !inInstalledSkill(abs)) files.push(path.relative(cwd, abs));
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
      else if (watched(e.name) && !inInstalledSkill(f)) { try { if (fs.statSync(f).mtimeMs >= cutoff) out.push(path.relative(cwd, f)); } catch {} }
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

/** Freshness is conservative across the package. It never grants coverage to sibling pages. */
export function sourceState(file) {
  const root = projectRoot(file);
  const files = sourceFiles(root, watched);
  return { root, sha: digest(files.map((f) => path.relative(root, f) + '\0' + digest(fs.readFileSync(f))).join('\n')) };
}

/** The rendered DOM already supplies the live CSS. Only supplement it with the
 * entry and explicitly assigned components, so a sibling's style cannot qualify. */
export function sourceText(file, url, assignments = routeAssignments()) {
  const entry = path.resolve(file);
  const files = new Set([entry]);
  for (const [component, routes] of assignments) {
    if (routes.some(r => r.file === entry && r.url === url)) files.add(component);
  }
  return [...files].map(f => fs.readFileSync(f, 'utf8')).join('\n');
}

/** Reads `--url` and rejects anything that is not http(s). */
export function parseUrl(value) {
  if (!value) return null;
  const u = new URL(value);
  if (!/^https?:$/.test(u.protocol)) throw new Error('--url must be http(s), e.g. http://localhost:3000/');
  return u.href;
}

/** Keep route identities stable across dev-server port changes. A QA/critique pair
 * must still have identical full URLs, including query strings and hash routes. */
export function routeKey(file, url) {
  if (!url) return path.resolve(file);
  const u = new URL(url);
  return JSON.stringify([path.resolve(file), u.pathname, u.search, u.hash]);
}

export function targetName(file, url) {
  if (!url) return path.basename(file, '.html');
  const u = new URL(url);
  const label = u.pathname.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 48);
  return 'route-' + label + '-' + digest(routeKey(file, url)).slice(0, 16);
}

/** Changed components default to their own entry. Explicit assignments let a
 * shared component require multiple routes without guessing framework imports.
 * Paths in routes.json are relative to the directory where QA is run. */
export function routeAssignments(dir = process.env.TASTE_CHOICE_DIR || 'taste-choice') {
  const file = path.resolve(dir, 'routes.json');
  const map = new Map();
  if (!fs.existsSync(file)) return map;
  const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(rows)) throw new Error(file + ': expected a list of {entry, url, components?}');
  for (const {entry, url, components = []} of rows) {
    if (!entry || !parseUrl(url) || !Array.isArray(components)) throw new Error(file + ': missing entry, URL or invalid components');
    for (const f of [entry, ...components]) {
      if (!watched(f) || skipped(path.relative(projectRoot(entry), path.resolve(f))) || !fs.existsSync(f) || !fs.statSync(f).isFile()) throw new Error(file + ': expected a local source file: ' + f);
      if (projectRoot(f) !== projectRoot(entry)) throw new Error(file + ': component outside entry package: ' + f);
      const abs = path.resolve(f);
      if (!map.has(abs)) map.set(abs, []);
      map.get(abs).push({file: path.resolve(entry), url: parseUrl(url)});
    }
  }
  return map;
}

/** Exact entry by default. For an explicit map, require ALL assigned routes.
 * When no map is supplied, retain every measured variant of the same entry. */
export function coveringStamp(file, stamps, assignments = new Map(), cache = new Map()) {
  const abs = path.resolve(file);
  const routes = assignments.get(abs);
  const candidates = stamps.filter(s => s?.url && s.sources && s.file);
  const covering = routes
    ? routes.map(r => candidates.find(s => s.file === r.file && s.url === r.url))
    : candidates.filter(s => s.file === abs);
  if (!covering.length || covering.includes(undefined)) return { why: 'never rendered from a dev server for this entry and route' };
  const root = projectRoot(abs);
  if (!cache.has(root)) cache.set(root, sourceState(abs).sha);
  if (covering.some(s => s.sources.root !== root || s.sources.sha !== cache.get(root))) return { why: 'source edited after the last run' };
  return { stamps: covering };
}
