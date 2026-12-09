#!/usr/bin/env node
// Codex installs the plugin from the same catalogue as Claude Code, and reads
// `.codex-plugin/plugin.json` before the Claude manifest. It needs one of its
// own because, measured on codex-cli 0.169.0, it does not expand
// `${CLAUDE_PLUGIN_ROOT}` in an MCP server's arguments, sets no plugin-root
// variable for the server, and starts it in the session's folder. So a server
// finds the plugin at the place Codex installs it, which is fixed:
// `${CODEX_HOME:-~/.codex}/plugins/cache/<marketplace>/<plugin>/<version>`.
// Each server runs a few lines of Node (`lib/node-launch.mjs`) that work that
// folder out and start the script from it, so no shell is needed.
// The version is part of that path, so this file is written again whenever the
// version changes (`setVersion` in the publish run), and the smoke test fails
// when it is out of date.
//
//   node scripts/release/codex-manifest.mjs           write it
//   node scripts/release/codex-manifest.mjs --check   exit 1 when it is stale
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loaderArgs, loaderCode } from '../lib/node-launch.mjs';

export const CODEX_MANIFEST = '.codex-plugin/plugin.json';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const readJson = (root, file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));

/** The folder Codex installs this version into, as a JavaScript expression for `loaderCode`. */
export function codexRootCode(root = ROOT) {
  const plugin = readJson(root, '.claude-plugin/plugin.json');
  const marketplace = readJson(root, '.claude-plugin/marketplace.json').name;
  const parts = ['plugins', 'cache', marketplace, plugin.name, plugin.version].map((part) => {
    if (!/^[\w.@-]+$/u.test(part)) throw new Error(`Codex manifest: "${part}" cannot be part of the install path.`);
    return `'${part}'`;
  });
  return `p.join(process.env.CODEX_HOME||p.join(require('os').homedir(),'.codex'),${parts.join(',')})`;
}

const PREFIX = '${CLAUDE_PLUGIN_ROOT}/';

/** One Claude MCP server as a Codex one: the same script, from the Codex folder. */
function codexServer(name, server, code) {
  const [script, ...rest] = server.args;
  if (server.command !== 'node' || !script?.startsWith(PREFIX)) throw new Error(`Codex manifest: server "${name}" must run node ${PREFIX}<script>.`);
  // Codex passes a server only some of its environment; CODEX_HOME is named so
  // a person who moved Codex's folder still has the server find the plugin.
  return { command: 'node', args: loaderArgs(code, script.slice(PREFIX.length), ...rest), env_vars: ['CODEX_HOME'] };
}

export function codexManifest(root = ROOT) {
  const claude = readJson(root, '.claude-plugin/plugin.json');
  const code = loaderCode(codexRootCode(root), { CLAUDE_PLUGIN_ROOT: { raw: 'r' }, UA_AGENT: 'codex' });
  return {
    name: claude.name,
    version: claude.version,
    description: claude.description,
    author: claude.author,
    homepage: 'https://github.com/unify-apps/unifyapps-headless',
    repository: 'https://github.com/unify-apps/unifyapps-headless',
    license: 'MIT',
    skills: claude.skills,
    mcpServers: Object.fromEntries(Object.entries(claude.mcpServers).map(([name, server]) => [name, codexServer(name, server, code)])),
    interface: {
      displayName: 'UnifyApps Headless',
      shortDescription: 'Build UnifyApps solutions from Codex.',
      longDescription: claude.description,
      developerName: 'UnifyApps',
      category: 'Developer Tools',
      capabilities: ['Interactive', 'Read', 'Write', 'MCP'],
    },
  };
}

export const codexManifestText = (root = ROOT) => `${JSON.stringify(codexManifest(root), null, 2)}\n`;

export function writeCodexManifest(root = ROOT) {
  fs.mkdirSync(path.join(root, path.dirname(CODEX_MANIFEST)), { recursive: true });
  fs.writeFileSync(path.join(root, CODEX_MANIFEST), codexManifestText(root));
}

export function codexManifestIsCurrent(root = ROOT) {
  try { return fs.readFileSync(path.join(root, CODEX_MANIFEST), 'utf8') === codexManifestText(root); } catch { return false; }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    if (!codexManifestIsCurrent()) { console.error(`${CODEX_MANIFEST} is out of date: run node scripts/release/codex-manifest.mjs`); process.exit(1); }
  } else writeCodexManifest();
}
