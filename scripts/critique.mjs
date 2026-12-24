#!/usr/bin/env node
/**
 * Taste Engine v5.7 — Taste Gate (`critique.mjs`)
 *
 * Renders a page in real Chromium at 390×844 and 1440×900 and MEASURES art direction instead of asking for it.
 * A page passes only when ALL of these hold:
 *   1. no HARD FLOOR is hit (they fail regardless of score) —
 *        ai-default-combo      ≥3 AI-default tells together (default font, purple-blue gradient, rounded card row,
 *                              centred hero, equal 3/4-col feature grid, emoji icons, stock copy)
 *        no-set-piece          the largest visual element covers <12% of the first desktop screen and <20% anywhere
 *        flat-type-scale       largest text / body text < 2.5×
 *        too-many-families     >2 type families (CJK script companions excepted) without
 *                              <meta name="taste-fonts" content="<reason>">; >4 is never allowed
 *        reduced-motion-missing  motion that keeps running (CSS loops or requestAnimationFrame) under reduced motion,
 *                              or motion with no reduced-motion handling at all
 *        missing-glyphs        CJK characters none of the page's bundled families can draw (tofu)
 *        template-page         template-ness score > 40 (nav bar + centred hero + CTA pair + card grid + logo strip +
 *                              testimonial + footer columns + equal sections + all-rectangular + plain scroll + stock copy)
 *        no-unreasonable-move  none of: non-rectangular/diagonal composition, content inside the set piece,
 *                              unconventional reading order, a 8×+ scale break, the subject's mechanism as the interface
 *   2. the craft score (0–100: type contrast, size count, families, palette, text contrast, density, alignment,
 *      set-piece share, AI tells, boldness) ≥ threshold (default 72, TASTE_CRITIQUE_MIN to raise; never lower than 72)
 *   3. an art-director review `<page>.taste-review.md` exists, is filled, cites this run's screenshots and answers
 *      "Subject swap" with a specific counterexample.  `--review-template` writes the skeleton.
 *
 * On pass it stamps taste-qa/critique.json {sha of page, sha of review}. slop-check (CLI and Stop hook) refuses any
 * page whose stamp is missing, failing or stale. There is no skip flag.
 * Iteration cap: 4 failing runs in a row on one page → exit 4 (stop and report). A run where only the review is missing does
 * not count, and a pass resets the count. Two failures on a forged world trigger advice without replacing the chosen world.
 *
 *   node critique.mjs <page.html> [--json] [--out taste-qa] [--threshold 80]
 *   node critique.mjs <page.html> --review-template      write <page>.taste-review.md to fill in
 *   node critique.mjs src/app/page.tsx --url http://localhost:3000/     framework page: measure the running dev server; the stamp
 *                                                        covers this entry and route; package source changes invalidate it
 *   node critique.mjs --calibrate a.html b.html …         score several pages, no stamp, no review needed
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ensure, launchChromium } from './ensure-browser.mjs';
import { missingFor, isCJK } from './glyphs.mjs';
import { study } from './lens.mjs';
import { FRAMEWORK_EXT, parseUrl, sourceState, sourceText, targetName, coveringStamp, routeKey } from './targets.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f, d = null) => { const i = argv.indexOf(f); return i > -1 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const VALUE = new Set(['--out', '--threshold', '--url']);
const targets = argv.filter((a, i) => !a.startsWith('--') && !VALUE.has(argv[i - 1]));
export const FLOOR_MIN = 72;
const threshold = Math.max(FLOOR_MIN, Number(val('--threshold', process.env.TASTE_CRITIQUE_MIN || FLOOR_MIN)));
const outDir = path.resolve(val('--out', 'taste-qa'));
let pageUrl = null;
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
export const reviewPath = (page, url = null) => path.resolve(page) + (url ? '.' + targetName(page, url) : '') + '.taste-review.md';
export const REVIEW_SECTIONS = ['Squint test', 'Hierarchy', 'Signature moment', 'Detail at 2x', 'Unreasonable decision', 'Subject swap', 'Iterations'];

/* ───────── review file ───────── */
export function reviewTemplate(page, url = null) {
  const b = targetName(page, url);
  return `# Art-director review — ${path.basename(page)}\n\nOpen taste-qa/study-${b}.png (lower row first), then open the screenshots (taste-qa/critique-${b}-390x844.png, taste-qa/critique-${b}-1440x900.png, taste-qa/critique-${b}-detail@2x.png) and answer each section in your own words. Replace every TODO. Cite at least one screenshot file name.\n\n` +
    REVIEW_SECTIONS.map((s) => `## ${s}\n${{
      'Squint test': 'TODO — at 25% zoom, what is seen first, second, third? Is the first thing the subject’s set piece?',
      Hierarchy: 'TODO — name the headline, the strongest evidence and the first action; is the reading order intentional on phone too?',
      'Signature moment': 'TODO — the one thing someone would screenshot, and why it only belongs to this subject.',
      'Detail at 2x': 'TODO — inspect the 2x crop: edges, hatching/texture, glyphs, hairlines; what did you fix?',
      'Unreasonable decision': 'TODO — the structural decision a cautious template would never make (diagonal/non-rect, content inside the set piece, odd reading order, 8×+ scale break, mechanism as interface).',
      'Subject swap': 'TODO — name an unrelated subject and the exact relationship that would break if you substituted it. Revise interchangeable work.',
      Iterations: 'TODO — weakest viewport, competing layout, what you removed or moved, and what improved or got worse in the next screenshot.',
    }[s]}\n`).join('\n');
}
/** Repeated characters or a couple of repeated words. A cheap filter, not proof that anybody looked. */
function isFiller(body) {
  const cjk = new Set(body.match(/[\u3400-\u9fff]/g) || []).size;
  const words = new Set((body.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((w) => !/[\u3400-\u9fff]/.test(w))).size;
  return cjk + words < 8;
}
export function checkReview(page, shotNames, url = null) {
  const f = reviewPath(page, url);
  if (!fs.existsSync(f)) return { ok: false, why: 'no art-director review — run: node critique.mjs ' + page + (url ? ' --url ' + url : '') + ' --review-template, then fill it in after looking at the screenshots' };
  const t = fs.readFileSync(f, 'utf-8');
  if (/\bTODO\b|___/.test(t)) return { ok: false, why: 'review still contains TODO placeholders', file: f };
  const parts = {};
  const chunks = t.split(/^##\s+/m).slice(1);
  for (const c of chunks) { const nl = c.indexOf('\n'); parts[c.slice(0, nl).trim().toLowerCase()] = c.slice(nl + 1).replace(/<!--[\s\S]*?-->/g, '').trim(); }
  for (const s of REVIEW_SECTIONS) {
    const body = parts[s.toLowerCase()];
    if (!body) return { ok: false, why: `review section missing: "## ${s}"`, file: f };
    const units = body.replace(/[\u3400-\u9fff]/g, 'xx').replace(/\s+/g, ' ').length;
    if (units < 40) return { ok: false, why: `review section "${s}" is too thin (${units} < 40 characters) — write what you actually saw`, file: f };
    if (isFiller(body)) return { ok: false, why: `review section "${s}" is filler, not an observation — write what you actually saw`, file: f };
  }
  const bodies = REVIEW_SECTIONS.map((s) => parts[s.toLowerCase()].replace(/\s+/g, ' ').toLowerCase());
  if (new Set(bodies).size !== bodies.length) return { ok: false, why: 'two review sections have the same text — answer each question separately', file: f };
  if (!shotNames.some((n) => t.includes(n))) return { ok: false, why: 'review does not cite any screenshot from this run (' + shotNames.join(', ') + ') — open them and refer to them', file: f };
  return { ok: true, file: f, sha: sha(fs.readFileSync(f)) };
}

/* ───────── in-page measurement (serialised into the page) ───────── */
function measure({ shot }) {
  const vw = innerWidth, vh = innerHeight, area = vw * vh;
  const R = (e) => e.getBoundingClientRect();
  const shown = (el) => { for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; } return true; };
  const skip = (el) => !!el.closest('script,style,noscript,[aria-hidden="true"],template');
  // a decorative canvas is rightly aria-hidden: assistive tech skips it, the eye does not
  const unpainted = (el) => !!el.closest('script,style,noscript,template');
  const sy = scrollY;
  const pageRect = (r) => ({ x: r.left, y: r.top + sy, w: r.width, h: r.height });
  const inter = (r, a) => Math.max(0, Math.min(r.right, a.right) - Math.max(r.left, a.left)) * Math.max(0, Math.min(r.bottom, a.bottom) - Math.max(r.top, a.top));
  const view = { left: 0, top: 0, right: vw, bottom: vh };

  /* text runs */
  const runs = [], decor = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) {
    const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!t) continue;
    const el = n.parentElement; if (!el || unpainted(el) || !shown(el)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const cs = getComputedStyle(el);
    (skip(el) ? decor : runs).push({ el, t, len: [...t].length, size: parseFloat(cs.fontSize), fam: cs.fontFamily, weight: cs.fontWeight, color: cs.color, align: cs.textAlign, wm: cs.writingMode, r, first: r.top < vh && r.bottom > 0 });
  }
  const famOf = (f) => f.split(',')[0].trim().replace(/^["']|["']$/g, '');
  const CJK = /^(Noto (Sans|Serif) (SC|TC|JP|KR)|PingFang.*|Hiragino.*|Songti.*|STSong|Microsoft YaHei|Source Han.*)$/i;
  const totalChars = runs.reduce((a, b) => a + b.len, 0);

  /* body size = char-weighted mode among runs of real prose length */
  const hist = {}; for (const r of runs) { const k = Math.round(r.size); hist[k] = (hist[k] || 0) + r.len * (r.len >= 12 ? 3 : 1); }
  const bodySize = +Object.entries(hist).sort((a, b) => b[1] - a[1])[0]?.[0] || 16;
  const maxSize = Math.max(0, ...runs.filter((r) => r.len >= 1).map((r) => r.size));
  const sizes = [...new Set(runs.map((r) => Math.round(r.size)))].sort((a, b) => a - b);

  /* families (CJK script companions do not count as a separate voice when a Latin family is also present) */
  const famChars = {}; for (const r of runs) { const f = famOf(r.fam); famChars[f] = (famChars[f] || 0) + r.len; }
  const famList = Object.keys(famChars).filter((f) => famChars[f] >= 2);
  const latinFams = famList.filter((f) => !CJK.test(f));
  const voiceCount = latinFams.length ? latinFams.length : famList.length;
  const fontReason = document.querySelector('meta[name="taste-fonts"]')?.content?.trim() || '';

  /* glyph inventory per stack */
  const glyphs = {}; for (const r of runs) { const s = [...r.t].filter((c) => c.codePointAt(0) > 0x7f).join(''); if (s) glyphs[r.fam] = (glyphs[r.fam] || '') + s; }

  /* contrast */
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none' || /^(CANVAS|IMG|VIDEO|svg)$/i.test(e.tagName)) return null; const c = parse(cs.backgroundColor); if (c && c.a >= .6) return c; } const c = parse(getComputedStyle(document.documentElement).backgroundColor); return c && c.a > 0 ? c : { r: 255, g: 255, b: 255 }; };
  let lowChars = 0, judged = 0;
  for (const r of runs) { const fg = parse(r.color), bg = bgOf(r.el); if (!fg || !bg) continue; judged += r.len; const need = r.size >= 24 || (r.size >= 18.6 && +r.weight >= 700) ? 3 : 4.5; if (fg.a < .5 || ratio(fg, bg) < need) lowChars += r.len; }

  /* visual elements → set piece */
  const visuals = [];
  for (const el of document.body.querySelectorAll('canvas,svg,img,video,picture,[data-set-piece],*')) {
    if (unpainted(el) || !shown(el)) continue;
    const tag = el.tagName.toLowerCase();
    let kind = null;
    if (/^(canvas|svg|img|video|picture)$/.test(tag)) { if (tag === 'svg' && el.parentElement?.closest('svg')) continue; kind = tag; }
    else if (el.hasAttribute('data-set-piece')) kind = 'declared';
    else { const cs = getComputedStyle(el); if (/url\(/.test(cs.backgroundImage) || (cs.backgroundImage.includes('gradient') && el !== document.body && el.children.length < 40 && !/^(MAIN|BODY|HTML)$/.test(el.tagName) && R(el).width < vw * .98)) kind = 'painted'; }
    if (!kind) continue;
    if (el.closest('button,a') && kind !== 'declared') continue;
    const r = R(el); if (r.width < 24 || r.height < 24) continue;
    visuals.push({ el, kind, r, first: inter(r, view) / area, whole: (r.width * r.height) / area });
  }
  // giant type can be the set piece only when it is truly giant (≥12vh) or declared
  for (const r of [...runs, ...decor]) if (r.size >= vh * 0.12) visuals.push({ el: r.el, kind: 'giant-type', r: r.r, first: inter(r.r, view) / area, whole: (r.r.width * r.r.height) / area });
  // a set piece is often several layered canvases/SVGs/painted planes: merge overlapping visuals into clusters
  const clusters = [];
  for (const v of visuals.sort((a, b) => b.whole - a.whole)) {
    const c = clusters.find((k) => { const o = inter(v.r, k.r); return o > Math.min(v.r.width * v.r.height, k.r.width * k.r.height) * .35; });
    if (c) { const l = Math.min(c.r.left, v.r.left), t = Math.min(c.r.top, v.r.top), rr = Math.max(c.r.right, v.r.right), b = Math.max(c.r.bottom, v.r.bottom); c.r = { left: l, top: t, right: rr, bottom: b, width: rr - l, height: b - t }; c.n++; c.members.push(v.el); }
    else clusters.push({ ...v, r: { left: v.r.left, top: v.r.top, right: v.r.right, bottom: v.r.bottom, width: v.r.width, height: v.r.height }, n: 1, members: [v.el] });
  }
  for (const c of clusters) { const w = Math.min(c.r.width, vw); c.first = inter(c.r, view) / area; c.whole = (w * c.r.height) / area; }
  clusters.sort((a, b) => b.first - a.first || b.whole - a.whole);
  const sp = clusters[0] || null;
  const spWhole = Math.max(0, ...clusters.map((v) => Math.min(v.whole, 1.2)));
  const others = clusters.filter((v) => sp && v !== sp);
  const second = others[0] ? Math.max(others[0].whole, 0.0001) : 0.0001;
  if (sp) { for (const e of sp.members) e.setAttribute('data-critique-sp', '1'); sp.el.parentElement?.setAttribute('data-critique-sp', '1'); }

  /* AI tells */
  const tells = [];
  const DEFAULT_FONT = /^(Inter|Roboto|Arial|Helvetica( Neue)?|system-ui|-apple-system|BlinkMacSystemFont|Segoe UI|sans-serif|Open Sans|Poppins|Montserrat|Lato)$/i;
  const h1 = document.querySelector('h1');
  const bodyRun = runs.filter((r) => Math.round(r.size) === bodySize).sort((a, b) => b.len - a.len)[0];
  if ((bodyRun && DEFAULT_FONT.test(famOf(bodyRun.fam))) || (h1 && DEFAULT_FONT.test(famOf(getComputedStyle(h1).fontFamily)))) tells.push('default-font');
  const hue = ({ r, g, b }) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return { h: 0, s: 0 }; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return { h, s: d / (1 - Math.abs(mx + mn - 1) || 1) }; };
  let purple = false;
  for (const el of document.querySelectorAll('*')) {
    const bi = getComputedStyle(el).backgroundImage; if (!bi.includes('gradient')) continue;
    const r = R(el); const big = (r.width * r.height) / area > .08 || getComputedStyle(el).backgroundClip === 'text' || getComputedStyle(el).webkitBackgroundClip === 'text';
    if (!big) continue;
    const hs = [...bi.matchAll(/rgba?\([^)]+\)/g)].map((m) => parse(m[0])).filter(Boolean).map(hue).filter((x) => x.s > .35);
    if (hs.some((x) => x.h >= 245 && x.h <= 295) && hs.some((x) => (x.h >= 170 && x.h < 240) || (x.h > 295 && x.h <= 340))) { purple = true; break; }
  }
  if (purple) tells.push('purple-blue-gradient');
  // groups of equal-width siblings
  const rows = [];
  for (const p of document.body.querySelectorAll('*')) {
    const kids = [...p.children].filter((c) => shown(c) && !skip(c) && R(c).width > vw * .12 && R(c).height > 60);
    if (kids.length < 3 || kids.length > 6) continue;
    const top = R(kids[0]).top, w = R(kids[0]).width;
    if (kids.every((k) => Math.abs(R(k).top - top) < 6 && Math.abs(R(k).width - w) < 6)) rows.push({ p, kids });
  }
  const cardish = (k) => { const cs = getComputedStyle(k); return parseFloat(cs.borderTopLeftRadius) >= 10 && (cs.boxShadow !== 'none' || parse(cs.backgroundColor)?.a > .3 || parseFloat(cs.borderTopWidth) > 0); };
  const cardRow = rows.find((x) => x.kids.filter(cardish).length >= 3);
  if (cardRow) tells.push('rounded-card-row');
  const featureRow = rows.find((x) => x.kids.length >= 3 && x.kids.length <= 4 && x.kids.every((k) => k.querySelector('h2,h3,h4,strong,b') && (k.textContent || '').trim().length > 30));
  if (featureRow) tells.push('feature-grid-3-4');
  const hero = h1 || runs.slice().sort((a, b) => b.size - a.size)[0]?.el;
  let centred = false;
  if (hero) { const r = R(hero), cs = getComputedStyle(hero); centred = r.top < vh && cs.textAlign === 'center' && Math.abs((r.left + r.right) / 2 - vw / 2) < vw * .08 && r.width > vw * .3; }
  if (centred) tells.push('centred-hero');
  const text = runs.map((r) => r.t).join(' ');
  const emoji = (text.match(/\p{Extended_Pictographic}/gu) || []).filter((e) => !/[©®™↘↗→←↑↓↔]/.test(e));
  if (emoji.length >= 2) tells.push('emoji-icons');
  const STOCK = /\b(unlock|seamless(ly)?|empower|elevate your|next[- ]level|revolutioni[sz]e|all[- ]in[- ]one|cutting[- ]edge|game[- ]chang|get started( today)?|learn more|trusted by|join thousands|lorem ipsum|supercharge|world[- ]class|best[- ]in[- ]class|timeless (craft|elegance)|crafted with passion|discover the|experience the)\b|解锁|赋能|一站式|极致体验|开启.{0,8}之旅|立即体验|了解更多|匠心打造|品质之选|值得信赖|全新升级|尊享/gi;
  const stock = [...new Set((text.match(STOCK) || []).map((s) => s.toLowerCase()))];
  if (stock.length >= 2) tells.push('stock-copy');

  /* template-ness */
  const T = {};
  const navs = [...document.querySelectorAll('header,nav,[role=navigation]')].filter((e) => shown(e) && R(e).top < 90 && R(e).width >= vw * .9);
  T.topNav = navs.some((e) => e.querySelectorAll('a,button').length >= 3) ? 12 : 0;
  T.centredHero = centred ? 14 : 0;
  const btnish = [...document.querySelectorAll('a[href],button')].filter((b) => shown(b) && R(b).top < vh && R(b).width > 60 && R(b).height > 28 && (parse(getComputedStyle(b).backgroundColor)?.a > .3 || parseFloat(getComputedStyle(b).borderTopWidth) > 0));
  T.ctaPair = btnish.some((a) => btnish.some((b) => a !== b && Math.abs(R(a).top - R(b).top) < 8 && Math.abs(R(a).left - R(b).right) < 60 && a.parentElement === b.parentElement)) ? 10 : 0;
  T.cardGrid = (cardRow || featureRow) ? 14 : 0;
  const logoRow = [...document.querySelectorAll('*')].some((p) => { const k = [...p.children].filter((c) => /^(IMG|SVG)$/i.test(c.tagName) || (c.children.length === 1 && /^(IMG|SVG)$/i.test(c.children[0].tagName))); return k.length >= 4 && k.every((c) => R(c).width < 200 && Math.abs(R(c).top - R(k[0]).top) < 10); });
  T.logoStrip = logoRow ? 8 : 0;
  T.testimonial = (document.querySelector('blockquote') && /[“"][^”"]{20,}[”"]|—\s*\S+/.test(document.querySelector('blockquote').textContent)) || /testimonial|what (our )?(customers|clients) say|客户评价|用户评价|用户心声/i.test(text) ? 8 : 0;
  const foot = document.querySelector('footer');
  T.footerColumns = foot && [...foot.querySelectorAll('*')].some((p) => [...p.children].filter((c) => c.querySelectorAll('a').length >= 2).length >= 3) ? 8 : 0;
  const blocks = [...(document.querySelector('main') || document.body).children].filter((c) => shown(c) && R(c).height > 120);
  T.equalSections = blocks.length >= 3 && blocks.every((b) => R(b).width >= vw * .85 && Math.abs(R(b).width - R(blocks[0]).width) < 4) ? 8 : 0;
  // non-rectangular evidence
  const nonRect = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (unpainted(el) || !shown(el)) continue;
    const r = R(el); const a = (r.width * r.height) / area; if (a < .03) continue;
    const cs = getComputedStyle(el);
    if (cs.clipPath && cs.clipPath !== 'none' && !/^inset\(0(px)?\)$/.test(cs.clipPath)) nonRect.push('clip-path ' + el.tagName.toLowerCase());
    const tf = cs.transform; if (tf && tf !== 'none') { const m = tf.match(/matrix\(([^)]+)\)/); if (m) { const [aa, bb, cc, dd] = m[1].split(',').map(Number); const ang = Math.abs(Math.atan2(bb, aa) * 180 / Math.PI), skew = Math.abs(Math.atan2(cc, dd) * 180 / Math.PI + Math.atan2(bb, aa) * 180 / Math.PI); if ((ang > 1.5 && ang < 178.5) || skew > 1.5) nonRect.push('rotated ' + el.tagName.toLowerCase() + ' ' + Math.round(ang) + '°'); } }
    if (cs.rotate && cs.rotate !== 'none' && Math.abs(parseFloat(cs.rotate)) > 1.5) nonRect.push('rotate ' + el.tagName.toLowerCase());
    const rad = Math.max(...['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].map((k) => parseFloat(cs[k]) || 0));
    if (rad >= Math.min(r.width, r.height) * .3 && a > .04) nonRect.push('arched/round ' + el.tagName.toLowerCase());
    if (cs.maskImage && cs.maskImage !== 'none') nonRect.push('masked ' + el.tagName.toLowerCase());
    if (el.tagName.toLowerCase() === 'svg' && a > .05 && el.querySelector('path,polygon,circle,ellipse,polyline')) nonRect.push('svg shapes');
  }
  if (sp && /canvas|svg|declared|giant-type/.test(sp.kind) && sp.first > .15) nonRect.push('procedural ' + sp.kind + ' set piece');
  T.allRectangular = nonRect.length ? 0 : 10;
  const vertical = runs.filter((r) => /vertical/.test(r.wm) && r.len >= 4 && r.size >= 15);
  const hScroll = [...document.querySelectorAll('*')].filter((e) => { const cs = getComputedStyle(e); return /(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 20 && (R(e).width * R(e).height) / area > .2; });
  const docH = /hidden/.test(getComputedStyle(document.documentElement).overflow + getComputedStyle(document.body).overflow) && document.documentElement.scrollHeight <= vh + 4;
  const ranges = document.querySelectorAll('input[type=range],[role=slider]').length;
  T.stockCopy = stock.length >= 3 ? 8 : stock.length * 3;

  /* unreasonable decisions (listeners are added from Node via CDP) */
  const inSp = sp ? runs.filter((r) => r.el !== sp.el && !r.el.contains(sp.el) && inter(r.r, sp.r) > r.r.width * r.r.height * .8).length : 0;
  const ctlInSp = sp ? [...document.querySelectorAll('button,input,select,a[href],[role=slider]')].filter((c) => shown(c) && inter(R(c), sp.r) > R(c).width * R(c).height * .8).length : 0;
  const svgText = sp && sp.kind === 'svg' ? sp.el.querySelectorAll('text').length : 0;
  const U = {};
  if (nonRect.length) U.nonRectangular = nonRect.slice(0, 3);
  if (inSp + svgText >= 3 || ctlInSp >= 1) U.contentInsideSetPiece = `${inSp + svgText} text run(s), ${ctlInSp} control(s) inside`;
  if (vertical.length || hScroll.length || docH || (h1 && /vertical/.test(getComputedStyle(h1).writingMode))) U.unconventionalReading = [vertical.length && 'vertical writing', hScroll.length && 'horizontal scroller', docH && 'single fixed stage'].filter(Boolean).join(', ') || 'vertical heading';
  const bigText = runs.filter((r) => r.len <= 40).sort((a, b) => b.size - a.size)[0];
  if (bigText && bigText.size >= bodySize * 8) U.scaleBreak = `${Math.round(bigText.size)}px vs ${bodySize}px body (${(bigText.size / bodySize).toFixed(1)}×)`;
  else if (sp && sp.whole >= .3 && sp.whole / second >= 10) U.scaleBreak = `set piece ${(sp.whole / second).toFixed(0)}× the next visual`;

  /* screenshot statistics: palette, density */
  const stats = new Promise((res) => {
    const img = new Image(); img.onload = () => {
      const W = 360, H = Math.round(img.height * W / img.width), c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data;
      const bins = new Map(); const L = new Float32Array(W * H);
      for (let i = 0, p = 0; i < d.length; i += 4, p++) { const k = (d[i] >> 5) << 6 | (d[i + 1] >> 5) << 3 | (d[i + 2] >> 5); bins.set(k, (bins.get(k) || 0) + 1); L[p] = (.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]) / 255; }
      const N = W * H, palette = [...bins.values()].filter((v) => v / N >= .025).length;
      let quiet = 0, blocks = 0; const B = 12;
      for (let y = 0; y + B <= H; y += B) for (let x = 0; x + B <= W; x += B) { let s = 0, s2 = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const v = L[(y + j) * W + x + i]; s += v; s2 += v * v; } const m = s / (B * B), sd = Math.sqrt(Math.max(0, s2 / (B * B) - m * m)); blocks++; if (sd < .035) quiet++; }
      res({ palette, quiet: quiet / blocks });
    }; img.onerror = () => res({ palette: 0, quiet: 0 }); img.src = 'data:image/png;base64,' + shot;
  });

  /* alignment: left edges shared by ≥2 other blocks */
  const edges = [];
  for (const r of runs) { if (!r.first || /vertical/.test(r.wm)) continue; const b = r.el.closest('p,h1,h2,h3,h4,li,figcaption,dt,dd,label,button,a,span,div') || r.el; edges.push(Math.round(R(b).left / 3)); }
  for (const v of clusters.slice(0, 8)) if (v.first > .01) edges.push(Math.round(v.r.left / 3));
  const counts = {}; for (const e of edges) for (const k of [e - 1, e, e + 1]) counts[k] = (counts[k] || 0) + 1;
  const aligned = edges.length ? edges.filter((e) => counts[e] >= 2).length / edges.length : 1;

  return stats.then((s) => ({
    vw, vh, bodySize, maxSize, sizes, typeRatio: maxSize / bodySize, famList, latinFams, voiceCount, fontReason, glyphs,
    lowContrast: judged ? lowChars / judged : 0, totalChars,
    setPiece: sp ? { kind: sp.kind, tag: sp.el.tagName.toLowerCase(), first: sp.first, whole: sp.whole, dominance: sp.whole / second, rect: pageRect(sp.r) } : null, spWhole,
    tells, stock, emoji: emoji.slice(0, 6), templateParts: T, templateness: Math.round(Object.values(T).reduce((a, b) => a + b, 0) / 108 * 100),
    unreasonable: U, ranges, hScroll: hScroll.length, palette: s.palette, quiet: s.quiet, aligned,
  }));
}

/* ───────── scoring ───────── */
export function scoreViewport(m) {
  const parts = {};
  parts.typeContrast = m.typeRatio >= 4 ? 15 : m.typeRatio >= 3 ? 12 : m.typeRatio >= 2.5 ? 8 : 0;
  const ns = m.sizes.length; parts.sizeCount = ns >= 4 && ns <= 8 ? 8 : (ns === 3 || ns === 9 || ns === 10) ? 5 : 2;
  parts.families = m.voiceCount <= 2 ? 8 : (m.voiceCount <= 4 && m.fontReason) ? 6 : 0;
  parts.palette = m.palette >= 2 && m.palette <= 8 ? 10 : m.palette <= 11 ? 6 : 2;
  parts.textContrast = m.lowContrast <= .02 ? 10 : m.lowContrast <= .08 ? 6 : 0;
  parts.density = m.quiet >= .25 && m.quiet <= .82 ? 10 : m.quiet >= .12 && m.quiet <= .9 ? 6 : 2;
  parts.alignment = m.aligned >= .7 ? 10 : m.aligned >= .5 ? 6 : 2;
  const s = m.setPiece?.first || 0; parts.setPiece = s >= .3 ? 15 : s >= .2 ? 11 : s >= .12 ? 7 : (m.spWhole >= .2 ? 5 : 0);
  parts.aiTells = Math.max(0, 8 - 4 * m.tells.length);
  parts.boldness = Math.round(Math.max(0, 100 - m.templateness) / 100 * 6);
  return { score: Object.values(parts).reduce((a, b) => a + b, 0), parts };
}

/** The live DOM with every readable stylesheet inlined (serialised into the page). */
function renderedHtml() {
  const css = [...document.styleSheets].map((s) => { try { return [...s.cssRules].map((r) => r.cssText).join('\n'); } catch { return ''; } }).join('\n');
  const body = document.body.cloneNode(true); body.querySelectorAll('script,style').forEach((e) => e.remove());
  const lang = document.documentElement.lang;
  return `<!doctype html><html${lang ? ` lang="${lang}"` : ''}><head><meta charset="utf-8"><style>${css}</style></head>${body.outerHTML}</html>`;
}

async function listenerTypes(page, selector) {
  const cdp = await page.context().newCDPSession(page);
  const types = new Set();
  const grab = async (expression, depth) => {
    try {
      const { result } = await cdp.send('Runtime.evaluate', { expression });
      if (!result.objectId) return;
      const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId, depth, pierce: true });
      for (const l of listeners) types.add(l.type);
    } catch {}
  };
  const count = await page.evaluate((s) => document.querySelectorAll(s).length, selector).catch(() => 0);
  for (let i = 0; i < Math.min(count, 12); i++) await grab(`document.querySelectorAll(${JSON.stringify(selector)})[${i}]`, -1);
  // controls that live inside the set piece's box count too
  const doc = new Set(); const save = [...types]; types.clear();
  await grab('window', 0); await grab('document', 0);
  for (const t of types) doc.add(t);
  await cdp.detach().catch(() => {});
  return { sp: new Set(save), global: doc };
}

async function runPage(browser, file, { shots = true } = {}) {
  const url = pageUrl || pathToFileURL(path.resolve(file)).href;
  const base = targetName(file, pageUrl);
  const origin = pageUrl && new URL(pageUrl).origin;
  const offline = (p) => p.route((u) => !/^(file|data|blob|about):$/.test(u.protocol) && u.origin !== origin, (r) => r.abort());
  const out = { file: path.resolve(file), viewports: {}, floors: [], shots: [] };
  // the page plus every LOCAL stylesheet/script it links (a craft-kit page handles reduced motion in craft-kit/*)
  let src = pageUrl ? sourceText(file, pageUrl) : fs.readFileSync(file, 'utf-8');
  for (const m of src.matchAll(/<(?:link[^>]+href|script[^>]+src)=["']([^"':]+\.(?:css|js|mjs))["']/gi)) { try { src += '\n' + fs.readFileSync(path.resolve(path.dirname(file), m[1]), 'utf-8'); } catch {} }
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: w <= 480, hasTouch: w <= 480 });
    const page = await ctx.newPage();
    await offline(page);
    const res = await page.goto(url, { waitUntil: 'load', timeout: 30000 }).catch((e) => { if (pageUrl) throw e; return null; });
    if (pageUrl && !res?.ok()) throw new Error(`${pageUrl} answered HTTP ${res?.status()}`);
    await page.evaluate(() => Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 3000))])).catch(() => {});
    await page.waitForTimeout(1500);
    if (pageUrl && w === 1440) {
      const dom = await page.evaluate(renderedHtml); fs.mkdirSync(outDir, { recursive: true });
      out.rendered = path.join(outDir, `rendered-${base}.html`);
      // style-check matches material signatures in source form; the browser's cssText rewrites them, so keep both
      fs.writeFileSync(out.rendered, dom.replace('</body>', () => '<script type="text/plain">' + src.replace(/<\/script/gi, '<\\/script') + '</script></body>'));
      src += dom;
    }
    const buf = await page.screenshot({ type: 'png' });
    if (shots) { fs.mkdirSync(outDir, { recursive: true }); const f = path.join(outDir, `critique-${base}-${w}x${h}.png`); fs.writeFileSync(f, buf); out.shots.push(f); }
    const m = await page.evaluate(measure, { shot: buf.toString('base64') });
    const L = await listenerTypes(page, '[data-critique-sp]');
    const ACT = ['pointerdown', 'pointermove', 'mousedown', 'mousemove', 'touchstart', 'wheel', 'keydown', 'click', 'input', 'change'];
    const spActs = ACT.filter((t) => L.sp.has(t));
    if (spActs.some((t) => /pointer|mouse|touch|wheel/.test(t)) || (spActs.includes('keydown'))) m.unreasonable.mechanismAsInterface = 'set piece handles ' + spActs.join('/');
    const anyInteraction = spActs.length || ACT.some((t) => L.global.has(t)) || m.ranges > 0 || m.hScroll > 0;
    m.templateParts.plainScrollOnly = anyInteraction ? 0 : 8;
    m.templateness = Math.round(Object.values(m.templateParts).reduce((a, b) => a + b, 0) / 108 * 100);
    if (w === 1440 && shots && m.setPiece) {
      const ctx2 = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      const p2 = await ctx2.newPage(); await offline(p2);
      await p2.goto(url, { waitUntil: 'load', timeout: 30000 }).catch(() => {}); await p2.waitForTimeout(1500);
      const r = m.setPiece.rect; const cw = Math.min(560, r.w), ch = Math.min(360, r.h);
      const clip = { x: Math.max(0, r.x + (r.w - cw) / 2), y: Math.max(0, r.y + (r.h - ch) / 2), width: cw, height: ch };
      const f = path.join(outDir, `critique-${base}-detail@2x.png`);
      try { await p2.evaluate((y) => scrollTo(0, Math.max(0, y - 40)), clip.y); const sy = await p2.evaluate(() => scrollY); await p2.screenshot({ path: f, clip: { ...clip, y: clip.y - sy } }); out.shots.push(f); } catch {}
      await ctx2.close();
    }
    const s = scoreViewport(m);
    out.viewports[`${w}x${h}`] = { ...s, metrics: m };
    await ctx.close();
  }

  /* reduced motion: count rAF frames and CSS loops in normal vs reduce */
  const motion = {};
  for (const mode of ['no-preference', 'reduce']) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: mode });
    await ctx.addInitScript(() => { let n = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => { n++; return raf(cb); }; Object.defineProperty(window, '__rafCount', { get: () => n }); });
    const page = await ctx.newPage(); await offline(page);
    await page.goto(url, { waitUntil: 'load', timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const a = await page.evaluate(() => window.__rafCount || 0); await page.waitForTimeout(1000);
    const b = await page.evaluate(() => window.__rafCount || 0);
    const loops = await page.evaluate(() => document.getAnimations().filter((x) => x.playState === 'running' && x.effect?.getComputedTiming().iterations === Infinity).length);
    const anims = await page.evaluate(() => document.getAnimations().length);
    motion[mode] = { rafPerSec: b - a, loops, anims };
    await ctx.close();
  }
  const handles = /prefers-reduced-motion|useReducedMotion|motion-(?:reduce|safe):/.test(src);
  const moving = motion['no-preference'].rafPerSec > 20 || motion['no-preference'].loops > 0 || /@keyframes|\.animate\(|requestAnimationFrame|transition\s*:/.test(src);
  out.motion = { ...motion, handlesReducedMotion: handles };

  /* floors */
  const D = out.viewports['1440x900'].metrics, P = out.viewports['390x844'].metrics;
  const F = (id, detail) => out.floors.push({ id, detail });
  const tellSet = new Set([...D.tells, ...P.tells]);
  if (tellSet.size >= 3) F('ai-default-combo', [...tellSet].join(' + '));
  if ((D.setPiece?.first || 0) < .12 && D.spWhole < .2) F('no-set-piece', `largest visual covers ${Math.round((D.setPiece?.first || 0) * 100)}% of the first desktop screen, ${Math.round(D.spWhole * 100)}% at most anywhere`);
  if (D.typeRatio < 2.5) F('flat-type-scale', `largest/body = ${D.typeRatio.toFixed(2)}× (< 2.5×) at 1440`);
  if (P.typeRatio < 2.5 && D.typeRatio >= 2.5) F('flat-type-scale', `largest/body = ${P.typeRatio.toFixed(2)}× (< 2.5×) at 390`);
  const voices = Math.max(D.voiceCount, P.voiceCount);
  if (voices > 4 || (voices > 2 && !D.fontReason)) F('too-many-families', `${voices} type families (${D.latinFams.join(', ')})${D.fontReason ? '' : ' — add <meta name="taste-fonts" content="<why each family>"> or cut to 2'}`);
  if (motion.reduce.loops > 0 || motion.reduce.rafPerSec > 20) F('reduced-motion-missing', `under reduced motion: ${motion.reduce.loops} CSS loop(s), ${motion.reduce.rafPerSec} rAF/s still running`);
  else if (moving && !handles) F('reduced-motion-missing', 'page animates but never reads prefers-reduced-motion');
  const miss = new Set();
  for (const [stack, txt] of Object.entries({ ...D.glyphs, ...P.glyphs })) for (const c of missingFor(stack, txt)) if (isCJK(c.codePointAt(0))) miss.add(c);
  if (miss.size) F('missing-glyphs', `bundled fonts cannot draw: ${[...miss].slice(0, 40).join('')}${miss.size > 40 ? '…' : ''} — rephrase, use Noto Sans TC for traditional forms, or add the glyphs`);
  const tpl = Math.max(D.templateness, P.templateness);
  if (tpl > 40) F('template-page', `template-ness ${tpl}/100 (> 40): ${Object.entries(D.templateParts).filter(([, v]) => v).map(([k]) => k).join(', ')}`);
  const moves = { ...P.unreasonable, ...D.unreasonable };
  if (!Object.keys(moves).length) F('no-unreasonable-move', 'no structural decision a template would refuse: try diagonal/non-rect composition, content inside the set piece, an odd reading order, an 8×+ scale break, or the subject’s mechanism as the interface');
  out.unreasonable = moves; out.templateness = tpl;
  out.score = Math.round(out.viewports['1440x900'].score * .6 + out.viewports['390x844'].score * .4);
  return out;
}

/* ───────── stamps ───────── */
export function stampFiles(page) { return [...new Set([path.resolve('taste-qa', 'critique.json'), path.join(path.dirname(path.resolve(page)), 'taste-qa', 'critique.json'), path.join(outDir, 'critique.json')])]; }
export function readStamp(page, url = null) {
  for (const f of stampFiles(page)) { try { const all = JSON.parse(fs.readFileSync(f, 'utf-8')); if (all[routeKey(page, url)]) return all[routeKey(page, url)]; } catch {} }
  return null;
}
export function readStamps() {
  try { return Object.values(JSON.parse(fs.readFileSync(path.resolve('taste-qa', 'critique.json'), 'utf-8'))); } catch { return []; }
}
/** Failing runs in a row since the last pass. A run that only lacked the review is the normal first run, not a failure. */
export function countFailures(attempts) {
  let n = 0;
  for (const a of attempts) { if (a.pass) n = 0; else if (!a.reviewOnly) n++; }
  return n;
}
/** Returns null when a passing dev-server run covers this component's project and nothing was edited since, else the reason. */
export function sourceGateFailure(file, stamps = readStamps(), assignments, cache) {
  const c = coveringStamp(file, stamps, assignments, cache);
  if (c.why) return c.why + ' — node <skill-root>/scripts/critique.mjs ' + file + ' --url http://localhost:<port>/<route>';
  for (const st of c.stamps) {
    const reason = gateFailure(st.file, st, cache);
    if (reason) return st.url + ': ' + reason;
    if (!st.rendered || !fs.existsSync(st.rendered)) return 'rendered page missing; re-run critique.mjs';
  }
  return null;
}
/** Returns null when the page carries a current passing Taste Gate stamp, else the reason. Used by slop-check. */
export function gateFailure(page, st = readStamp(page), cache) {
  if (!st) return 'no Taste Gate run — node <skill-root>/scripts/critique.mjs ' + page;
  if (!fs.existsSync(page) || st.sha !== sha(fs.readFileSync(page))) return 'edited after its last Taste Gate run — re-run critique.mjs';
  if (st.sources && st.sources.sha !== (cache?.get(st.sources.root) ?? sourceState(page).sha)) return 'project source edited after its last Taste Gate run — re-run critique.mjs';
  if (!st.pass) return 'last Taste Gate run FAILED (' + (st.reasons || []).slice(0, 3).join('; ') + ')';
  const rv = reviewPath(page, st.url);
  if (!fs.existsSync(rv) || st.reviewSha !== sha(fs.readFileSync(rv))) return 'art-director review missing or changed after the Taste Gate — re-run critique.mjs';
  if ((st.threshold || 0) < FLOOR_MIN) return 'stamp threshold below the floor';
  return null;
}
function writeStamp(page, rec) {
  const key = routeKey(rec.file, rec.url);
  for (const f of stampFiles(page)) {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    let all = {};
    try { all = JSON.parse(fs.readFileSync(f, 'utf-8')); } catch {}
    if (rec.url) delete all[rec.file]; // retire the v5.6 project-wide entry
    const prev = all[key];
    const attempt = { at: rec.at, score: rec.score, pass: rec.pass, reviewOnly: rec.reviewOnly };
    rec.attempts = [...(prev?.attempts || []), attempt].slice(-12);
    all[key] = rec;
    fs.writeFileSync(f, JSON.stringify(all, null, 1));
  }
  return rec;
}

/* ───────── CLI ───────── */
if (process.argv[1] && process.argv[1].endsWith('critique.mjs')) {
  if (!targets.length) { console.error('usage: critique.mjs <page.html> [--json] [--threshold N] | <page.html> --review-template | --calibrate a.html b.html …'); process.exit(2); }
  try { pageUrl = parseUrl(val('--url')); } catch (e) { console.error('critique.mjs: ' + e.message); process.exit(2); }
  if (pageUrl && targets.length !== 1) { console.error('--url measures one page: pass the one source file that renders that route'); process.exit(2); }
  if (!pageUrl && targets.some((t) => FRAMEWORK_EXT.test(t))) { console.error('critique.mjs: a component file cannot be opened directly. Start the dev server and add --url http://localhost:<port>/<route>'); process.exit(2); }
  if (has('--review-template')) {
    const f = reviewPath(targets[0], pageUrl);
    if (fs.existsSync(f)) { console.error('exists: ' + f); process.exit(1); }
    fs.writeFileSync(f, reviewTemplate(targets[0], pageUrl)); console.log('wrote ' + f + ' — fill it in after LOOKING at the screenshots, then re-run critique.mjs'); process.exit(0);
  }
  let pw; try { pw = await ensure({ quiet: true }); } catch (e) { console.error('critique.mjs: ' + e.message); process.exit(2); }
  let browser; try { browser = await launchChromium(pw, { args: ['--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); } catch (e) { console.error('critique.mjs: browser unavailable: ' + e.message.split('\n')[0]); process.exit(2); }
  const results = [];
  for (const t of targets) {
    if (!fs.existsSync(t)) { console.error('not found: ' + t); continue; }
    const sources = pageUrl ? sourceState(t) : undefined;
    let r; try { r = await runPage(browser, t); } catch (e) { await browser.close(); console.error('critique.mjs: could not render ' + (pageUrl || t) + ': ' + e.message.split('\n')[0]); process.exit(2); }
    if (!has('--calibrate')) {
      const sheet = path.join(outDir, 'study-' + targetName(t, pageUrl) + '.png');
      await study(browser, r.shots.filter(f => !f.endsWith('detail@2x.png')), sheet);
      r.shots.push(sheet);
    }
    const reasons = r.floors.map((f) => 'FLOOR ' + f.id + ': ' + f.detail);
    if (r.score < threshold) reasons.push(`score ${r.score} < ${threshold}`);
    const measured = !reasons.length;
    let review = { ok: true };
    if (!has('--calibrate')) { review = checkReview(t, r.shots.map((s) => path.basename(s)), pageUrl); if (!review.ok) reasons.push('REVIEW: ' + review.why); }
    r.pass = !reasons.length; r.reviewOnly = measured && !r.pass; r.reasons = reasons; r.threshold = threshold;
    results.push(r);
    if (!has('--calibrate')) {
      const rec = writeStamp(t, { file: r.file, sha: sha(fs.readFileSync(t)), reviewSha: review.sha || null, pass: r.pass, score: r.score, threshold, reasons, floors: r.floors, reviewOnly: r.reviewOnly, url: pageUrl || undefined, sources, rendered: r.rendered, at: new Date().toISOString(), shots: r.shots });
      r.failures = countFailures(rec.attempts);
      if (!r.pass && !r.reviewOnly) {
        try {
          const { fallbackAfterFailures } = await import('./forge.mjs');
          const fb = fallbackAfterFailures(t, r.failures);
          if (fb) r.advice = fb;
        } catch {}
      }
    }
  }
  await browser.close();
  if (has('--json')) console.log(JSON.stringify(results.map((r) => ({ file: r.file, pass: r.pass, score: r.score, threshold: r.threshold, floors: r.floors, reasons: r.reasons, templateness: r.templateness, unreasonable: r.unreasonable, viewports: Object.fromEntries(Object.entries(r.viewports).map(([k, v]) => [k, { score: v.score, parts: v.parts, typeRatio: +v.metrics.typeRatio.toFixed(2), sizes: v.metrics.sizes.length, families: v.metrics.famList, palette: v.metrics.palette, quiet: +v.metrics.quiet.toFixed(2), aligned: +v.metrics.aligned.toFixed(2), setPiece: v.metrics.setPiece && { kind: v.metrics.setPiece.kind, first: +v.metrics.setPiece.first.toFixed(2), whole: +v.metrics.setPiece.whole.toFixed(2) }, tells: v.metrics.tells, templateParts: v.metrics.templateParts, lowContrast: +v.metrics.lowContrast.toFixed(3) }])), motion: r.motion, shots: r.shots, advice: r.advice })), null, 1));
  else for (const r of results) {
    const d = r.viewports['1440x900'], p = r.viewports['390x844'];
    console.log(`\nTaste Gate — ${path.basename(r.file)}  ${r.pass ? 'PASS' : 'FAIL'}  score ${r.score}/100 (threshold ${r.threshold}; desktop ${d.score}, phone ${p.score})`);
    console.log('  parts (desktop): ' + Object.entries(d.parts).map(([k, v]) => k + ' ' + v).join(' · '));
    console.log(`  type ${d.metrics.typeRatio.toFixed(1)}× · ${d.metrics.sizes.length} sizes · families ${d.metrics.famList.join(' / ')} · palette ${d.metrics.palette} · quiet ${Math.round(d.metrics.quiet * 100)}% · aligned ${Math.round(d.metrics.aligned * 100)}% · set piece ${d.metrics.setPiece ? d.metrics.setPiece.kind + ' ' + Math.round(d.metrics.setPiece.first * 100) + '%' : 'none'}`);
    console.log(`  template-ness ${r.templateness}/100 · AI tells: ${[...new Set([...d.metrics.tells, ...p.metrics.tells])].join(', ') || 'none'}`);
    console.log('  unreasonable moves: ' + (Object.entries(r.unreasonable).map(([k, v]) => k + ' (' + (Array.isArray(v) ? v.join('; ') : v) + ')').join(' · ') || 'NONE'));
    for (const x of r.reasons) console.log('  ✗ ' + x);
    console.log('  screenshots: ' + r.shots.map((s) => path.relative(process.cwd(), s)).join(', '));
    if (r.advice) console.log('\n  ⇢ FORGE REVIEW: ' + r.advice.message);
    if (r.reviewOnly) console.log('\n  Measurements pass. Only the art-director review is left; this run does not count towards the limit of 4.');
    else if (!r.pass && !has('--calibrate')) console.log(r.failures >= 4 ? `\n  STOP: ${r.failures} failing Taste Gate runs in a row on this page. Do not iterate again; report the screenshots and the failing reasons to the user.` : `\n  Iterate: fix the FIRST failing reason, look at the screenshots again, re-run. (failing run ${r.failures} of max 4)`);
  }
  const failed = results.filter((r) => !r.pass);
  process.exit(has('--calibrate') ? 0 : failed.some((r) => !r.reviewOnly && r.failures >= 4) ? 4 : failed.length ? 1 : 0);
}
