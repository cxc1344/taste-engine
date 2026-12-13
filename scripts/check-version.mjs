import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const json = (file) => JSON.parse(read(file));
const { version } = json('package.json');
const mismatches = [];

if (typeof version !== 'string' || !/^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(version)) {
  console.error('package.json: expected a release version, got ' + JSON.stringify(version));
  process.exit(1);
}

function check(file, actual) {
  if (actual !== version) {
    mismatches.push(file + ': expected ' + version + ', got ' + (actual ?? '(missing)'));
  }
}

const skill = 'skills/taste-engine/SKILL.md';
const frontmatter = read(skill).match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
check(skill, frontmatter?.match(/^version:[ \t]*([^\r\n]+)/m)?.[1].trim());
check('.claude-plugin/plugin.json', json('.claude-plugin/plugin.json').version);
for (const file of ['.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json']) {
  check(file, json(file).plugins?.find((plugin) => plugin.name === 'taste-engine')?.version);
}
for (const file of ['README.md', 'README.zh-CN.md']) {
  check(file + ' (version badge)', read(file).match(/\/badge\/Version-(.+?)-[\da-f]{6}\.svg/i)?.[1]);
  check(file + ' (release heading)', read(file).match(/^> \*\*v([^*]+)\*\*/m)?.[1]);
}

if (mismatches.length) {
  console.error('Taste Engine version mismatch:\n' + mismatches.join('\n'));
  process.exit(1);
}

console.log('Taste Engine version metadata is consistent (v' + version + ').');
