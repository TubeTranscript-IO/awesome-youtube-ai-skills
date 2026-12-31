#!/usr/bin/env node
// Writes the copy of this plugin that Anthropic's directory follows: same name and version, minus the skills below.
//   node scripts/build-claude-directory.mjs <new or empty folder>
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const EXCLUDED = {
  'youtube-video-builder': 'Runs a package with npx (always held for a reviewer) and renders video, close to the AI video software the directory policy excludes.',
};

export function build(target) {
  const out = resolve(target);
  const inside = relative(root, out);
  if (!inside || !(inside.startsWith('..') || isAbsolute(inside)) || root.startsWith(out + sep)) throw new Error('Choose a folder outside the plugin.');
  if (existsSync(out) && readdirSync(out).length) throw new Error(`${out} is not empty.`);
  const skip = new Set(['.git', 'node_modules', '.env', 'transcripts', 'studio'].map(name => join(root, name)));
  cpSync(root, out, { recursive: true, filter: path => !skip.has(path) && basename(path) !== '.DS_Store' && !/[\\/]evals[\\/]results([\\/]|$)/.test(path) });
  for (const name of Object.keys(EXCLUDED)) rmSync(join(out, 'skills', name), { recursive: true });

  const total = readdirSync(join(root, 'skills'), { withFileTypes: true }).filter(entry => entry.isDirectory()).length;
  const left = total - Object.keys(EXCLUDED).length;
  const readme = join(out, 'README.md');
  let text = readFileSync(readme, 'utf8').replace(/\r\n/g, '\n');
  for (const name of Object.keys(EXCLUDED)) {
    text = text.replace(new RegExp(`### ${name}\\n[\\s\\S]*?(?=\\n##)`), '').split('\n').filter(line => !line.includes(name)).join('\n');
  }
  // The ClawHub steps run an unpinned npx package, which the directory blocks, and are for OpenClaw users only.
  text = text.replace(/## Install from ClawHub[\s\S]*?(?=\n## )/, '')
    .split('\n').filter(line => !line.includes('#install-from-clawhub-openclaw')).join('\n');
  text = text.replace(new RegExp(`\\b${total}( agent)? skills\\b`, 'g'), `${left}$1 skills`);
  writeFileSync(readme, text);
  const studio = join(out, 'skills', 'youtube-studio', 'SKILL.md');
  writeFileSync(studio, readFileSync(studio, 'utf8').split('\n').filter(line => !Object.keys(EXCLUDED).some(name => line.includes(name))).join('\n'));
  // Release notes and maintainer files stay in the main branch: they name the skills left out here.
  for (const path of ['CHANGELOG.md', 'RELEASING.md', 'package.json', 'scripts', 'tests', '.github']) rmSync(join(out, path), { recursive: true, force: true });
  return { out, skills: left };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.error('Usage: node scripts/build-claude-directory.mjs <new or empty folder>'); process.exit(1); }
  console.log(JSON.stringify(build(process.argv[2])));
}
