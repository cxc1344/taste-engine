#!/usr/bin/env node
/**
 * Taste Engine v5.6 — Taste Forge (`forge.mjs`): build a style that is NOT in the catalog, procedurally.
 * Written for mid-tier models: every step is fill-in-the-blank with numeric defaults; craft is INHERITED from the two
 * nearest catalog worlds, layout never is; the page must then pass the Taste Gate (critique.mjs).
 *
 *   node forge.mjs --new "<request>" [--slug id]   1 nearest neighbours + inherited craft + numeric defaults →
 *                                                    taste-forge/<slug>/worksheet.json (fill every "FILL:" field)
 *   node forge.mjs --check <slug>                    2 validate genome, 3 directions, kill rule, axis distance
 *   node forge.mjs --record <slug>                   3 register the world (reusable) + record the style choice
 *   node forge.mjs --kit <project-dir>               4 copy assets/craft-kit (grain, fibre, falloff, ink bleed, hatch,
 *                                                      glass, token scales, easing set) — assemble, don't invent
 *   node forge.mjs --fallback <slug>                 switch to the nearest catalog world mutated toward the request
 *                                                    (manual only, never silently change a project’s choice)
 *   node forge.mjs --list | --neighbours "<request>" | --self-test
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { ROOT, AXES, catalog, registry, saveRegistry, loadStyles, distance, strictDistance } from './worlds.mjs';

const LEX = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/forge-lexicon.json'), 'utf-8'));
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (f) => { const i = args.indexOf(f); return i > -1 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : null; };
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const forgeDir = () => path.resolve(process.env.TASTE_FORGE_DIR || 'taste-forge');
const choiceDir = () => path.resolve(process.env.TASTE_CHOICE_DIR || 'taste-choice');
export const UNREASONABLE = LEX.invent_ingredients.unreasonable;
export const EASINGS = { 'ease-out-quart': 'cubic-bezier(.25,1,.5,1)', 'ease-out-expo': 'cubic-bezier(.16,1,.3,1)', 'ease-in-out-quint': 'cubic-bezier(.83,0,.17,1)', 'spring-soft': 'cubic-bezier(.34,1.36,.64,1)', 'spring-firm': 'cubic-bezier(.5,1.8,.5,.8)', 'viscous': 'cubic-bezier(.65,.05,.36,1)', 'ratchet': 'steps(6,jump-end)', 'stop-motion': 'steps(1,end)' };

/* ───────── 1 · nearest neighbours ───────── */
const bigrams = (t) => { const s = String(t).toLowerCase().replace(/\s+/g, ''); const o = new Set(); for (let i = 0; i + 2 <= s.length; i++) o.add(s.slice(i, i + 2)); return o; };
const isWeak = (w) => /^[\u3400-\u9fff]$/.test(w);   // one CJK character hides inside unrelated compounds (黄黑 ≠ night)
/** Request → tags. strong: a multi-character word or a phrase matched; weak: only single CJK characters matched. */
export function requestTagWeights(request) {
  const q = request.toLowerCase(); const wt = new Map();
  const bump = (t, v) => wt.set(t, Math.max(wt.get(t) || 0, v));
  for (const [tag, words] of Object.entries(LEX.words)) for (const w of words) if (q.includes(w.toLowerCase())) bump(tag, isWeak(w) ? 1 : 3);
  for (const [phrase, implied] of Object.entries(LEX.phrases || {})) if (q.includes(phrase)) implied.forEach((t) => bump(t, 3));
  return wt;
}
export function requestTags(request) { return new Set(requestTagWeights(request).keys()); }
export function neighbours(request, n = 2) {
  const wt = requestTagWeights(request), qb = bigrams(request);
  return catalog().styles.map((s) => {
    const st = new Set(LEX.styles[s.id] || []);
    const tagHits = [...wt.keys()].filter((t) => st.has(t));
    const sb = bigrams([s.name, s.en, s.world, s.material, s.best_for, s.mood, s.set_piece].join(' '));
    let b = 0; for (const x of qb) if (sb.has(x)) b++;
    return { id: s.id, style: s, tagHits, score: tagHits.reduce((a, t) => a + wt.get(t), 0) + b / Math.max(4, qb.size) * 4 };
  }).sort((a, b) => b.score - a.score).slice(0, n);
}

/* ───────── craft extraction (what to inherit) ───────── */
export function craftOf(style) {
  const src = fs.readFileSync(path.join(ROOT, style.specimen), 'utf-8');
  const uniq = (a) => [...new Set(a)];
  const T = [
    [/createImageData|getImageData|putImageData/, 'per-pixel procedural material (ImageData), cached per size'],
    [/devicePixelRatio/, 'canvas DPR clamp (Math.min(devicePixelRatio, 1.5–2))'],
    [/ResizeObserver/, 'ResizeObserver re-render instead of resize polling'],
    [/IntersectionObserver|visibilitychange/, 'pause work when offscreen / hidden'],
    [/prefers-reduced-motion/, 'reduced-motion parity: same end state, no travel'],
    [/setPointerCapture/, 'pointer capture so drags survive leaving the element'],
    [/requestAnimationFrame/, 'rAF loop that stops when settled'],
    [/AudioContext/, 'procedural Web Audio foley'],
    [/feTurbulence|feDisplacementMap/, 'SVG turbulence/displacement for organic edges'],
    [/clip-path|clipPath/, 'clip-path reveals (compositor-friendly)'],
    [/\.animate\(/, 'Web Animations API with cancel on re-entry'],
    [/new Map\(\)/, 'cache of expensive renders (Map keyed by state + size)'],
    [/aria-live/, 'aria-live readout of the changing state'],
    [/aria-pressed|role="radio"|type="radio"/, 'native toggles with aria-pressed/radio state'],
    [/spring|stiffness|damping|verlet/i, 'spring / verlet physics with damping'],
    [/Math\.sin\([^)]*\)\s*\*\s*\d/, 'hand-tuned trigonometric noise for organic variation'],
  ];
  return {
    from: style.id,
    easings: uniq(src.match(/cubic-bezier\([^)]+\)|steps\(\d+[^)]*\)/g) || []).slice(0, 4),
    durations_ms: uniq((src.match(/\b\d{2,4}ms\b|\b\d?\.\d+s\b/g) || []).map((d) => d.endsWith('ms') ? parseInt(d) : Math.round(parseFloat(d) * 1000))).filter((d) => d >= 80 && d <= 4000).sort((a, b) => a - b).slice(0, 6),
    techniques: T.filter(([re]) => re.test(src)).map(([, t]) => t),
    set_piece_mechanics: style.set_piece,
    material_primitives: style.material,
    finish_material: style.finish?.material,
    responsive_plan: style.mobile,
    proof_pattern: style.finish?.proof,
  };
}

/* ───────── numeric defaults (no judgment calls) ───────── */
export function numbers(loud) {
  const ratio = loud ? 1.5 : 1.333, body = 16;
  const scale = [-2, -1, 0, 1, 2, 3, 4, 5, 6].map((k) => Math.round(body * ratio ** k));
  return {
    type_scale_ratio: ratio, body_px: body, body_px_zh: 16, scale_px: scale,
    display_px: { desktop: `clamp(${Math.round(body * ratio ** 4)}px, ${loud ? 11 : 8}vw, ${Math.round(body * ratio ** 6)}px)`, phone: `${Math.round(body * ratio ** 3.5)}–${Math.round(body * ratio ** 4.5)}px` },
    min_display_to_body: loud ? 6 : 4, label_px: 11, label_tracking: '0.08em',
    line_height: { body: 1.65, body_zh: 1.8, display: 0.92, display_zh: 1.08 }, measure: { latin: '62ch', zh: '34em' },
    spacing_base_px: 8, spacing_scale_px: [4, 8, 12, 16, 24, 32, 48, 72, 112, 168],
    palette: { paper: 1, ink: 1, accent: 1, support_max: 1, accent_area_max: 0.08, contrast_min: { body: 4.5, large: 3 } },
    families_max: 2, cjk_companion: 'Noto Serif SC or Noto Sans SC (Noto Sans TC for traditional)',
    radius: '0 unless the material is soft (no rounded cards)',
    set_piece_share_min: { desktop_first_screen: 0.3, phone_first_screen: 0.35 },
    motion: { enter_ms: 420, micro_ms: 160, settle_ms: 700, easing_set: EASINGS, infinite_loops_max: 1, reduced_motion: 'same final state, zero travel' },
    breakpoints_px: [860, 420], tap_min_px: 44,
  };
}

/* ───────── worksheet ───────── */
const F = (s) => 'FILL: ' + s;
export function worksheet(request, slug) {
  const nb = neighbours(request);
  const loud = /炫技|强力|wow|showpiece|loud|bold|蒸汽朋克|punk|pop/i.test(request) || nb.some((n) => n.style.energy === 'loud');
  return {
    schema: 'taste-forge/2', request, slug,
    judgment: {
      reader: F('who is here and under what constraint?'),
      decision: F('what will they do or understand?'),
      evidence: F('the real fact, artifact or control that changes that decision'),
      swap_test: F('replace the subject with an unrelated one: which relationship stops working?'),
      subtract: F('what could be removed without losing the task?'),
    },
    step_1_genome: {
      _how: 'Trace how the medium is made OR how the task works. For software use inputs, transformations, states and constraints. No invented physical metaphor is needed.',
      medium: F('actual object, process or information relationship'),
      process_steps: [F('step 1 of making it'), F('step 2'), F('step 3')],
      tools: [F('tool 1'), F('tool 2')],
      material_physics: [F('material behaviour or data dependency 1'), F('2'), F('3')],
      era_constraints: [F('constraint on the medium, interface or audience'), F('2')],
      axes: Object.fromEntries(AXES.map((a) => [a, F(a + ' token, e.g. a hyphenated noun not used by any catalog world')])),
      material_rules: [F('rule because <process fact>'), F('rule because …'), F('rule because …')],
      motion_personality: { easing: F('one of: ' + Object.keys(EASINGS).join(', ')), rule: F('when things move and when they never move, because …') },
      never: [F('never 1'), F('never 2'), F('never 3'), F('never 4')],
    },
    step_2_numbers: { _how: 'Use these defaults unchanged unless the genome contradicts one; write the reason if you change one.', ...numbers(loud), overrides: [] },
    step_3_inherit: {
      _how: 'Inherit CRAFT (curves, primitives, mechanics, responsive plan, proof). NEVER inherit LAYOUT: the forbidden_layout list is off-limits.',
      craft_from: nb.map((n) => n.id),
      craft: nb.map((n) => craftOf(n.style)),
      forbidden_layout: nb.flatMap((n) => [n.style.fingerprint.composition, n.style.heroAnatomy, n.style.gridGrammar]),
    },
    step_4_directions: {
      _how: `Write 3 genuinely different directions. Each needs one UNREASONABLE structural decision (${UNREASONABLE.join(' | ')}), a subject-specific detail, daring 1–5 and craft_risk 1–5 (can you build it to specimen quality? ≤3 = yes). Prefer the clearest evidence and reachable action. Explain what each alternative gives up. Use daring only to break a substantive tie.`,
      directions: ['A', 'B', 'C'].map((k) => ({ key: k, name: F('name'), structure: F('reading order / skeleton in one line'), unreasonable: F(UNREASONABLE.join('|')), subject_detail: F('the detail only this subject has'), evidence_first: F("what appears before scrolling?"), mobile_action: F("how does the primary action survive at 360px?"), tradeoff: F("what is harder in this direction?"), daring: 0, craft_risk: 0 })),
      keep: F('A|B|C'), kill: [F('other key'), F('other key')], why: F('why this helps the reader more than the others despite its cost'),
    },
    step_5_world: {
      name: F('display name'), concept: F('This page is ___ for ___, and its signature moment is ___.'),
      set_piece: { name: F('the one hand-built thing'), mechanism: F('how the real object works → how the page works'), interaction: F('pointer/keyboard action and its visible result') },
      signatures: [{ id: 'a', label: F('label'), test: F('regex that matches CSS/DOM of the page') }, { id: 'b', label: F('label'), test: F('regex') }, { id: 'c', label: F('label'), test: F('regex') }],
      mobile: F('≤860px re-architecture: order of blocks, where the set piece sits, thumb reach'),
    },
    step_6_build: [
      'node forge.mjs --check ' + slug + '  → fix until OK',
      'node forge.mjs --record ' + slug + '  → registers the world and records the style choice',
      'node forge.mjs --kit <project-dir>  → copy craft-kit; import tokens.css + the primitives you need',
      'build the KEPT direction; set piece first; mark it data-set-piece',
      'node qa.mjs page.html; node critique.mjs page.html; write page.html.taste-review.md; re-run critique.mjs until PASS (2 failures → revisit the evidence and simplify one mechanism)',
    ],
  };
}

/* ───────── 2 · validation ───────── */
const filled = (v) => typeof v === 'string' && v.trim().length >= 3 && !/^FILL:|___|\bTODO\b/.test(v.trim());
export function validate(w) {
  const P = [];
  const g = w.step_1_genome || {}, d = w.step_4_directions || {}, s = w.step_5_world || {};
  const list = (v, n, label) => { if (!Array.isArray(v) || v.filter(filled).length < n) P.push(`${label}: need ≥${n} filled entries`); };
  if (!filled(g.medium)) P.push('genome.medium is empty');
  list(g.process_steps, 3, 'genome.process_steps'); list(g.tools, 2, 'genome.tools'); list(g.material_physics, 3, 'genome.material_physics'); list(g.era_constraints, 2, 'genome.era_constraints'); list(g.never, 4, 'genome.never');
  list(g.material_rules, 3, 'genome.material_rules');
  for (const r of g.material_rules || []) if (filled(r) && !/because|因为|由于|所以|→|since/i.test(r)) P.push(`material rule is an adjective, not a process consequence (add "because …"): "${r}"`);
  for (const a of AXES) if (!filled(g.axes?.[a])) P.push('genome.axes.' + a + ' is empty');
  if (!EASINGS[g.motion_personality?.easing]) P.push('motion_personality.easing must be one of ' + Object.keys(EASINGS).join(', '));
  if (!filled(g.motion_personality?.rule)) P.push('motion_personality.rule is empty');
  const v2 = w.schema === 'taste-forge/2';
  if (v2) {
    const j = w.judgment || {};
    for (const k of ['reader','decision','evidence','swap_test','subtract']) {
      if (!filled(j[k])) P.push('judgment.' + k + ' needs a concrete observation');
    }
    if (j.swap_test === j.subtract) P.push('separate the subject-swap test from the removal test');
  }
  const dirs = d.directions || [];
  if (dirs.length !== 3) P.push('step_4: exactly 3 directions');
  for (const x of dirs) {
    if (!filled(x.name) || !filled(x.structure) || !filled(x.subject_detail)) P.push(`direction ${x.key}: name/structure/subject_detail must be filled`);
    if (!UNREASONABLE.includes(x.unreasonable)) P.push(`direction ${x.key}: unreasonable must be one of ${UNREASONABLE.join(', ')}`);
    if (v2) for (const k of ['evidence_first','mobile_action','tradeoff']) {
      if (!filled(x[k])) P.push('direction ' + x.key + ': missing ' + k);
    }
    if (!Number.isInteger(x.daring) || !Number.isInteger(x.craft_risk) || !(x.daring >= 1 && x.daring <= 5) || !(x.craft_risk >= 1 && x.craft_risk <= 5)) P.push(`direction ${x.key}: daring and craft_risk are integers 1–5`);
  }
  if (!v2 && dirs.length === 3 && new Set(dirs.map((x) => x.daring)).size < 3) P.push('the 3 directions must have 3 different daring levels — make them genuinely different');
  if (dirs.length === 3 && new Set(dirs.map((x) => x.structure)).size < 3) P.push('the 3 directions share a structure');
  if (v2) {
    const keys = dirs.map(x => x.key);
    if (keys.slice().sort().join(',') !== 'A,B,C') P.push('use distinct keys A, B and C');
    const kept = dirs.find(x => x.key === d.keep);
    if (!kept || kept.craft_risk > 3) P.push('keep must be one buildable direction (risk ≤3)');
    if (!Array.isArray(d.kill) || d.kill.slice().sort().join(',') !== keys.filter(k => k !== d.keep).sort().join(',')) P.push('reject exactly the other two directions');
    if (!filled(d.why)) P.push('explain the decision in step_4.why');
    const normalize = t => String(t).toLowerCase().replace(/[\s\p{P}]/gu, '');
    for (const field of ['structure','tradeoff']) if (new Set(dirs.map(x => normalize(x[field]))).size !== 3) P.push('differentiate each ' + field);
  } else if (dirs.length === 3 && new Set(dirs.map((x) => x.daring)).size === 3) {
    const byDare = [...dirs].sort((a, b) => a.daring - b.daring);
    const safest = byDare[0].key, median = byDare[1].key;
    const buildable = dirs.filter((x) => x.craft_risk <= 3).sort((a, b) => b.daring - a.daring);
    const must = buildable[0]?.key;
    if (!must) P.push('no direction is buildable (craft_risk ≤3) — simplify the mechanism of the most daring one');
    else if (d.keep !== must) P.push(`keep must be ${must}: the MOST daring direction that still passes craft (craft_risk ≤3)`);
    const kill = new Set(d.kill || []);
    for (const k of new Set([safest, median].filter((k) => k !== must))) if (!kill.has(k)) P.push(`kill must include ${k} (${k === safest ? 'the safest' : 'the median'})`);
    if (kill.has(d.keep)) P.push('you killed the direction you keep');
    if (!filled(d.why)) P.push('step_4.why is empty');
  }
  const forb = new Set((w.step_3_inherit?.forbidden_layout || []).map((x) => String(x).toLowerCase()));
  if (forb.has(String(g.axes?.composition || '').toLowerCase())) P.push('composition axis copies a neighbour’s layout — inherit craft, never layout');
  if (!filled(s.name) || !filled(s.concept) || !/(for|为|给).*(signature|签名|标志|时刻)|signature moment/i.test(s.concept || '')) P.push('step_5.concept must read "This page is ___ for ___, and its signature moment is ___."');
  if (!filled(s.set_piece?.name) || !filled(s.set_piece?.mechanism) || !filled(s.set_piece?.interaction)) P.push('step_5.set_piece name/mechanism/interaction must be filled');
  if (!filled(s.mobile)) P.push('step_5.mobile is empty');
  const sig = (s.signatures || []).filter((x) => filled(x.label) && filled(x.test));
  if (sig.length < 3) P.push('step_5.signatures: ≥3 with label + regex');
  for (const x of sig) { try { new RegExp(x.test, 'i'); } catch { P.push('signature ' + x.id + ': invalid regex'); } }
  // axis distance against every catalog world and every registered world
  if (AXES.every((a) => filled(g.axes?.[a]))) {
    const me = { fingerprint: g.axes };
    for (const o of loadStyles()) {
      if (o.id === w.slug) continue;
      const dx = distance(me, o), ds = strictDistance(me, o);
      if (dx < 3) P.push(`only ${dx} axes differ from ${o.id} (need ≥3)`);
      else if (ds < 3) P.push(`axis tokens share words with ${o.id} (strict distance ${ds} < 3) — rename the axis or change the decision`);
    }
  }
  return P;
}

/* ───────── helpers ───────── */
const wsPath = (slug) => path.join(forgeDir(), slug, 'worksheet.json');
function loadWs(ref) {
  const f = ref && fs.existsSync(ref) ? path.resolve(ref) : wsPath(ref);
  if (!fs.existsSync(f)) throw new Error('no worksheet at ' + f + ' — run forge.mjs --new "<request>" first');
  return { file: f, w: JSON.parse(fs.readFileSync(f, 'utf-8')) };
}
const slugify = (t) => (t.toLowerCase().match(/[a-z0-9]+/g) || []).slice(0, 4).join('-') || 'forged-' + sha(Buffer.from(t)).slice(0, 6);

/** Registered world → worksheet still valid and unchanged? (deal.mjs --record and the hook use this) */
export function verifyRegistered(id) {
  const reg = registry().worlds.find((x) => x.id === id);
  if (!reg) return 'not a catalog style and not a forged world — run forge.mjs --new / --check / --record first';
  if (!fs.existsSync(reg.worksheet)) return 'worksheet missing: ' + reg.worksheet;
  if (sha(fs.readFileSync(reg.worksheet)) !== reg.worksheet_sha) return 'worksheet changed after --record — run forge.mjs --check and --record again';
  const p = validate(JSON.parse(fs.readFileSync(reg.worksheet, 'utf-8'))); return p.length ? 'worksheet no longer validates: ' + p[0] : null;
}

/* ───────── fallback ───────── */
export function fallback(slug, reason = 'requested') {
  const reg = registry().worlds.find((x) => x.id === slug);
  const request = reg?.request || slug;
  const nb = reg?.neighbours?.length ? reg.neighbours.map((id) => ({ id, style: catalog().styles.find((s) => s.id === id) })).filter((x) => x.style) : neighbours(request);
  const base = nb[0].style;
  let genome = {}; try { genome = JSON.parse(fs.readFileSync(reg.worksheet, 'utf-8')).step_1_genome || {}; } catch {}
  const plan = {
    fallback_from: slug, reason, style: base.id, request,
    keep_from_catalog: { motion: base.motion, material: base.material, proof: base.finish?.proof },
    mutate_toward_request: { subject_and_copy: request, palette: genome.axes?.palette || 'derive from the request; keep the catalog palette LOGIC (counts, accent share)', material_accents: genome.material_rules || [], never: genome.never || [] },
    commands: [`node deal.mjs --style ${base.id} --brief ${JSON.stringify(request)} --record`, 'rebuild the page in ' + base.id + ' (its signatures must pass style-check), then qa.mjs + critique.mjs again'],
    message: `Manual change from "${slug}" (${reason}). Falling back to the nearest catalog world "${base.id}" mutated toward "${request}". Say this in the final reply.`,
  };
  fs.mkdirSync(path.join(forgeDir(), slug), { recursive: true });
  fs.writeFileSync(path.join(forgeDir(), slug, 'FALLBACK.json'), JSON.stringify(plan, null, 1));
  fs.mkdirSync(choiceDir(), { recursive: true });
  fs.writeFileSync(path.join(choiceDir(), 'choice.json'), JSON.stringify({ style: base.id, confidence: 'high', why: 'explicit fallback from ' + slug, fallback_from: slug, at: new Date().toISOString() }, null, 2));
  return plan;
}
/** Called by critique.mjs after each failing run. */
export function fallbackAfterFailures(page, failures) {
  let ch = null; try { ch = JSON.parse(fs.readFileSync(path.join(choiceDir(), 'choice.json'), 'utf-8')); } catch {}
  if (!ch || !ch.invented || ch.fallback_from || failures < 2) return null;
  return { preserved: true, message: `Keep "${ch.style}" for ${path.basename(page)}. Compare the weakest viewport with the alternate reading order using lens.mjs. Simplify the mechanism, then rerun QA. Only use forge.mjs --fallback explicitly.` };
}

/* ───────── CLI ───────── */
if (process.argv[1] && process.argv[1].endsWith('forge.mjs')) {
  const out = (o) => console.log(typeof o === 'string' ? o : JSON.stringify(o, null, 1));
  if (has('--neighbours')) { const r = val('--neighbours'); out(neighbours(r, 4).map((n) => ({ id: n.id, score: +n.score.toFixed(2), tags: n.tagHits }))); process.exit(0); }
  if (has('--new')) {
    const request = val('--new'); if (!request) { console.error('usage: forge.mjs --new "<request>" [--slug id]'); process.exit(2); }
    const slug = val('--slug') || slugify(request);
    if (catalog().styles.some((s) => s.id === slug)) { console.error(`"${slug}" is a catalog style — use deal.mjs --style ${slug}`); process.exit(2); }
    const f = wsPath(slug);
    if (fs.existsSync(f) && !has('--force')) { console.error('exists: ' + f + ' (add --force to overwrite)'); process.exit(1); }
    const w = worksheet(request, slug);
    fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(w, null, 1));
    out(`Taste Forge — worksheet for "${request}" → ${f}\n  nearest catalog worlds (inherit their CRAFT, never their layout): ${w.step_3_inherit.craft_from.join(', ')}\n  1 fill every "FILL:" field (genome from how the medium is MADE; numbers are defaults — keep them)\n  2 node forge.mjs --check ${slug}\n  3 node forge.mjs --record ${slug}\n  4 node forge.mjs --kit <project-dir>, build, then qa.mjs + critique.mjs (Taste Gate)\n  Read references/22-taste-forge.md.`);
    process.exit(0);
  }
  if (has('--check') || has('--record')) {
    const ref = val('--check') || val('--record');
    let ws; try { ws = loadWs(ref); } catch (e) { console.error('forge: ' + e.message); process.exit(2); }
    const P = validate(ws.w);
    if (P.length) { console.error(`forge --check: ${P.length} problem(s) in ${ws.file}\n  - ` + P.join('\n  - ')); process.exit(1); }
    if (has('--check')) { out('forge --check: OK — genome, numbers, 3 directions (one justified, buildable choice), axis distance ≥3 from every world.'); process.exit(0); }
    const g = ws.w.step_1_genome, s = ws.w.step_5_world;
    const entry = { id: ws.w.slug, name: s.name, en: s.name, request: ws.w.request, fingerprint: g.axes, signatures: s.signatures, never: g.never, mobile: s.mobile, set_piece: s.set_piece.name, world: s.concept, material: g.material_rules.join('; '), motion: g.motion_personality.rule, energy: (ws.w.step_2_numbers?.type_scale_ratio || 1.5) >= 1.45 ? 'loud' : 'calm', neighbours: ws.w.step_3_inherit.craft_from, worksheet: ws.file, worksheet_sha: sha(fs.readFileSync(ws.file)), kept_direction: ws.w.step_4_directions.keep, at: new Date().toISOString() };
    const reg = registry(); reg.worlds = reg.worlds.filter((x) => x.id !== entry.id).concat(entry); saveRegistry(reg);
    fs.mkdirSync(choiceDir(), { recursive: true });
    fs.writeFileSync(path.join(choiceDir(), 'choice.json'), JSON.stringify({ style: entry.id, confidence: 'high', why: 'forged world for: ' + ws.w.request, invented: true, worksheet: ws.file, at: entry.at }, null, 2));
    out(`forge --record: "${entry.id}" registered (${path.relative(process.cwd(), ws.file)}) and recorded as the style choice. Build direction ${entry.kept_direction}. Gate: qa.mjs → critique.mjs (revisit the composition after 2 failures; no automatic style change).`);
    process.exit(0);
  }
  if (has('--kit')) {
    const dest = path.resolve(val('--kit') || '.', 'craft-kit'); const src = path.join(ROOT, 'assets/craft-kit');
    fs.mkdirSync(dest, { recursive: true }); for (const f of fs.readdirSync(src)) fs.copyFileSync(path.join(src, f), path.join(dest, f));
    out(`craft kit → ${dest}\n  <link rel="stylesheet" href="craft-kit/tokens.css"><link rel="stylesheet" href="craft-kit/materials.css">\n  <script src="craft-kit/craft-kit.js"></script> then const { gearPath, hatch, spring, fitCanvas, reduced } = CraftKit;  (classic script: works from file://; see craft-kit/README.md)`); process.exit(0);
  }
  if (has('--fallback')) { out(fallback(val('--fallback'), 'requested')); process.exit(0); }
  if (has('--list')) { out(registry().worlds.map((w) => ({ id: w.id, name: w.name, request: w.request, neighbours: w.neighbours, ok: !verifyRegistered(w.id) }))); process.exit(0); }
  if (has('--self-test')) {
    const tmp = fs.mkdtempSync(path.join((process.env.TMPDIR || '/tmp'), 'forge-'));
    process.env.TASTE_FORGE_DIR = path.join(tmp, 'f'); process.env.TASTE_WORLDS = path.join(tmp, 'w.json'); process.env.TASTE_CHOICE_DIR = path.join(tmp, 'c');
    const bad = [];
    const nb = neighbours('蒸汽朋克钟表店').map((n) => n.id);
    if (!nb.includes('hardware-synth')) bad.push('steampunk clock shop did not map near hardware-synth: ' + nb);
    const ind = neighbours('边境星球工业科幻 警示黄黑 模块化工厂传送带').map((n) => n.id);
    if (ind.includes('hk-neon-night') || !ind.some((id) => ['cockpit-dense', 'blueprint-draft', 'hardware-synth'].includes(id))) bad.push('industrial sci-fi mapped to ' + ind + ' (single-character 黑 must stay weak evidence)');
    const blank = worksheet('蒸汽朋克钟表店', 'steam-clock');
    if (!validate(blank).length) bad.push('a blank worksheet validated');
    const fx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/forge-example.json'), 'utf-8'));
    const pf = validate(fx); if (pf.length) bad.push('example worksheet failed: ' + pf.join('; '));
    const task = structuredClone(fx);
    task.schema = 'taste-forge/2';
    task.judgment = {reader:'museum visitors',decision:'choose a repair',evidence:'tooth wear',swap_test:'removing the gears breaks the diagnosis',subtract:'drop the border'};
    const dirs = task.step_4_directions.directions;
    for (const x of dirs) Object.assign(x,{evidence_first:x.subject_detail,mobile_action:'tap the damaged tooth',tradeoff:x.structure,craft_risk:2});
    task.step_4_directions.keep = 'A'; task.step_4_directions.kill = ['B','C'];
    if (validate(task).length) bad.push('a quieter justified choice must be accepted');
    dirs[1].tradeoff = dirs[0].tradeoff;
    if (!validate(task).some(x => x.includes('tradeoff'))) bad.push('repeated tradeoffs were accepted');
    fs.mkdirSync(choiceDir(),{recursive:true});
    const choice = path.join(choiceDir(),'choice.json');
    const before = JSON.stringify({invented:true,style:'demo'});
    fs.writeFileSync(choice,before);
    if (!fallbackAfterFailures('demo.html',2)?.preserved || fs.readFileSync(choice,'utf8') !== before) bad.push('review advice overwrote the chosen world');
    fs.rmSync(tmp,{recursive:true,force:true});
    const timid = JSON.parse(JSON.stringify(fx)); timid.step_4_directions.keep = timid.step_4_directions.kill[0];
    if (!validate(timid).some((p) => /keep must be/.test(p))) bad.push('keeping a timid direction was not refused');
    const adj = JSON.parse(JSON.stringify(fx)); adj.step_1_genome.material_rules[0] = 'warm, rich, luxurious';
    if (!validate(adj).some((p) => /adjective/.test(p))) bad.push('adjective-only material rule was not refused');
    const copy = JSON.parse(JSON.stringify(fx)); copy.step_1_genome.axes = { ...catalog().styles[0].fingerprint };
    if (!validate(copy).some((p) => /axes differ/.test(p))) bad.push('copied fingerprint was not refused');
    if (bad.length) { console.error('forge self-test FAILED\n  ' + bad.join('\n  ')); process.exit(1); }
    console.log(`forge self-test: OK (neighbours of 蒸汽朋克钟表店 = ${nb.join(', ')}; blank, timid, adjective and copied worksheets refused; example accepted).`);
    process.exit(0);
  }
  console.error('usage: forge.mjs --new "<request>" | --check <slug> | --record <slug> | --kit <dir> | --fallback <slug> | --list | --neighbours "<request>" | --self-test');
  process.exit(2);
}
