import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Taste Engine Native OpenCode Plugin
 * Hooks into OpenCode `session.idle` to report the deterministic anti-slop Finish Gate
 * across modified UI files without requiring bash Stop hooks.
 */
function resolveChecker(cwd) {
  const candidates = [
    path.join(cwd, '.opencode/skills/taste-engine/scripts/slop-check.mjs'),
    path.join(cwd, '.agents/skills/taste-engine/scripts/slop-check.mjs'),
    path.join(cwd, 'skills/taste-engine/scripts/slop-check.mjs'),
    path.join(process.env.HOME || '', '.config/opencode/skills/taste-engine/scripts/slop-check.mjs'),
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

export const TasteEnginePlugin = async ({ directory }) => {
  const cwd = directory || process.cwd();
  return {
    'session.idle': async () => {
      const checker = resolveChecker(cwd);
      if (!checker) return;
      try {
        execFileSync(process.execPath, [checker, '--hook'], { cwd, stdio: 'inherit' });
      } catch (err) {
        console.error('[taste-engine] Anti-slop gate reported violations. Fix ERROR findings before shipping.');
      }
    },
  };
};

export default TasteEnginePlugin;
