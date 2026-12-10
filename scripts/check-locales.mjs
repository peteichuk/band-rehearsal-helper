// Checks that every src/locales/*.json has exactly the same keys, in the same
// order, as uk.json (the reference) — see .claude/skills/app-i18n/SKILL.md.
// Exits with code 1 on any mismatch, so it can run in CI or a git hook.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../src/locales/', import.meta.url));
const REFERENCE = 'uk.json';

const read = file => {
  const text = readFileSync(dir + file, 'utf8');
  return { keys: Object.keys(JSON.parse(text)), lines: text.split('\n').length };
};

const ref = read(REFERENCE);
const files = readdirSync(dir)
  .filter(f => f.endsWith('.json') && f !== REFERENCE)
  .sort();

let ok = true;
for (const file of files) {
  const { keys, lines } = read(file);
  const missing = ref.keys.filter(k => !keys.includes(k));
  const extra = keys.filter(k => !ref.keys.includes(k));
  const problems = [];
  if (missing.length) problems.push(`missing: ${JSON.stringify(missing)}`);
  if (extra.length) problems.push(`extra: ${JSON.stringify(extra)}`);
  if (!missing.length && !extra.length) {
    const firstMismatch = keys.findIndex((k, i) => k !== ref.keys[i]);
    if (firstMismatch !== -1)
      problems.push(
        `order differs from ${REFERENCE} at key ${JSON.stringify(keys[firstMismatch])}`
      );
  }
  if (lines !== ref.lines) problems.push(`${lines} lines vs ${ref.lines} in ${REFERENCE}`);

  if (problems.length) {
    ok = false;
    console.error(`✗ ${file}\n  ${problems.join('\n  ')}`);
  } else {
    console.log(`✓ ${file}`);
  }
}

console.log(ok ? `All ${files.length} locales match ${REFERENCE} (${ref.keys.length} keys).` : '');
process.exit(ok ? 0 : 1);
