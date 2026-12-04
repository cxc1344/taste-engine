#!/usr/bin/env node
/**
 * Taste Engine v5 — Real-Browser Visual QA Gate (`qa.mjs`)
 *
 * Opens a page in real Chromium at several viewports, walks the WHOLE page (vertical scroll, or
 * ArrowRight for horizontal "film" pages), and reports what a static linter cannot see:
 *   ERROR  horizontal overflow · text-on-text overlap · JS exceptions · broken <img> · missing viewport meta
 *   WARN   clipped text · console errors · failed non-font requests · infinite animation under reduced-motion
 *   INFO   tap targets < 32px (mobile) · blocked font CDN requests
 *
 * Usage:
 *   node qa.mjs <file.html | http(s)://url> [--out ./taste-qa] [--viewports 390x844,1440x900]
 *                [--wait 1600] [--steps 14] [--press ArrowRight] [--json] [--no-shots]
 *   node qa.mjs --check          # verifies Playwright + Chromium are available
 *
 * Opt a deliberate overlap out with `data-qa-ignore` on the element (or any ancestor).
 * Needs `playwright` (or `playwright-core`) resolvable from Node; no other dependencies.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';

const argv = process.argv.slice(2);
const VALUE_FLAGS = new Set(['--out', '--viewports', '--wait', '--steps', '--press']);
const opts = {}; let target = null;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) { if (VALUE_FLAGS.has(a)) opts[a] = argv[++i]; else opts[a] = true; }
  else if (!target) target = a;
}

function loadPlaywright() {
  const req = createRequire(import.meta.url);
  for (const m of ['playwright', 'playwright-core']) { try { return req(m); } catch {} }
  try {
    const g = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    for (const m of ['playwright', 'playwright-core']) { try { return req(path.join(g, m)); } catch {} }
  } catch {}
  return null;
}

async function launch(pw) {
  try { return await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); }
  catch { return await pw.chromium.launch(); }
}

if (opts['--check']) {
  const pw = loadPlaywright();
  if (!pw) { console.error('qa.mjs: Playwright not found. Install with `npm i -D playwright && npx playwright install chromium`.'); process.exit(1); }
  try { const b = await launch(pw); const v = b.version(); await b.close(); console.log(`Taste QA: OK (Chromium ${v}).`); process.exit(0); }
  catch (e) { console.error('qa.mjs: Playwright found but Chromium failed to launch: ' + e.message.split('\n')[0] + '\n  Run `npx playwright install chromium`.'); process.exit(1); }
}

if (!target) { console.error('Usage: node qa.mjs <file.html|url> [--viewports 390x844,1440x900] [--out dir] [--json]'); process.exit(1); }

const url = /^https?:\/\//i.test(target) || target.startsWith('file://') ? target : pathToFileURL(path.resolve(target)).href;
if (url.startsWith('file://') && !fs.existsSync(new URL(url))) { console.error('File not found: ' + target); process.exit(1); }
const viewports = (opts['--viewports'] || '390x844,1440x900').split(',').map((s) => { const [w, h] = s.trim().toLowerCase().split('x').map(Number); return { w, h }; }).filter((v) => v.w > 0 && v.h > 0);
const outDir = path.resolve(opts['--out'] || './taste-qa');
const settle = Number(opts['--wait'] || 1600);
const maxSteps = Number(opts['--steps'] || 14);
const pressKey = opts['--press'] || 'ArrowRight';
const shots = !opts['--no-shots'];
if (shots) fs.mkdirSync(outDir, { recursive: true });

const pw = loadPlaywright();
if (!pw) { console.error('qa.mjs: Playwright not found. Install with `npm i -D playwright && npx playwright install chromium`.'); process.exit(2); }

/* ───────────── in-page analysis (self-contained: serialised into the page) ───────────── */
function analyzeInPage({ mobile }) {
  const vw = innerWidth, vh = innerHeight;
  const res = { overflow: null, overlaps: [], clipped: [], tiny: [], brokenImgs: [], meta: !!document.querySelector('meta[name=viewport]') };
  const desc = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; else if (el.classList && el.classList.length) s += '.' + [...el.classList].slice(0, 2).join('.'); return s; };
  const skip = (el) => !!el.closest('[data-qa-ignore],[aria-hidden="true"],script,style,noscript,canvas,defs,symbol');
  const shown = (el) => { for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false; } return true; };

  // 1 ─ horizontal overflow
  const sw = document.documentElement.scrollWidth;
  if (sw > vw + 1) {
    const bad = [];
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect(); if (r.width === 0 || r.right <= vw + 1) continue;
      if (!shown(el)) continue;
      let clipped = false;
      for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (/(hidden|clip|auto|scroll)/.test(cs.overflowX) && p.getBoundingClientRect().right <= vw + 1) { clipped = true; break; }
      }
      if (!clipped) bad.push({ el: desc(el), right: Math.round(r.right) });
    }
    bad.sort((a, b) => b.right - a.right);
    res.overflow = { scrollWidth: sw, innerWidth: vw, culprits: bad.slice(0, 5) };
  }

  // 2 ─ text-on-text overlap (visible, hit-tested)
  // Walk the paint stack top→down at the text's centre: reaching the element itself = visible; meeting an
  // opaque box / image / canvas first = covered. Transparent wrappers (and other text) do not hide it.
  const opaque = (e) => {
    if (/^(IMG|VIDEO|CANVAS)$/.test(e.tagName)) return true;
    const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none') return true;
    if ((cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== 'none')) return true;   // frosted glass blurs what is behind it
    const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/); if (!m) return false;
    const p = m[1].split(/[ ,\/]+/).filter(Boolean); const a = p.length > 3 ? parseFloat(p[3]) : 1; return a >= 0.6;
  };
  const reachable = (el, x, y) => {
    for (const e of document.elementsFromPoint(x, y)) {
      if (e === el || el.contains(e)) return true;
      if (e === document.documentElement || e === document.body) return false;
      if (!e.contains(el) && opaque(e)) return false;     // an ancestor's own background sits BEHIND its text, so it never covers it
    }
    return false;
  };
  const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(st);
  const items = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) {
    const t = n.nodeValue.trim(); if (!t) continue;
    const el = n.parentElement; if (!el || skip(el) || !shown(el)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    for (const rc of rg.getClientRects()) {
      if (rc.width < 3 || rc.height < 3) continue;
      const pad = rc.height * 0.18;                       // glyph core, so tight display leading is not a false positive
      let x1 = Math.max(0, rc.left), x2 = Math.min(vw, rc.right), y1 = Math.max(0, rc.top + pad), y2 = Math.min(vh, rc.bottom - pad);
      for (let p = el; p && p !== document.documentElement; p = p.parentElement) {   // text hidden by an ancestor's overflow clip is not visible
        const pc = getComputedStyle(p);
        if (pc.overflowX !== 'visible' || pc.overflowY !== 'visible') { const pr = p.getBoundingClientRect(); x1 = Math.max(x1, pr.left); x2 = Math.min(x2, pr.right); y1 = Math.max(y1, pr.top); y2 = Math.min(y2, pr.bottom); }
      }
      if (x2 - x1 < 3 || y2 - y1 < 3) continue;
      if (!reachable(el, (x1 + x2) / 2, (y1 + y2) / 2)) continue;        // covered by an opaque layer / clipped away → not visible
      items.push({ el, t: t.slice(0, 22), x1, y1, x2, y2 });
    }
  }
  st.remove();
  const seen = new Set();
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j]; if (a.el === b.el) continue;
    const ox = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1), oy = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
    if (ox <= 2 || oy <= 2) continue;
    const area = ox * oy, minA = Math.min((a.x2 - a.x1) * (a.y2 - a.y1), (b.x2 - b.x1) * (b.y2 - b.y1));
    if (area < Math.max(30, minA * 0.25)) continue;
    const key = desc(a.el) + '|' + desc(b.el) + '|' + a.t + '|' + b.t; if (seen.has(key)) continue; seen.add(key);
    res.overlaps.push({ a: `${desc(a.el)} “${a.t}”`, b: `${desc(b.el)} “${b.t}”`, at: [Math.round(Math.max(a.x1, b.x1)), Math.round(Math.max(a.y1, b.y1))] });
    if (res.overlaps.length >= 8) break;
  }

  // 3 ─ clipped text
  for (const el of document.body.querySelectorAll('*')) {
    if (res.clipped.length >= 6) break;
    if (skip(el) || !shown(el)) continue;
    const cs = getComputedStyle(el);
    if (!/(hidden|clip)/.test(cs.overflowX) || cs.textOverflow === 'ellipsis') continue;   // overflow:auto/scroll is deliberate scrolling, not clipping
    if (el.scrollWidth > el.clientWidth + 2 && [...el.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim())) {
      const r = el.getBoundingClientRect(); if (r.right < 0 || r.left > vw || r.bottom < 0 || r.top > vh) continue;
      res.clipped.push({ el: desc(el), text: el.textContent.trim().slice(0, 28) });
    }
  }

  // 4 ─ tap targets (mobile)
  if (mobile) {
    for (const el of document.querySelectorAll('button,a[href],[role=button],input,select,textarea,summary')) {
      if (res.tiny.length >= 6) break;
      if (skip(el) || !shown(el)) continue;
      const cs = getComputedStyle(el); if (cs.display === 'inline') continue;
      const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
      if (r.width < 32 || r.height < 32) res.tiny.push({ el: desc(el), size: `${Math.round(r.width)}×${Math.round(r.height)}` });
    }
  }

  // 5 ─ broken images
  for (const im of document.images) if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) res.brokenImgs.push(im.getAttribute('src').slice(0, 60));
  return res;
}

/* ───────────── run ───────────── */
const findings = []; const seenKey = new Set(); const files = [];
const add = (f) => { const k = `${f.severity}|${f.id}|${f.detail}`; if (seenKey.has(k)) return; seenKey.add(k); findings.push(f); };
const FONT_HOST = /fonts\.(googleapis|gstatic)\.com|use\.typekit|fonts\.bunny|cdn\.jsdelivr.*font/i;
const browser = await launch(pw);

for (const vp of viewports) {
  const mobile = vp.w <= 480;
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage(); const tag = `${vp.w}×${vp.h}`;
  page.on('pageerror', (e) => add({ severity: 'ERROR', id: 'js-exception', vp: tag, detail: e.message.split('\n')[0] }));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) add({ severity: 'WARN', id: 'console-error', vp: tag, detail: m.text().slice(0, 140) }); });
  page.on('requestfailed', (r) => add(FONT_HOST.test(r.url()) ? { severity: 'INFO', id: 'font-cdn-blocked', vp: tag, detail: new URL(r.url()).host } : { severity: 'WARN', id: 'request-failed', vp: tag, detail: r.url().slice(0, 100) }));
  try { await page.goto(url, { waitUntil: 'load', timeout: 30000 }); } catch (e) { add({ severity: 'ERROR', id: 'load-failed', vp: tag, detail: e.message.split('\n')[0] }); await ctx.close(); continue; }
  await page.evaluate(() => Promise.race([document.fonts && document.fonts.ready, new Promise((r) => setTimeout(r, 3000))])).catch(() => {});
  await page.waitForTimeout(settle);

  const metrics = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, vh: innerHeight, ov: getComputedStyle(document.documentElement).overflow + ' ' + getComputedStyle(document.body).overflow }));
  const vertical = metrics.sh > metrics.vh * 1.2;
  const film = !vertical && /hidden/.test(metrics.ov);

  const checkpoint = async (label) => {
    const r = await page.evaluate(analyzeInPage, { mobile });
    if (!r.meta) add({ severity: 'ERROR', id: 'viewport-meta-missing', vp: tag, detail: 'No <meta name="viewport"> — mobile browsers will render a zoomed-out desktop page.' });
    if (r.overflow) add({ severity: 'ERROR', id: 'horizontal-overflow', vp: tag, detail: `scrollWidth ${r.overflow.scrollWidth} > ${r.overflow.innerWidth}; culprits: ${r.overflow.culprits.map((c) => `${c.el}→${c.right}px`).join(', ')}` });
    for (const o of r.overlaps) add({ severity: 'ERROR', id: 'text-overlap', vp: tag, detail: `${o.a}  ⟷  ${o.b}  @ (${o.at.join(',')}) [${label}]` });
    for (const c of r.clipped) add({ severity: 'WARN', id: 'clipped-text', vp: tag, detail: `${c.el} “${c.text}”` });
    for (const t of r.tiny) add({ severity: 'INFO', id: 'small-tap-target', vp: tag, detail: `${t.el} ${t.size}` });
    for (const s of r.brokenImgs) add({ severity: 'ERROR', id: 'broken-image', vp: tag, detail: s });
  };
  const snap = async (name) => { if (!shots) return null; const f = path.join(outDir, `${vp.w}x${vp.h}-${name}.png`); const buf = await page.screenshot({ path: f }); files.push(f); return buf; };

  if (vertical) {
    const stepPx = Math.round(metrics.vh * 0.85); let i = 0;
    for (let y = 0; y < metrics.sh - metrics.vh + stepPx && i < maxSteps; y += stepPx, i++) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(i === 0 ? 100 : 900);
      await checkpoint(`scroll ${y}px`); await snap(String(i).padStart(2, '0'));
    }
  } else if (film) {
    let prev = null;
    await checkpoint('frame 0'); prev = await snap('00');
    for (let i = 1; i <= maxSteps; i++) {
      await page.keyboard.press(pressKey); await page.waitForTimeout(1500);
      await checkpoint(`${pressKey} ×${i}`); const buf = await snap(String(i).padStart(2, '0'));
      if (buf && prev && Buffer.compare(buf, prev) === 0) break; prev = buf;
    }
  } else { await checkpoint('single screen'); await snap('00'); }
  await ctx.close();
}

// reduced-motion parity (first viewport only)
{
  const vp = viewports[0]; const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 }); await page.waitForTimeout(settle);
    const loops = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity).map((a) => (a.animationName || a.constructor.name)));
    if (loops.length) add({ severity: 'WARN', id: 'reduced-motion-ignored', vp: 'reduce', detail: `${loops.length} infinite animation(s) still running: ${[...new Set(loops)].slice(0, 4).join(', ')}` });
  } catch {}
  await ctx.close();
}
await browser.close();

/* ───────────── report ───────────── */
const order = { ERROR: 0, WARN: 1, INFO: 2 };
findings.sort((a, b) => order[a.severity] - order[b.severity]);
const errors = findings.filter((f) => f.severity === 'ERROR').length, warns = findings.filter((f) => f.severity === 'WARN').length;
if (opts['--json']) {
  console.log(JSON.stringify({ url, viewports: viewports.map((v) => `${v.w}x${v.h}`), errors, warnings: warns, findings, screenshots: files }, null, 2));
} else {
  console.log(`\nTaste QA — ${viewports.map((v) => `${v.w}×${v.h}`).join(' · ')} — ${files.length} screenshot(s)${shots ? ' → ' + outDir : ''}`);
  console.log(`  ${errors} error(s) · ${warns} warning(s) · ${findings.length - errors - warns} info\n`);
  for (const f of findings) console.log(`  [${f.severity}] ${f.vp.padEnd(9)} ${f.id}: ${f.detail}`);
  if (!findings.length) console.log('  Clean pass: no overflow, no overlap, no console errors.');
  if (files.length) console.log('\n  LOOK at the screenshots before reporting done — this gate finds geometry bugs, not ugliness.');
}
process.exit(errors > 0 ? 1 : 0);
