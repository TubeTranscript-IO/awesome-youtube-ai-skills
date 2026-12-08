// Builds a throwaway plugin folder for `claude plugin eval` with one skill and its eval cases, the way a user who
// installed only that skill (ClawHub, `npx skills add --skill <name>`) has it: the Claude plugin manifest (for the MCP
// server the mocks stand in for), skills/<name>/ without evals, and the cases in evals/ (the eval CLI refuses an eval
// directory inside skills/).
//
//   node scripts/eval-layout.mjs <skill> <out-dir>
//   cd <out-dir> && claude plugin eval . --runs 3 --allow-tools Write Edit --no-publish
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const [name, out] = process.argv.slice(2);
if (!name || !out) {
  console.error('Usage: node scripts/eval-layout.mjs <skill> <out-dir>');
  process.exit(1);
}
const skill = join(root, 'skills', name);
if (!existsSync(join(skill, 'evals'))) {
  console.error(`skills/${name}/evals does not exist`);
  process.exit(1);
}
const target = resolve(out);
const inside = relative(root, target);
if (!inside || (!inside.startsWith('..') && !isAbsolute(inside))) {
  console.error('Choose an output folder outside the package.');
  process.exit(1);
}
if (existsSync(target) && readdirSync(target).length) {
  console.error(`${target} is not empty`);
  process.exit(1);
}
mkdirSync(target, { recursive: true });
cpSync(join(root, '.claude-plugin', 'plugin.json'), join(target, '.claude-plugin', 'plugin.json'));
cpSync(join(root, 'assets'), join(target, 'assets'), { recursive: true });
const evals = join(skill, 'evals');
cpSync(skill, join(target, 'skills', name), { recursive: true, filter: path => path !== evals && !path.startsWith(evals + sep) });
cpSync(join(skill, 'evals'), join(target, 'evals'), { recursive: true });
rmSync(join(target, 'evals', 'results'), { recursive: true, force: true });
console.log(`${target}: skills/${name} and its eval cases`);
