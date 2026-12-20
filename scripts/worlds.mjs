/**
 * Taste Engine — world loader (`worlds.mjs`)
 * The catalog (data/styles.json) plus worlds forged with forge.mjs --record (registry: $TASTE_WORLDS or
 * ~/.taste-engine-worlds.json). A forged world is usable by choose/style-check/deal like a catalog world, but it only
 * enters the registry after its genome worksheet validates.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const AXES = ['polarity', 'composition', 'type', 'motion', 'material', 'palette'];
export const registryPath = () => process.env.TASTE_WORLDS || path.join(os.homedir(), '.taste-engine-worlds.json');
export const catalog = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/styles.json'), 'utf-8'));
export function registry() { try { return JSON.parse(fs.readFileSync(registryPath(), 'utf-8')); } catch { return { worlds: [] }; } }
export function saveRegistry(r) { fs.mkdirSync(path.dirname(registryPath()), { recursive: true }); fs.writeFileSync(registryPath(), JSON.stringify(r, null, 1)); }
/** Catalog styles, then forged worlds (flagged invented:true). */
export function loadStyles({ invented = true } = {}) {
  const base = catalog().styles;
  if (!invented) return base;
  const ids = new Set(base.map((s) => s.id));
  return base.concat(registry().worlds.filter((w) => !ids.has(w.id)).map((w) => ({ ...w, invented: true })));
}
/** Exact axis distance (how the catalog has always measured it). */
export const distance = (a, b) => AXES.filter((k) => (a.fingerprint || {})[k] !== (b.fingerprint || {})[k]).length;
/** Strict distance: two axis tokens that share a meaningful word ("kraft-moss" / "kraft-pastel") count as the SAME axis. */
export function strictDistance(a, b) {
  const words = (t) => new Set(String(t || '').toLowerCase().split(/[^a-z0-9\u3400-\u9fff]+/).filter((w) => w.length >= 4));
  return AXES.filter((k) => {
    const x = (a.fingerprint || {})[k], y = (b.fingerprint || {})[k];
    if (x === y) return false;
    if (k === 'polarity') return true;
    const wx = words(x); for (const w of words(y)) if (wx.has(w)) return false;
    return true;
  }).length;
}
