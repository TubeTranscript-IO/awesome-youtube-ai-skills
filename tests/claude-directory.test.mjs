// The copy for Anthropic's directory leaves out the excluded skills everywhere and keeps the same identity.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, EXCLUDED } from '../scripts/build-claude-directory.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const files = dir => readdirSync(dir).flatMap(name => { const path = join(dir, name); return statSync(path).isDirectory() ? files(path) : [path]; });

test('directory copy: excluded skills are gone, the rest and the version are unchanged', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'tt-directory-')), 'plugin');
  build(out);
  const skills = readdirSync(join(root, 'skills'));
  assert.deepEqual(readdirSync(join(out, 'skills')), skills.filter(name => !(name in EXCLUDED)));
  for (const path of files(out).filter(path => /\.(md|json|mjs)$/.test(path))) {
    assert.doesNotMatch(readFileSync(path, 'utf8'), new RegExp([...Object.keys(EXCLUDED), 'hyperframes', '\\bnpx (?!skills\\b)'].join('|'), 'i'), path);
  }
  assert.match(readFileSync(join(out, 'README.md'), 'utf8'), new RegExp(`^${skills.length - Object.keys(EXCLUDED).length} agent skills`, 'm'));
  assert.doesNotMatch(readFileSync(join(out, 'README.md'), 'utf8'), /clawhub-openclaw/, 'no link to a removed section');
  assert.equal(readFileSync(join(out, '.claude-plugin/plugin.json'), 'utf8'), readFileSync(join(root, '.claude-plugin/plugin.json'), 'utf8'));
  assert.ok(existsSync(join(out, 'LICENSE')));
  assert.throws(() => build(out), /not empty/);
  assert.throws(() => build(join(root, 'dist')), /outside/);
  rmSync(dirname(out), { recursive: true });
});
