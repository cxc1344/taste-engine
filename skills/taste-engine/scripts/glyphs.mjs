#!/usr/bin/env node
/**
 * Taste Engine — bundled-font glyph coverage (`glyphs.mjs`)
 * Reads the cmap of every bundled WOFF2 (brotli is built into Node; no dependencies) so a page can be checked
 * for characters the bundled fonts cannot draw (tofu boxes on machines without a system CJK font).
 *   node glyphs.mjs --family "Noto Serif SC" --text "皮影戏"     prints the characters that family lacks
 *   import { familyCoverage, missingFor } from './glyphs.mjs'
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const FD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'fonts');
const TAGS = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];

/** Returns a Set of code points mapped by the font's cmap. */
export function woff2Cmap(file) {
  const b = fs.readFileSync(file);
  if (b.toString('latin1', 0, 4) !== 'wOF2') throw new Error('not WOFF2: ' + file);
  const numTables = b.readUInt16BE(12), compressed = b.readUInt32BE(20);
  let p = 48;
  const base128 = () => { let v = 0; for (let i = 0; i < 5; i++) { const x = b[p++]; v = v * 128 + (x & 127); if (!(x & 128)) return v; } throw new Error('bad UIntBase128'); };
  const dir = [];
  for (let i = 0; i < numTables; i++) {
    const flags = b[p++]; let tag = TAGS[flags & 63];
    if ((flags & 63) === 63) { tag = b.toString('latin1', p, p + 4); p += 4; }
    const version = (flags >> 6) & 3, orig = base128();
    const transformed = (tag === 'glyf' || tag === 'loca') ? version === 0 : version !== 0;
    const len = transformed ? base128() : orig;
    dir.push({ tag, len });
  }
  const data = zlib.brotliDecompressSync(b.subarray(p, p + compressed));
  let off = 0; const cmapAt = dir.findIndex((t) => t.tag === 'cmap');
  for (let i = 0; i < cmapAt; i++) off += dir[i].len;
  const c = data.subarray(off, off + dir[cmapAt].len);
  const n = c.readUInt16BE(2), set = new Set();
  for (let i = 0; i < n; i++) {
    const so = c.readUInt32BE(4 + i * 8 + 4), fmt = c.readUInt16BE(so);
    if (fmt === 4) {
      const segX2 = c.readUInt16BE(so + 6), ends = so + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
      for (let s = 0; s < segX2 / 2; s++) {
        const end = c.readUInt16BE(ends + s * 2), start = c.readUInt16BE(starts + s * 2), delta = c.readInt16BE(deltas + s * 2), ro = c.readUInt16BE(ranges + s * 2);
        for (let cp = start; cp <= end && cp !== 0xffff; cp++) {
          let g;
          if (ro === 0) g = (cp + delta) & 0xffff;
          else { const gi = ranges + s * 2 + ro + (cp - start) * 2; g = c.readUInt16BE(gi); if (g) g = (g + delta) & 0xffff; }
          if (g) set.add(cp);
        }
      }
    } else if (fmt === 12) {
      const groups = c.readUInt32BE(so + 12);
      for (let g = 0; g < groups; g++) { const a = c.readUInt32BE(so + 16 + g * 12), z = c.readUInt32BE(so + 20 + g * 12); for (let cp = a; cp <= z; cp++) set.add(cp); }
    }
  }
  return set;
}

let cache = null;
/** family name → Set of code points (union over every bundled weight/style). */
export function familyCoverage() {
  if (cache) return cache;
  cache = new Map();
  const css = fs.readFileSync(path.join(FD, 'fonts.css'), 'utf-8');
  for (const m of css.matchAll(/font-family:"([^"]+)"[^}]*?url\((files\/[\w.-]+\.woff2)\)/g)) {
    const set = cache.get(m[1]) || new Set();
    try { for (const cp of woff2Cmap(path.join(FD, m[2]))) set.add(cp); } catch {}
    cache.set(m[1], set);
  }
  return cache;
}

export const isCJK = (cp) => (cp >= 0x2e80 && cp <= 0x9fff) || (cp >= 0xf900 && cp <= 0xfaff) || (cp >= 0xff00 && cp <= 0xffef) || (cp >= 0x3000 && cp <= 0x303f) || (cp >= 0x20000 && cp <= 0x2ffff);

/** Given a CSS font-family stack and text, return characters no bundled family in the stack can draw. */
export function missingFor(stack, text) {
  const cov = familyCoverage();
  const fams = String(stack).split(',').map((f) => f.trim().replace(/^["']|["']$/g, '')).filter((f) => cov.has(f));
  const miss = new Set();
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp < 0x80 || /\s/.test(ch)) continue;
    if (!fams.some((f) => cov.get(f).has(cp))) miss.add(ch);
  }
  return [...miss];
}

if (process.argv[1] && process.argv[1].endsWith('glyphs.mjs')) {
  const a = process.argv.slice(2), v = (f) => { const i = a.indexOf(f); return i > -1 ? a[i + 1] : null; };
  if (a.includes('--list')) { for (const [k, s] of familyCoverage()) console.log(k.padEnd(22), s.size, 'code points'); process.exit(0); }
  const fam = v('--family'), text = v('--text');
  if (!fam || text == null) { console.error('usage: glyphs.mjs --family "<stack>" --text "<text>" | --list'); process.exit(2); }
  const m = missingFor(fam, text);
  console.log(m.length ? 'missing: ' + m.join('') : 'all characters covered');
  process.exit(m.length ? 1 : 0);
}
