#!/usr/bin/env node
/**
 * Taste Engine v5 — Art-Direction Dealer & Look Ledger (`deal.mjs`)
 * Reads every style from `data/styles.json` + `~/.taste-engine-ledger.json` (override with $TASTE_LEDGER) so consecutive
 * projects never repeat the same look.
 *
 *   --brief "<text>"   the user's request. Words like 炫技 / 强力 / 拉满 / awwwards / wow / showpiece IMPLY power mode.
 *   --power | --bold   force power mode (variance 8, motion 8, density 5)
 *   --standard         force calm mode even if the brief sounds loud
 *   --record           append the dealt look to the ledger
 *   --check            validate styles.json (ids unique, required fields, hex colours) and exit
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STYLES = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/styles.json'), 'utf-8')).styles;
const ledgerPath = process.env.TASTE_LEDGER || path.join(os.homedir(), '.taste-engine-ledger.json');

const args = process.argv.slice(2);
const getArg = (flag, fallback = null) => {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] ? args[i + 1] : fallback;
};

const brief = getArg('--brief', 'modern product interface');
const LOUD = /炫技|强力|拉满|惊艳|震撼|酷炫|绝了|极致|awwwards|showpiece|show[- ]?off|wow|flex|jaw[- ]?dropping|mind[- ]?blowing|bold|超级|顶级/i;
const forcedPower = args.includes('--power') || args.includes('--bold');
const isPower = args.includes('--standard') ? false : (forcedPower || LOUD.test(brief));
const powerInferred = isPower && !forcedPower;
const shouldRecord = args.includes('--record');

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
function loadLedger() {
  try { if (fs.existsSync(ledgerPath)) return JSON.parse(fs.readFileSync(ledgerPath, 'utf-8')); } catch {}
  return { recent: [] };
}

const ledger = loadLedger();
const recentStyles = ledger.recent.slice(-5).map((r) => r.style);
const seed = hashStr(brief + (isPower ? ':POWER' : '') + ':' + ledger.recent.length);

const energetic = isPower ? STYLES.filter((s) => s.energy === 'loud') : STYLES;
const freshStyles = energetic.filter((s) => !recentStyles.includes(s.id));
const pool = freshStyles.length >= 3 ? freshStyles : energetic;
const primary = pool[seed % pool.length];
// Pick 3 more candidates that are FAR from the primary (Style Distance Law: >=4 of 6 fingerprint axes differ)
const AXES = ['polarity', 'composition', 'type', 'motion', 'material', 'palette'];
const dist = (x, y) => AXES.filter((k) => (x.fingerprint || {})[k] !== (y.fingerprint || {})[k]).length;
const candidates = [primary];
const far = STYLES.filter((c) => c.id !== primary.id).map((c, i) => ({ c, d: dist(primary, c), r: hashStr(c.id + seed) })).sort((p, q) => q.d - p.d || p.r - q.r);
for (const { c } of far) {
  if (candidates.length >= 4) break;
  if (candidates.every((x) => dist(x, c) >= 4) || candidates.length < 2) candidates.push(c);
}
for (const { c } of far) if (candidates.length < 4 && !candidates.includes(c)) candidates.push(c);
const layout = { id: primary.fingerprint?.composition || 'custom', desc: primary.heroAnatomy };

const contract = {
  mode: isPower ? `POWER MODE${powerInferred ? ' (inferred from the brief — no need to ask the user)' : ''}` : 'STANDARD MODE',
  brief,
  dials: isPower
    ? { DESIGN_VARIANCE: 8, MOTION_INTENSITY: 8, VISUAL_DENSITY: 5 }
    : { DESIGN_VARIANCE: 6, MOTION_INTENSITY: 7, VISUAL_DENSITY: 5 },
  hero_layout: layout,
  recommended_style: primary,
  preview_candidates: candidates.map((c) => ({ id: c.id, name: c.name, en: c.en, polarity: c.polarity, world: c.world, set_piece: c.set_piece, specimen: path.join(__dirname, '..', c.specimen) })),
  style_spec: { world: primary.world, material: primary.material, set_piece: primary.set_piece, voice: primary.voice, never: primary.never, mobile: primary.mobile, signatures: (primary.signatures || []).map((x) => x.label), specimen: path.join(__dirname, '..', primary.specimen) },
  preview_command: ['node', JSON.stringify(path.join(__dirname, 'preview-styles.mjs')), '--title', JSON.stringify(brief.replace(/["`$\\\n\r]/g, ' ').trim().slice(0, 28) || 'preview'), '--styles', candidates.map((c) => c.id).join(','), '--out', 'style-preview.html'].join(' '),
  verify_commands: [`node ${JSON.stringify(path.join(__dirname, 'style-check.mjs'))} <page.html> --style ${primary.id}`, `node ${JSON.stringify(path.join(__dirname, 'slop-check.mjs'))} <target>`, `node ${JSON.stringify(path.join(__dirname, 'qa.mjs'))} <page.html> --viewports 390x844,1440x900`],
  next: 'READ style_spec.specimen first and build a NEW page in that world (new domain, new copy) — never recolour another style. Ask the user to pick a style ONLY if they named none AND the choice is expensive to redo; otherwise lock recommended_style, write a 6-line Goal, and build. Re-read references/13 (responsive) before laying out.',
};

if (args.includes('--check')) {
  const req = ['id', 'archetype', 'name', 'polarity', 'bg', 'surface', 'ink', 'muted', 'accent', 'navTopology', 'heroAnatomy', 'gridGrammar', 'motion', 'artType', 'fingerprint', 'signatures', 'specimen'];
  const ids = new Set(); const problems = [];
  for (const st of STYLES) {
    if (ids.has(st.id)) problems.push(`duplicate id ${st.id}`); ids.add(st.id);
    for (const k of req) if (!st[k]) problems.push(`${st.id}: missing ${k}`);
    for (const k of ['bg', 'surface', 'ink', 'muted', 'accent']) if (st[k] && !/^(#[0-9a-f]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\))$/i.test(st[k])) problems.push(`${st.id}: ${k} is not a hex colour (${st[k]})`);
  }
  for (const st of STYLES) if (!fs.existsSync(path.join(__dirname, '..', st.specimen))) problems.push(`${st.id}: specimen missing ${st.specimen}`);
  const archetypes = new Set(STYLES.map((x) => x.archetype));
  if (problems.length) { console.error('Art-Direction Dealer: FAILED\n  ' + problems.join('\n  ')); process.exit(1); }
  console.log(`Taste Engine Art-Direction Dealer: OK (${STYLES.length} styles · ${archetypes.size} archetypes · dealt=${primary.id}, layout=${layout.id}, power=${isPower}).`);
  process.exit(0);
}
if (shouldRecord) {
  ledger.recent.push({ at: new Date().toISOString(), style: primary.id, layout: layout.id });
  ledger.recent = ledger.recent.slice(-12);
  try { fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2), 'utf-8'); } catch {}
}
console.log(JSON.stringify(contract, null, 2));
