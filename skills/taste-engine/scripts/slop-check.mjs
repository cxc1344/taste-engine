#!/usr/bin/env node
/**
 * Taste Engine v5 — Static 3-Tier Finish Gate (`slop-check.mjs`)
 *
 *   FLOOR  (ERROR) never ship; blocks the Stop hook
 *   REFLEX (WARN)  common AI / responsive reflex tells; overrule only with `taste-ignore: <rule-id> — <reason>`
 *   FINISH (INFO)  craft advisories; never block
 *
 * Usage:
 *   node slop-check.mjs <file-or-dir> [--dna] [--json] [--strict] [--ignore id,id]
 *   node slop-check.mjs --hook [--stdin]   # Stop-hook mode: exit 2 (blocks the stop, stderr goes back to the agent) on ERRORs
 *   node slop-check.mjs --self-test        # runs the rules against built-in bad/good fixtures
 *
 * Static analysis cannot see layout. Pair it with `qa.mjs`, which opens a real browser and detects
 * overflow / text overlap / console errors at 390px and 1440px.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { UI_EXT, FRAMEWORK_EXT, SKIP_DIRS, changedUiFiles, coveringStamp, isAppShell, routeAssignments, projectRoot, SCRIPT_EXT } from './targets.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VERSION = '5.7.0';
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f) => { const i = args.indexOf(f); return i !== -1 ? args[i + 1] : null; };
const isHook = flag('--hook');
const showDna = flag('--dna');
const asJson = flag('--json');
const strict = flag('--strict');
const globalIgnore = new Set((opt('--ignore') || '').split(',').map((s) => s.trim()).filter(Boolean));
const targetArg = args.find((a, i) => !a.startsWith('-') && args[i - 1] !== '--ignore');

const LAYOUT_PROP = '(?<![-\\w])(?:width|height|min-width|max-width|min-height|max-height|top|left|right|bottom|inset|margin(?:-(?:top|right|bottom|left|inline|block))?|padding(?:-(?:top|right|bottom|left|inline|block))?)(?![-\\w])';

/** Every rule has either a `regex` (+ scope css|all) or a `checkFile(txt, ctx) -> boolean | string[]`. */
export const RULES = [
  // ───────────── FLOOR ─────────────
  { id: 'no-purple-cyan-ai-gradient', tier: 'FLOOR', severity: 'ERROR', scope: 'all',
    regex: /(?:from-purple-|from-indigo-|from-violet-|#8b5cf6|#a855f7)[\s\S]{0,80}(?:to-cyan-|to-pink-|to-fuchsia-|#06b6d4|#ec4899)/gi,
    message: 'Classic AI-slop purple/violet → cyan/pink gradient. Use neutral surfaces + one restrained accent.' },
  { id: 'no-transition-all', tier: 'FLOOR', severity: 'ERROR', scope: 'css',
    regex: /transition\s*:\s*all\b|transition-all\b/gi,
    message: '`transition: all` animates layout and paint. Name the properties: `transform`, `opacity`, `clip-path`.' },
  { id: 'no-layout-property-animation', tier: 'FLOOR', severity: 'ERROR', scope: 'css',
    regex: new RegExp(`transition(?:-property)?\\s*:[^;{}]*${LAYOUT_PROP}|transition-\\[[^\\]]*${LAYOUT_PROP}`, 'gi'),
    message: 'Animating a layout property (width/height/top/left/margin/padding…) causes jank. Use `transform`, `opacity`, or `clip-path` (for width tricks: `scaleX` or `clip-path: inset()`).' },
  { id: 'no-dead-fake-form', tier: 'FLOOR', severity: 'ERROR', scope: 'all',
    regex: /<form\b[^>]*action\s*=\s*["']\s*#?\s*["'][^>]*>/gi,
    message: 'Dead `<form action="#">` pretends to submit. Wire a real handler or remove it.' },
  { id: 'viewport-meta-missing', tier: 'FLOOR', severity: 'ERROR',
    checkFile: (txt, ctx) => ctx.isHtmlDoc && !/<meta[^>]+name=["']viewport["']/i.test(txt),
    message: 'Missing `<meta name="viewport" content="width=device-width, initial-scale=1">` — phones render a zoomed-out desktop page.' },

  { id: 'no-aurora-blobs', tier: 'REFLEX', severity: 'ERROR',
    checkFile: (txt) => /filter\s*:\s*blur\(\s*(4\d|[5-9]\d|\d{3,})px\s*\)/i.test(txt),
    message: 'Heavily blurred colour blobs (aurora / mesh-gradient background) are the #1 AI-generated cliché. Put CRISP content behind glass (flat colour bands, linework, type, photography) or use a material from a style specimen. If it is truly intended, add `/* taste-ignore: no-aurora-blobs — reason */`.' },
  { id: 'remote-font-blocks-render', tier: 'FLOOR', severity: 'ERROR',
    checkFile: (txt, ctx) => ctx.isHtmlDoc && /<link[^>]+href=["']https?:\/\/(fonts\.googleapis|fonts\.bunny|use\.typekit|fonts\.gstatic)[^"']*["'][^>]*>/i.test(txt) || /@import\s+url\(["']?https?:\/\/fonts\./i.test(txt),
    message: 'Remote font stylesheet is render-blocking: on a slow, blocked or offline network the page stays BLANK (seen as a pure-black page). Bundle fonts locally: `node scripts/fonts.mjs --install <dir>` then `<link rel="stylesheet" href="fonts/fonts.css">`, or use a system stack. Always add `font-display:swap`.' },

  // ───────────── REFLEX ─────────────
  { id: 'no-gradient-text-slop', tier: 'REFLEX', severity: 'WARN', scope: 'css',
    regex: /background-clip\s*:\s*text|bg-clip-text/gi,
    message: 'Gradient-clipped text. Fine only as ONE deliberate single-sweep metallic sheen (add `taste-ignore: no-gradient-text-slop — sheen`); otherwise use solid high-contrast ink.' },
  { id: 'no-linear-ui-easing', tier: 'REFLEX', severity: 'WARN', scope: 'css',
    regex: /transition[^;{}]*\blinear\b/gi,
    message: '`linear` easing on a UI transition. Use an ease-out cubic-bezier or spring (linear is only right for constant rotation / progress).' },
  { id: 'no-sparkle-ai-badge', tier: 'REFLEX', severity: 'WARN', scope: 'all',
    regex: /(?:✨|🚀)\s*(?:New|AI|Powered|Launch|Pro)/gi,
    message: 'Cliché emoji badge ("✨ New / AI-Powered"). Use a plain typographic label.' },
  { id: 'no-infinite-bounce-pulse', tier: 'REFLEX', severity: 'WARN', scope: 'all',
    regex: /animate-(?:bounce|pulse)\b/gi,
    message: 'Infinite bounce/pulse on UI chrome is visual noise. Remove unless it signals active loading.' },
  { id: 'no-forced-colored-headline-span', tier: 'REFLEX', severity: 'WARN', scope: 'all',
    regex: /<h[12]\b[^>]*>[^<]*<span[^>]*class=["'][^"']*(?:gradient|text-purple|text-cyan|text-indigo|highlight-word)[^"']*["'][^>]*>[^<]+<\/span>/gi,
    message: 'One gradient/colored word inside H1/H2 is an AI tell. Let scale and contrast do the work.' },
  { id: 'no-excessive-eyebrow-labels', tier: 'REFLEX', severity: 'WARN',
    checkFile: (txt) => (txt.match(/class=["'][^"']*\b(?:eyebrow|kicker)\b[^"']*["']/gi) || []).length > 6,
    message: '>6 eyebrow/kicker labels on one page. Keep hierarchy clean; let headings speak.' },
  { id: 'glass-requires-reduced-transparency', tier: 'REFLEX', severity: 'WARN',
    checkFile: (txt) => /backdrop-filter\s*:/i.test(txt) && !/prefers-reduced-transparency/i.test(txt),
    message: '`backdrop-filter` glass without a `@media (prefers-reduced-transparency: reduce)` fallback (opaque surface).' },
  { id: 'motion-requires-reduced-motion', tier: 'REFLEX', severity: 'WARN',
    checkFile: (txt) => /(@keyframes|startViewTransition|animation\s*:)/i.test(txt) && !/prefers-reduced-motion/i.test(txt),
    message: 'Motion without any `@media (prefers-reduced-motion: reduce)` handling.' },
  { id: 'viewport-height-no-dynamic-unit', tier: 'REFLEX', severity: 'WARN',
    checkFile: (txt, ctx) => /(?<![\w-])100vh\b/.test(ctx.css) && !/\b\d*\.?\d*(?:svh|dvh|lvh)\b/.test(ctx.css),
    message: '`100vh` with no `svh/dvh` fallback: on phones the URL bar makes full-height sections taller than the screen. Use `min-height: 100svh`.' },
  { id: 'focus-outline-removed', tier: 'REFLEX', severity: 'WARN',
    checkFile: (txt, ctx) => /outline\s*:\s*(?:none|0)\b/i.test(ctx.css) && !/:focus-visible/i.test(ctx.css),
    message: '`outline: none` without any `:focus-visible` style leaves keyboard users blind. Provide a visible focus ring.' },
  { id: 'no-responsive-breakpoint', tier: 'REFLEX', severity: 'WARN',
    checkFile: (txt, ctx) => ctx.isHtmlDoc && (ctx.css.match(/display\s*:\s*(?:grid|flex)/gi) || []).length >= 4 && !/@media[^{]*\b(?:max|min)-width|@container|@media[^{]*width\s*[<>]/i.test(ctx.css),
    message: 'Several grid/flex layouts but no width breakpoint or container query. Desktop layouts do not shrink to phones — re-architect for ≤ 860px (see references/13).' },
  { id: 'flex-zero-basis-collapse-trap', tier: 'REFLEX', severity: 'WARN',
    checkFile: (txt, ctx) => {
      const hits = [];
      const re = /([^{}@]+)\{([^{}]*)\}/g; let m;
      while ((m = re.exec(ctx.css))) {
        const sel = m[1].trim(), body = m[2];
        if ((/flex\s*:\s*1\s+1\s+0(?:%|px)?\s*(?:;|$)/.test(body) || /flex-basis\s*:\s*0(?:%|px)?\s*(?:;|$)/.test(body)) && /min-height\s*:\s*0/.test(body)) {
          const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const reset = new RegExp(esc + '\\s*\\{[^}]*(?:flex\\s*:\\s*(?:none|0\\s+0\\s+auto|initial|auto)|flex-basis\\s*:\\s*auto|height\\s*:\\s*auto)', 'g');
          const count = (ctx.css.match(reset) || []).length;
          if (count === 0) hits.push(sel);
        }
      }
      return hits.length ? hits : false;
    },
    message: '`flex:1 1 0` + `min-height:0` collapses to ZERO height once the parent is `height:auto` (typical on phones) — content spills out and overlaps what follows. Reset it in the mobile breakpoint: `flex:none; min-height:auto; height:auto`.' },
  { id: 'img-alt-missing', tier: 'REFLEX', severity: 'WARN',
    regex: /<img\b(?![^>]*\balt\s*=)[^>]*>/gi, scope: 'all',
    message: '`<img>` without `alt`. Use `alt=""` for decoration, real text for content.' },
  { id: 'html-lang-missing', tier: 'REFLEX', severity: 'WARN',
    checkFile: (txt, ctx) => ctx.isHtmlDoc && /<html\b(?![^>]*\blang=)/i.test(txt),
    message: '`<html>` has no `lang` — breaks screen readers, hyphenation, and the CJK/Latin typographic split.' },

  // ───────────── FINISH ─────────────
  { id: 'svg-icon-half-pixel-transform', tier: 'FINISH', severity: 'INFO', scope: 'css',
    regex: /svg[^{]*\{[^}]*translate\s*\(\s*-50%/gi,
    message: '`translate(-50%)` on an SVG icon can land on half-pixels at 1x. Center icons with flex/grid.' },
  { id: 'tiny-text', tier: 'FINISH', severity: 'INFO', scope: 'css',
    regex: /font-size\s*:\s*(?:[0-9]|10)(?:\.\d+)?px\b/gi,
    message: 'Text under 11px is hard to read on phones. Keep ≥ 11px for mono labels, ≥ 14px for body.' },
  { id: 'text-wrap-balance-missing', tier: 'FINISH', severity: 'INFO',
    checkFile: (txt, ctx) => /<h[12]\b/i.test(txt) && !/text-wrap\s*:\s*(?:balance|pretty)/i.test(ctx.css),
    message: 'Headings without `text-wrap: balance` (and body copy without `pretty`) leave orphan words on narrow screens.' },
];

const RULE_IDS = new Set(RULES.map((r) => r.id));

function collectFiles(p) {
  if (!fs.existsSync(p)) return [];
  const stat = fs.statSync(p);
  if (stat.isFile()) return [p];
  const out = [];
  for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name) || entry.name === 'assets') continue;
    const full = path.join(p, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full)); else if (UI_EXT.test(entry.name)) out.push(full);
  }
  return out;
}

/** End index of the bracket that opens at `i`; strings and template literals are skipped. */
function closing(txt, i) {
  const pair = { '{': '}', '(': ')', '[': ']' }, stack = [];
  for (let k = i; k < txt.length; k++) {
    const c = txt[k];
    if (c === '"' || c === "'" || c === '`') { k++; while (k < txt.length && txt[k] !== c) { if (txt[k] === '\\') k++; k++; } }
    else if (pair[c]) stack.push(pair[c]);
    else if (c === stack.at(-1)) { stack.pop(); if (!stack.length) return k; }
  }
  return -1;
}

/** Class lists and styles that live in JS expressions: className={cn("…")}, cva(…), style={{…}}, styled.div`…`. */
function scriptRegions(txt) {
  const regions = []; let m;
  const literals = (from, to) => {
    for (const s of txt.slice(from, to).matchAll(/"((?:\\.|[^"\\\n])*)"|'((?:\\.|[^'\\\n])*)'|`((?:\\.|[^`\\])*)`/g)) regions.push({ text: s[1] ?? s[2] ?? s[3], offset: from + s.index + 1 });
  };
  const calls = /\b(?:className|class)\s*=\s*\{|\b(?:cn|cx|clsx|classnames|classNames|cva|tv|twMerge|twJoin)\(/g;
  while ((m = calls.exec(txt))) { const open = m.index + m[0].length - 1, end = closing(txt, open); if (end > 0) literals(open, end); }
  const inline = /\bstyle\s*=\s*\{(?=\s*\{)/g;
  while ((m = inline.exec(txt))) {
    const open = m.index + m[0].length - 1, end = closing(txt, open); if (end < 0) continue;
    // {transition: 'all .3s', width: 4} → transition:  all .3s ; width: 4   (same length, so line numbers hold)
    let quote = null, text = '';
    for (const c of txt.slice(open, end)) {
      if (quote) { if (c === quote) { quote = null; text += ' '; } else text += c; }
      else if (/["'`]/.test(c)) { quote = c; text += ' '; } else text += c === ',' ? ';' : c;
    }
    regions.push({ text, offset: open });
  }
  for (const t of txt.matchAll(/\b(?:css|keyframes|createGlobalStyle|styled(?:\.\w+|\([^)`]*\))(?:\.\w+\([^`]*?\))?)(?:<[^`>]*>)?`((?:\\.|[^`\\])*)`/g)) regions.push({ text: t[1], offset: t.index + t[0].length - t[1].length - 1 });
  return regions;
}

function cssRegions(file, txt) {
  if (/\.(css|scss)$/i.test(file)) return [{ text: txt, offset: 0 }];
  const regions = []; let m;
  const styleRe = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  while ((m = styleRe.exec(txt)) !== null) regions.push({ text: m[1], offset: m.index + m[0].indexOf(m[1]) });
  const attrRe = /(?:style|class|className)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  while ((m = attrRe.exec(txt)) !== null) regions.push({ text: m[1] ?? m[2] ?? '', offset: m.index });
  if (FRAMEWORK_EXT.test(file)) regions.push(...scriptRegions(txt));
  return regions;
}

function designDna(allCss) {
  const uniq = (a) => [...new Set(a)];
  const hexes = uniq((allCss.match(/#[0-9a-fA-F]{3,8}\b/g) || []).map((h) => h.toUpperCase()));
  const vars = uniq(allCss.match(/--[a-zA-Z0-9-]+(?=\s*:)/g) || []);
  const radii = uniq((allCss.match(/border-radius\s*:\s*([^;}\n]+)/gi) || []).map((r) => r.replace(/border-radius\s*:\s*/i, '').trim()));
  const fonts = uniq((allCss.match(/font-family\s*:\s*([^;}\n]+)/gi) || []).map((f) => f.replace(/font-family\s*:\s*/i, '').trim()));
  return { hexCount: hexes.length, sampleHexes: hexes.slice(0, 12), cssVarCount: vars.length, radiiCount: radii.length, sampleRadii: radii.slice(0, 8), fonts: fonts.slice(0, 4) };
}

/** Pure analysis of one file's text → findings[] (used by the CLI and by --self-test). */
export function analyze(file, txt) {
  const lines = txt.split('\n');
  const regions = cssRegions(file, txt);
  const css = regions.map((r) => r.text).join('\n');
  const ctx = { css, isHtmlDoc: /\.html?$/i.test(file) && /<html\b|<!doctype/i.test(txt) };
  const findings = []; const seen = new Set();
  const ignored = (rule, lineIdx) => {
    for (const l of [lines[lineIdx - 1] || '', lines[lineIdx - 2] || '']) {
      const m = l.match(/taste-ignore(?::\s*([\w-]+))?/);
      // `taste-ignore: <rule-id>` is rule-specific; any other text after it (a free-form reason) means "all rules on this line"
      if (m && (!m[1] || !RULE_IDS.has(m[1]) || m[1] === rule.id)) return true;
    }
    return false;
  };
  for (const rule of RULES) {
    if (globalIgnore.has(rule.id)) continue;
    if (rule.checkFile) {
      const r = rule.checkFile(txt, ctx);
      if (r && !new RegExp(`taste-ignore:\\s*${rule.id}`).test(txt)) findings.push({ file, line: 1, tier: rule.tier, severity: rule.severity, id: rule.id, message: rule.message, detail: Array.isArray(r) ? r.join(', ') : undefined });
      continue;
    }
    const scoped = rule.scope === 'css' ? regions : [{ text: txt, offset: 0 }];
    for (const region of scoped) {
      rule.regex.lastIndex = 0; let m;
      while ((m = rule.regex.exec(region.text)) !== null) {
        const line = txt.slice(0, region.offset + m.index).split('\n').length;
        if (ignored(rule, line) || (lines[line - 1] || '').includes(`taste-ignore: ${rule.id}`)) continue;
        const key = rule.id + ':' + line; if (seen.has(key)) continue; seen.add(key);
        findings.push({ file, line, tier: rule.tier, severity: rule.severity, id: rule.id, message: rule.message });
      }
    }
  }
  return { findings, css };
}

function score(findings) {
  const byRule = {};
  for (const f of findings) { const w = f.severity === 'ERROR' ? [15, 45] : f.severity === 'WARN' ? [5, 15] : [0, 0]; byRule[f.id] = Math.min(w[1], (byRule[f.id] || 0) + w[0]); }
  return Math.max(0, 100 - Object.values(byRule).reduce((a, b) => a + b, 0));
}

/* ───────────── self test ───────────── */
if (flag('--self-test')) {
  const bad = `<!doctype html><html><head><link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet"><style>
  .a{transition:all .3s linear}.b{transition:width .3s,border-top-color .2s}.c{height:100vh;outline:none}
  .fb{flex:1 1 0;min-height:0}.h{background:linear-gradient(#8b5cf6,#06b6d4);-webkit-background-clip:text}
  .g{backdrop-filter:blur(8px);animation:x 1s infinite}.t{font-size:9px}
  .d1{display:flex}.d2{display:flex}.d3{display:grid}.d4{display:grid}</style></head><body><h1>x</h1><img src="a.png"></body></html>`;
  const good = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  .b{transition:transform .3s,border-top-color .2s}.c{min-height:100svh}:focus-visible{outline:2px solid}
  .fb{flex:1 1 0;min-height:0}@media (max-width:860px){.fb{flex:none;min-height:auto}}
  h1{text-wrap:balance}@media (prefers-reduced-motion:reduce){*{animation:none}}</style></head><body><h1>x</h1><img src="a.png" alt=""></body></html>`;
  const must = ['no-transition-all', 'no-layout-property-animation', 'no-linear-ui-easing', 'viewport-meta-missing', 'viewport-height-no-dynamic-unit', 'focus-outline-removed', 'flex-zero-basis-collapse-trap', 'no-gradient-text-slop', 'glass-requires-reduced-transparency', 'motion-requires-reduced-motion', 'tiny-text', 'img-alt-missing', 'html-lang-missing', 'no-responsive-breakpoint', 'remote-font-blocks-render'];
  const got = new Set(analyze('bad.html', bad).findings.map((f) => f.id));
  const missing = must.filter((id) => !got.has(id));
  const goodF = analyze('good.html', good).findings.filter((f) => f.severity !== 'INFO');
  // `border-top-color` must NOT trip the layout rule
  const falsePos = analyze('x.css', '.b{transition:border-top-color .2s,color .2s}').findings.some((f) => f.id === 'no-layout-property-animation');
  // the same class or style must be caught however a component spells it
  const spelled = ['<a className="transition-all"/>', '<a className={cn("p-2", on && "transition-all")}/>', "const b = cva('transition-all')", '<a className={`x ${y} transition-all`}/>', "<a style={{ transition: 'all .3s' }}/>", 'const A = styled.div`transition: all .3s;`'];
  const unseen = spelled.filter((t) => !analyze('x.tsx', t).findings.some((f) => f.id === 'no-transition-all'));
  if (!analyze('x.tsx', '<a className={cn("transition-[width]")}/>').findings.some((f) => f.id === 'no-layout-property-animation')) unseen.push('transition-[width]');
  if (analyze('x.tsx', "<a style={{ transition: 'opacity .3s', width: 4 }}/>").findings.length) unseen.push('false positive on inline width');
  if (unseen.length) { console.error('slop-check self-test FAILED', { unseen }); process.exit(1); }
  if (missing.length || goodF.length || falsePos) { console.error('slop-check self-test FAILED', { missing, goodF: goodF.map((f) => f.id), falsePos }); process.exit(1); }
  console.log(`slop-check v${VERSION} self-test: OK (${RULES.length} rules; ${must.length} detected on bad fixture, 0 on good fixture, no false positive on border-top-color).`);
  process.exit(0);
}

/* ───────────── CLI ───────────── */
let files = [];
if (isHook && !targetArg) {
  if (flag('--stdin')) { try { const j = JSON.parse(fs.readFileSync(0, 'utf-8') || '{}'); if (j.stop_hook_active) process.exit(0); } catch {} }   // never loop the agent
  files = changedUiFiles(); if (!files.length) process.exit(0);
} else if (targetArg) { files = collectFiles(targetArg); }
else { console.error('Usage: node slop-check.mjs <file-or-dir> [--dna] [--json] [--strict] | --hook [--stdin] | --self-test'); process.exit(1); }
if (!files.length) { console.error('No UI files (html/css/jsx/tsx/vue/svelte/astro) found at: ' + targetArg); process.exit(1); }

const all = []; let combinedCss = '';
for (const file of files) { if (SCRIPT_EXT.test(file)) continue; const { findings, css } = analyze(file, fs.readFileSync(file, 'utf-8')); all.push(...findings); combinedCss += css + '\n'; }
// Taste Gate (v5.6): every full HTML page you deliver needs a current, passing critique.mjs stamp + art-director review.
// No flag or env var skips it. Only the skill's own calibration specimens (assets/) are exempt.
const SKILL_ASSETS = path.resolve(HERE, '..', 'assets') + path.sep;
const { gateFailure, sourceGateFailure, readStamps } = await import('./critique.mjs');
const TASTE_CMD = (file) => 'Run node <skill-root>/scripts/critique.mjs ' + file + (FRAMEWORK_EXT.test(file) ? ' --url http://localhost:<port>/<route>' : '') + ', fix every failing FLOOR, write the art-director review, re-run until PASS.';
// Components are gated once a style was chosen for the project: that marks a design task, not a small edit in an existing app.
const choice = (() => { try { return JSON.parse(fs.readFileSync(path.resolve(process.env.TASTE_CHOICE_DIR || 'taste-choice', 'choice.json'), 'utf-8')); } catch { return null; } })();
let assigned;
try { assigned = choice ? routeAssignments() : new Map(); }
catch (e) { console.error('Invalid taste-choice/routes.json: ' + e.message); process.exit(isHook ? 2 : 1); }
const measured = choice ? readStamps() : [];
const sourceCache = new Map();
const components = new Set();
if (choice) for (const f of files) {
  if (/\.(test|spec|stories)\.\w+$/i.test(f)) continue;
  if (FRAMEWORK_EXT.test(f) || assigned.has(path.resolve(f))) components.add(path.resolve(f));
  // A pure JS, TS or stylesheet change must also wake the hook, even when
  // there is no modified JSX. Do not demand a preview of a stand-alone script.
  if (SCRIPT_EXT.test(f) || /\.s?css$/i.test(f)) {
    const root = projectRoot(f);
    for (const st of measured) if (st.sources?.root === root && fs.existsSync(st.file)) components.add(st.file);
  }
}
{
  const byReason = new Map();
  for (const f of components) { const why = sourceGateFailure(f, measured, assigned, sourceCache); if (why) { const key = why.replace(f, ''); byReason.set(key, [...(byReason.get(key) || []), f]); } }
  for (const [why, fs_] of byReason) all.push({ file: fs_[0], line: 1, tier: 'FLOOR', severity: 'ERROR', id: 'taste-gate-unpassed', message: 'Taste Gate: ' + why.split(' — ')[0] + (fs_.length > 1 ? ` (and ${fs_.length - 1} more component file(s))` : '') + '. ' + TASTE_CMD('<the source file of the page>.tsx') });
}
for (const file of files) {
  if (!/\.html?$/i.test(file) || path.resolve(file).startsWith(SKILL_ASSETS)) continue;
  const txt = fs.readFileSync(file, 'utf-8'); if (!/<html[\s>]/i.test(txt) || isAppShell(file)) continue;
  const why = gateFailure(file);
  if (why) all.push({ file, line: 1, tier: 'FLOOR', severity: 'ERROR', id: 'taste-gate-unpassed', message: 'Taste Gate: ' + why + '. ' + TASTE_CMD(file) });
}
const errors = all.filter((f) => f.severity === 'ERROR').length, warns = all.filter((f) => f.severity === 'WARN').length, infos = all.length - errors - warns;
const pts = score(all);

if (isHook) {
  if (errors > 0) {
    process.stderr.write(`[taste-engine] Finish Gate: ${errors} FLOOR error(s) must be fixed before you stop:\n` + all.filter((f) => f.severity === 'ERROR').map((f) => `  - ${f.file}:${f.line} (${f.id}) ${f.message}`).join('\n') + '\nThen run: node <skill-root>/scripts/qa.mjs <page> and LOOK at the screenshots.\n');
    process.exit(2);
  }
  // Preview Gate: every finished full-page HTML must have a passing real-browser QA stamp for BOTH phone and desktop widths.
  const pages = files.filter((f) => /\.html?$/i.test(f) && !/(^|[\\/])(assets|demo|taste-qa|node_modules|references)[\\/]/.test(f) && /<html[\s>]/i.test(fs.readFileSync(f, 'utf-8')) && !isAppShell(f));
  if ((pages.length || components.size) && !process.env.TASTE_SKIP_PREVIEW_GATE) {
    let stamps = {}; try { stamps = JSON.parse(fs.readFileSync(path.resolve('taste-qa/qa-stamp.json'), 'utf-8')); } catch {}
    const { hash, readProof, previewFailure } = await import('./qa-contract.mjs'); const bad = [];
    for (const f of pages) {
      const st = stamps[path.resolve(f)]; const sha = hash(fs.readFileSync(f));
      const adjacent = path.resolve(f) + '.taste-proof.json';
      try {
        const proofFile = fs.existsSync(adjacent) ? adjacent : st?.proof?.file;
        const proofSha = proofFile ? readProof(proofFile).sha : undefined;
        const reason = previewFailure(st, sha, proofSha);
        if (reason) bad.push(f + ': ' + reason);
      } catch (e) { bad.push(f + ': invalid interaction proof: ' + e.message); }
    }
    // `looks` = [what to name in the message, the HTML to compare]; a component project is compared by its rendered DOM
    const looks = pages.map((f) => [f, f]);
    if (components.size) {
      const why = new Set(), done = new Set();
      for (const f of components) {
        const preview = coveringStamp(f, Object.values(stamps), assigned, sourceCache);
        const critique = coveringStamp(f, measured, assigned, sourceCache);
        const hint = ' — qa.mjs <page source> --url http://localhost:<port>/<route>';
        if (preview.why || critique.why) { why.add(f + ': ' + (preview.why || critique.why) + hint); continue; }
        const same = (a, b) => a.file === b.file && a.url === b.url;
        if (preview.stamps.length !== critique.stamps.length || !critique.stamps.every(a => preview.stamps.some(b => same(a,b)))) {
          why.add(f + ': QA and critique must cover the same entry and URL' + hint);
          continue;
        }
        for (const st of preview.stamps) {
          const proofFile = [st.file + '.taste-proof.json', st.proof?.file].find(p => p && fs.existsSync(p));
          try {
            const reason = previewFailure(st, hash(fs.readFileSync(st.file)), proofFile ? readProof(proofFile).sha : undefined);
            if (reason) why.add(st.url + ': ' + reason + hint);
          } catch (e) { why.add(st.url + ': invalid interaction proof: ' + e.message); }
        }
        for (const st of critique.stamps) if (!done.has(st.rendered)) { done.add(st.rendered); looks.push([st.url, st.rendered]); }
      }
      bad.push(...[...why].slice(0, 3));
    }
    const check = (script, ...a) => {
      try { execFileSync(process.execPath, [path.join(HERE, script), ...a], { stdio: ['ignore', 'pipe', 'pipe'] }); return null; }
      catch (e) { return { status: e.status, out: String(e.stdout || '').trim(), err: String(e.stderr || '').trim() }; }
    };
    for (const [name, f] of looks) {
      const r = check('diverge.mjs', f, '--quiet');
      if (r) bad.push(r.status === 3 ? `${name}: DERIVATIVE of a specimen (re-skin). ${r.out.split('\n')[0]} — start over from a one-line concept; see references/15-originality.md` : `${name}: diverge.mjs could not run: ${r.err.split('\n').at(-1)}`);
    }
    if (!process.env.TASTE_SKIP_CHOICE_GATE) {
      const HELP = 'node <skill-root>/scripts/choose.mjs --catalog  → then --pick <id> --confidence high --why "…"  OR  (not sure) build fresh sketches + --sketch … + user --confirm';
      if (!choice) bad.push('no style choice recorded — YOU choose the style, and if unsure you must show the user fresh candidate sketches first: ' + HELP);
      else if (choice.confidence === 'low' && !['user', 'unattended'].includes(choice.confirmed_by)) bad.push('style was not confirmed by the user after the candidate sketches');
      else for (const [name, f] of looks) {
        const r = check('style-check.mjs', f, '--style', choice.style);
        if (r) bad.push(r.status === 1 && /NOT applied/.test(r.err) ? `${name}: does not apply the chosen style "${choice.style}" (${r.err.split('\n').at(-1)})` : `${name}: style-check.mjs could not run: ${r.err.split('\n').at(-1)}`);
      }
    }
    if (bad.length) { process.stderr.write('[taste-engine] Preview Gate — finish by previewing in a real browser on phone + desktop:\n  node <skill-root>/scripts/qa.mjs <page.html> --viewports 360x800,390x844,768x1024,1440x900\n  then open taste-qa/*.png, fix anything ugly or overlapping, re-run until 0 errors.\n  then: node <skill-root>/scripts/critique.mjs <page.html> (Taste Gate) + write <page>.taste-review.md, re-run until PASS.\n' + bad.map((b) => '  - ' + b).join('\n') + '\n'); process.exit(2); }
  }
  // Taste Gate: measured art direction + written review, stamped by critique.mjs against the page's hash.
  // Deliberately outside the preview-gate env switches: there is no way to skip it.
  const tastePages = files.filter((f) => /\.html?$/i.test(f) && !/(^|[\\/])(assets|demo|taste-qa|node_modules|references)[\\/]/.test(f) && /<html[\s>]/i.test(fs.readFileSync(f, 'utf-8')) && !isAppShell(f));
  if (tastePages.length) {
    const failing = tastePages.map((f) => [f, gateFailure(f)]).filter(([, w]) => w);
    if (failing.length) { process.stderr.write('[taste-engine] TASTE GATE — a page may not be delivered until critique.mjs passes AND the art-director review is written:\n' + failing.map(([f, w]) => `  - ${f}: ${w}`).join('\n') + '\n  node <skill-root>/scripts/critique.mjs <page.html>   (hard floors: ai-default-combo, no-set-piece, flat-type-scale, too-many-families, reduced-motion-missing, missing-glyphs, template-page, no-unreasonable-move)\n  node <skill-root>/scripts/critique.mjs <page.html> --review-template   then fill it after LOOKING at the screenshots\n'); process.exit(2); }
  }
  process.exit(0);
}

if (asJson) {
  console.log(JSON.stringify({ version: VERSION, score: pts, errors, warnings: warns, info: infos, files: files.length, findings: all, dna: showDna ? designDna(combinedCss) : undefined }, null, 2));
} else {
  console.log(`\nTaste Engine v${VERSION} 3-Tier Audit — Score: ${pts}/100 (FLOOR: ${errors} | REFLEX: ${warns} | FINISH: ${infos} across ${files.length} file(s))\n`);
  for (const f of all) { console.log(`  [${f.tier}/${f.severity}] ${f.file}:${f.line} (${f.id})${f.detail ? ' → ' + f.detail : ''}`); console.log(`    -> ${f.message}`); }
  if (!all.length) console.log('  Clean pass: zero FLOOR errors, zero REFLEX tells, zero FINISH defects.');
  console.log('\n  Static checks cannot see layout. Next: node scripts/qa.mjs <page>  (real browser, 390px + 1440px).');
  if (showDna) {
    const d = designDna(combinedCss);
    console.log('\nDesign DNA Snapshot:');
    console.log(`  CSS Custom Properties : ${d.cssVarCount}`);
    console.log(`  Unique Hex Colors     : ${d.hexCount} (${d.sampleHexes.join(', ')})`);
    console.log(`  Border Radii Scale    : ${d.radiiCount} (${d.sampleRadii.join(' | ')})`);
    console.log(`  Typography Stacks     : ${d.fonts.length}`);
  }
}
process.exit(errors > 0 || (strict && warns > 0) ? 1 : 0);
