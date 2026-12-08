// Every skill has valid frontmatter (name = folder, description within limits), and every script carries the
// version in package.json, since that version goes into the X-TubeTranscript-Client header the server validates.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { staleCopies } from '../scripts/sync-shared.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
// Windows checkouts with core.autocrlf=true have CRLF line endings; the checks below expect LF.
const read = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const problems = [];

/**
 * Skills published on ClawHub: its scanner compares `metadata.openclaw` with what the skill does, so the declaration
 * must match the bundled scripts. The API key is optional (Pro; the free path is the MCP sign-in), so it is declared in
 * `envVars` with `required: false` and never in `requires.env`, which would hide the skill from users without a key.
 */
function checkOpenClaw(name, front, description) {
  const found = [];
  if (!/^version: \S+$/m.test(front)) found.push(`${name}: ClawHub needs a version in the frontmatter`);
  const dir = join(root, 'skills', name);
  const block = (key, indent) => front.match(new RegExp(`^ {${indent}}${key}:\\n((?: {${indent + 2},}.*\\n?)*)`, 'm'))?.[1] ?? '';
  const requires = block('requires', 4);
  if (/^ {6}env:/m.test(requires)) found.push(`${name}: requires.env must stay empty (the API key is optional)`);
  if (/openclaw/i.test(block('bins', 6))) found.push(`${name}: requires.bins must not list openclaw`);
  const scripts = existsSync(join(dir, 'scripts')) ? readdirSync(join(dir, 'scripts')) : [];
  if (scripts.some(file => file.endsWith('.mjs')) && !/^ {8}- node$/m.test(requires)) found.push(`${name}: requires.bins must list node, which runs the bundled scripts`);
  if (!/^ {4}homepage: https:\/\/tubetranscript\.io\/youtube-transcript-mcp$/m.test(front)) found.push(`${name}: metadata.openclaw.homepage`);
  const envVars = block('envVars', 4);
  if (!/- name: TUBETRANSCRIPT_API_KEY\n +required: false\n/.test(envVars)) found.push(`${name}: envVars must declare TUBETRANSCRIPT_API_KEY with required: false`);
  // Every variable a bundled script reads, except the standard config-directory one, is declared.
  for (const file of scripts) {
    for (const [, variable] of read(join(dir, 'scripts', file)).matchAll(/\benv\.([A-Z][A-Z0-9_]+)/g)) {
      if (variable !== 'XDG_CONFIG_HOME' && !envVars.includes(`- name: ${variable}\n`)) found.push(`${name}: envVars must declare ${variable}, which scripts/${file} reads`);
    }
  }
  // Narrow trigger, and wording rules for listings: no model name, no superlatives.
  if (/even if/i.test(description)) found.push(`${name}: the description must not ask to run when the user did not mention a video`);
  for (const word of [/whisper/i, /\bbest\b/i, /#1/, /unlimited/i, /100%/]) {
    if (word.test(description)) found.push(`${name}: the description must not say ${word}`);
  }
  const references = existsSync(join(dir, 'references')) ? readdirSync(join(dir, 'references')).map(f => `references/${f}`) : [];
  for (const file of ['SKILL.md', ...references]) {
    if (/\$\d/.test(read(join(dir, file)))) found.push(`${name}/${file}: no price literals, link the pricing page`);
  }
  const ignore = join(dir, '.clawhubignore');
  if (!existsSync(ignore) || !/^evals\/$/m.test(read(ignore))) found.push(`${name}: .clawhubignore must leave out evals/`);
  // The behaviours the narrow trigger promises are covered by eval cases.
  for (const evalCase of ['mcp-connected-saves-file', 'unrelated-question-no-trigger', 'not-connected-free-path']) {
    if (!existsSync(join(dir, 'evals', evalCase, 'case.yaml'))) found.push(`${name}: missing eval case ${evalCase}`);
  }
  return found;
}

for (const name of readdirSync(join(root, 'skills'))) {
  const skill = read(join(root, 'skills', name, 'SKILL.md'));
  const front = skill.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
  const field = key => front.match(new RegExp(`^${key}: (.+)$`, 'm'))?.[1]?.trim();
  if (field('name') !== name) problems.push(`${name}: frontmatter name must be "${name}"`);
  const description = field('description') ?? '';
  if (description.length < 50 || description.length > 1024) problems.push(`${name}: description must be 50-1024 characters`);
  if (!/^[a-z0-9-]{1,32}$/.test(name)) problems.push(`${name}: folder name must match the client tag pattern`);
  // ClawHub reads `version` from the frontmatter; when a skill has one it follows the package version.
  const skillVersion = field('version');
  if (skillVersion && skillVersion !== version) problems.push(`${name}: frontmatter version must be ${version}`);
  if (/^ {2}openclaw:$/m.test(front)) problems.push(...checkOpenClaw(name, front, description));
  const scripts = join(root, 'skills', name, 'scripts');
  if (existsSync(scripts)) {
    for (const file of readdirSync(scripts)) {
      const source = readFileSync(join(scripts, file), 'utf8');
      if (!source.includes(`const VERSION = '${version}';`)) problems.push(`${name}/scripts/${file}: VERSION must be ${version}`);
      if (/from ['"](?!node:)/.test(source)) problems.push(`${name}/scripts/${file}: only node: imports are allowed`);
    }
  }
}
// The README is the directory people and answer engines read: every skill needs its own section with an install
// command, the skill count it states must be right, and it must not list a skill that does not exist.
const readme = read(join(root, 'README.md'));
const names = readdirSync(join(root, 'skills'));
for (const name of names) {
  if (!readme.includes(`\n### ${name}\n`)) problems.push(`README.md: missing a "### ${name}" section`);
  if (!readme.includes(`--skill ${name}\n`)) problems.push(`README.md: missing "npx skills add ... --skill ${name}"`);
}
for (const [, listed] of readme.matchAll(/--skill ([a-z0-9-]+)/g)) {
  if (!names.includes(listed)) problems.push(`README.md: lists "${listed}", which is not in skills/`);
}
const stated = readme.match(/^(\d+) agent skills/m)?.[1];
if (Number(stated) !== names.length) problems.push(`README.md: says ${stated} agent skills, skills/ has ${names.length}`);
// Skills install one folder at a time, so a shared script is copied into each skill that runs it (scripts/sync-shared.mjs).
for (const { source, copy } of staleCopies()) problems.push(`${copy} differs from ${source}: run npm run sync`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('skills ok');
