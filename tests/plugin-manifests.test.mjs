// The plugin manifests for Claude, Codex/ChatGPT and Antigravity describe one plugin: same name and version as
// package.json, one MCP server at the single TubeTranscript endpoint, signed in with OAuth, and no credential of any
// kind in a manifest (no API key, header, env variable or user-prompted secret). Formats: see
// .10x/decisions/architect/agent-plugin-bundle.md in the main repository.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const NAME = 'tubetranscript';
const MCP_URL = 'https://tubetranscript.io/api/mcp';
const text = path => readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');
const json = path => JSON.parse(text(path));
const { version } = json('package.json');

const MANIFESTS = {
  claude: '.claude-plugin/plugin.json',
  claudeMarketplace: '.claude-plugin/marketplace.json',
  portable: 'plugin.json',
  portableMcp: 'mcp.json',
  codexMarketplace: '.agents/plugins/marketplace.json',
  antigravity: '.antigravity-plugin/plugin.json',
  antigravityMcp: 'mcp_config.json',
};

test('every manifest is valid JSON', () => {
  for (const path of Object.values(MANIFESTS)) assert.doesNotThrow(() => json(path), `${path} must parse`);
});

test('the plugin manifests share the name and the package.json version', () => {
  for (const path of [MANIFESTS.claude, MANIFESTS.portable, MANIFESTS.antigravity]) {
    const manifest = json(path);
    assert.equal(manifest.name, NAME, `${path}: name`);
    assert.equal(manifest.version, version, `${path}: version must be ${version}`);
    assert.ok(manifest.description?.length >= 50, `${path}: description`);
    assert.equal(manifest.license, 'MIT', `${path}: license`);
    assert.ok(manifest.author?.name, `${path}: author.name`);
    assert.match(manifest.name, /^[a-z0-9]+(-[a-z0-9]+)*$/, `${path}: kebab-case name`);
  }
});

test('Claude manifest and marketplace: plugin at the repository root, inline http MCP server, no userConfig', () => {
  const manifest = json(MANIFESTS.claude);
  // The Claude directory blocks a remote server whose type is not http, sse or ws, so Claude gets its own inline entry.
  assert.deepEqual(manifest.mcpServers, { [NAME]: { type: 'http', url: MCP_URL } });
  assert.equal(manifest.userConfig, undefined, 'no credential prompt: the MCP server signs in with OAuth');
  assert.deepEqual(manifest.network?.hosts, ['tubetranscript.io']);
  assert.ok(existsSync(join(root, manifest.icon)), 'icon file exists');
  const marketplace = json(MANIFESTS.claudeMarketplace);
  assert.equal(marketplace.name, NAME);
  assert.ok(marketplace.owner?.name, 'owner.name is required');
  assert.equal(marketplace.plugins.length, 1);
  const [entry] = marketplace.plugins;
  assert.equal(entry.name, NAME, 'entry name = manifest name');
  assert.equal(entry.source, './');
  assert.equal(entry.version, undefined, 'version lives in plugin.json only (plugin.json wins, a second copy only warns)');
});

test('Codex/ChatGPT: portable manifest and repo marketplace', () => {
  const manifest = json(MANIFESTS.portable);
  assert.equal(manifest.$schema, 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
  const ui = manifest.extensions?.['com.openai']?.interface;
  assert.equal(ui?.displayName, 'TubeTranscript');
  assert.ok(existsSync(join(root, ui.logo)), 'interface.logo exists');
  assert.equal(manifest.extensions['com.openai'].hooks, undefined, 'hooks make a plugin ineligible for the public directory');
  assert.equal(manifest.extensions['com.openai'].apps, undefined, '.app.json mappings cannot be submitted');
  const marketplace = json(MANIFESTS.codexMarketplace);
  assert.equal(marketplace.plugins.length, 1);
  const [entry] = marketplace.plugins;
  assert.equal(entry.name, NAME);
  // OpenAI docs: "source": "url" when the plugin lives at the repository root.
  assert.deepEqual(entry.source, { source: 'url', url: 'https://github.com/TubeTranscript-IO/awesome-youtube-ai-skills.git' });
  assert.ok(entry.policy?.installation && entry.policy?.authentication && entry.category, 'policy and category are required');
});

test('Antigravity manifest has the Marketplace fields and only keys its schema allows', () => {
  const manifest = json(MANIFESTS.antigravity);
  const allowed = ['$schema', 'name', 'displayName', 'description', 'version', 'disabled', 'logo', 'suggestedPrompts', 'skills',
    'author', 'homepage', 'repository', 'license', 'keywords', 'extensions'];
  for (const key of Object.keys(manifest)) assert.ok(allowed.includes(key), `${MANIFESTS.antigravity}: unknown key ${key}`);
  for (const key of ['displayName', 'description', 'version', 'logo', 'author']) assert.ok(manifest[key], `${key} is required by the Marketplace`);
  assert.ok(manifest.suggestedPrompts.length >= 1 && manifest.suggestedPrompts.length <= 3, 'up to 3 suggested prompts');
  assert.ok(existsSync(join(root, manifest.logo)), 'logo exists');
  assert.ok(!/^(antigravity|gemini|claude|cursor)/i.test(manifest.displayName), 'displayName must not lead with a host product');
});

test('one MCP server, the single endpoint, OAuth only: no header, env, variable or secret', () => {
  const servers = [
    [MANIFESTS.claude, json(MANIFESTS.claude).mcpServers, 'url'],
    [MANIFESTS.portableMcp, json(MANIFESTS.portableMcp).mcpServers, 'url'],
    [MANIFESTS.antigravityMcp, json(MANIFESTS.antigravityMcp).mcpServers, 'serverUrl'],
  ];
  for (const [path, map, urlKey] of servers) {
    assert.deepEqual(Object.keys(map), [NAME], `${path}: exactly one server named ${NAME}`);
    const server = map[NAME];
    assert.equal(server[urlKey], MCP_URL, `${path}: ${urlKey}`);
    for (const key of ['headers', 'headersHelper', 'env', 'variables', 'command', 'args', 'bearer_token_env_var']) {
      assert.equal(server[key], undefined, `${path}: ${key} is not allowed`);
    }
  }
  const portable = json(MANIFESTS.portableMcp).mcpServers[NAME];
  // Only type and url: Codex 0.173 drops a server with any other key ("unknown field `extensions`") and the Agent
  // Plugins 1.0.0 schema rejects it. OAuth comes from discovery + DCR.
  assert.deepEqual(portable, { type: 'streamable-http', url: MCP_URL });
  assert.equal(json(MANIFESTS.antigravityMcp).mcpServers[NAME].oauth, undefined, 'Antigravity registers its client itself (DCR)');
});

test('no credentials or second MCP declaration anywhere in the plugin bundle', () => {
  for (const path of Object.values(MANIFESTS)) {
    const body = text(path);
    for (const pattern of [/tt_live_/, /Bearer/i, /Authorization/i, /\$\{/, /TUBETRANSCRIPT_API_KEY/, /clientSecret/i]) {
      assert.doesNotMatch(body, pattern, `${path} must not contain ${pattern}`);
    }
  }
  // .mcp.json would be loaded by Claude on top of mcp.json; .app.json and hooks block Codex directory submission.
  for (const path of ['.mcp.json', '.app.json', 'hooks.json', 'hooks/hooks.json']) {
    assert.ok(!existsSync(join(root, path)), `${path} must not exist`);
  }
});

test('README documents plugin installs, every network destination and the trademark notice', () => {
  const readme = text('README.md');
  for (const line of [
    '/plugin marketplace add TubeTranscript-IO/awesome-youtube-ai-skills',
    '/plugin install tubetranscript@tubetranscript',
    'codex plugin marketplace add TubeTranscript-IO/awesome-youtube-ai-skills',
    'agy plugin install https://github.com/TubeTranscript-IO/awesome-youtube-ai-skills',
    '## Network destinations',
    'Not affiliated with YouTube or Google',
  ]) assert.ok(readme.includes(line), `README.md must include "${line}"`);
});

test('README leads with the one-skill install and documents ClawHub (OpenClaw)', () => {
  const readme = text('README.md');
  const contents = readme.indexOf('## Contents');
  assert.ok(contents > 0, 'README has a ## Contents heading');
  const top = readme.slice(0, contents);
  assert.ok(top.includes('npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill tubetranscript\n'),
    'the single-skill install comes before the table of contents');
  for (const line of [
    '## Install from ClawHub (OpenClaw)',
    'npx clawhub@latest install tubetranscript',
    `openclaw mcp set tubetranscript '{"url":"${MCP_URL}","transport":"streamable-http","auth":"oauth"}'`,
    'openclaw mcp login tubetranscript',
    'MIT-0',
  ]) assert.ok(readme.includes(line), `README.md must include "${line}"`);
  // Every script that can send the API key is listed under Network destinations, the ClawHub copy included.
  const network = readme.slice(readme.indexOf('## Network destinations'));
  for (const script of ['youtube-transcript/scripts/transcript.mjs', 'tubetranscript/scripts/transcript.mjs', 'tubetranscript-setup/scripts/setup.mjs']) {
    assert.ok(network.includes(script), `Network destinations must name ${script}`);
  }
});

test('the bundled skill is the one ClawHub package: no OpenClaw metadata in other skills', () => {
  // ClawHub publishes skills/tubetranscript as is; the other skills stay in the plugin and the skills CLI only.
  for (const name of readdirSync(join(root, 'skills'))) {
    const skill = text(`skills/${name}/SKILL.md`);
    assert.equal(/^ {2}openclaw:$/m.test(skill), name === NAME, `${name}: metadata.openclaw only in skills/${NAME}`);
  }
  assert.ok(existsSync(join(root, 'skills', NAME, '.clawhubignore')), 'skills/tubetranscript/.clawhubignore');
});

test('README is a listing description: one endpoint, no price literals, no env credential in examples', () => {
  const readme = text('README.md');
  assert.ok(!readme.includes('/api/mcp/tools'), 'one endpoint: no /api/mcp/tools');
  assert.ok(!/\b2 MCP servers\b/.test(readme), 'one MCP server');
  assert.doesNotMatch(readme, /\$\d/, 'no price literals: link https://tubetranscript.io/pricing');
  assert.ok(!readme.includes('Enterprise $'), 'no plan prices');
  assert.doesNotMatch(readme, /Bearer \$/, 'no example that sends a credential read from the environment');
  assert.ok(readme.includes('https://tubetranscript.io/pricing'), 'links the pricing page');
});
