/**
 * What Kiro reads of this plugin, written into Kiro's own home (`~/.kiro`).
 *
 * Kiro has no plugin that carries all four, so each goes where Kiro looks for
 * it, under a name that starts with `ua-` so that nothing of the person's own
 * is taken for ours:
 *
 *   settings/mcp.json     the tenant servers, as `ua-<server>`, merged into the
 *                         person's own file
 *   skills/ua-<name>/     one folder per skill, typed as `/ua-<name>`
 *   agents/ua-<name>.json the builders, each given only its own servers
 *   hooks/…json           the builder guard and the session hooks
 *
 * A Kiro "power" bundles skills and servers too, and was tried first: installed
 * from a folder with `kiro-cli powers install`, none of its skills, servers or
 * instructions reached a `kiro-cli chat` session (kiro-cli 3.8.1).
 *
 * Kiro IDE reads the same servers, skills and agents. It reads hooks only from
 * a project's own `.kiro/hooks`, so there the builders run without the guard.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pluginAgents, pluginServers, pluginSkills, portableSkill } from './agent-targets.mjs';
import { GUARDED_MATCHER, KIRO_PREFIX, SUBAGENT_TOOL } from '../kiro/host-events.mjs';
import { nodeCommand, nodeInvocation } from '../lib/node-launch.mjs';

export const kiroHome = () => path.join(os.homedir(), '.kiro');
const MARKER = 'UnifyApps Headless. Written by its installer; edits are replaced on the next install.';
const SKILL_MARKER = '.unifyapps-headless';
const HOOKS_FILE = 'unifyapps-headless.json';
/** Kiro hides a skill whose description is longer than this. */
const MAX_DESCRIPTION = 1024;

const kiroName = (name) => (name.startsWith(KIRO_PREFIX) ? name : `${KIRO_PREFIX}${name}`);

function writeFile(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // A person's file may be a link into their own dotfiles, and may be private:
  // the text goes to the file the link names, and keeps the mode it had.
  let target = file, mode;
  try { target = fs.realpathSync(file); mode = fs.statSync(target).mode & 0o777; } catch { /* new */ }
  const temp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(temp, text, mode === undefined ? {} : { mode });
  fs.renameSync(temp, target);
}

// ── The MCP servers ──────────────────────────────────────────────────────────

const mcpFile = (home) => path.join(home, 'settings', 'mcp.json');
const isOurs = (name, server) => name.startsWith(KIRO_PREFIX) && (server?.args ?? []).some((arg) => String(arg).endsWith('mcp-bridge.mjs'));

/** The servers as Kiro holds them, each started by Node (`nodeCommand`) from `pluginRoot`, with no shell. */
export function kiroServers(pluginRoot, servers = pluginServers(), command = nodeCommand()) {
  const script = (file) => path.join(pluginRoot, 'scripts', file);
  return Object.fromEntries(servers.map(([name]) => [kiroName(name),
    { command, args: [script('mcp-bridge.mjs'), `/mcp/${name}`] }]));
}

/** A person's `mcp.json` with this plugin's servers put in, replaced or (`ours` null) taken out. */
export function mcpWithServers(text, ours) {
  const config = String(text ?? '').trim() ? JSON.parse(text) : {};
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('mcp.json does not hold an object');
  const kept = Object.fromEntries(Object.entries(config.mcpServers ?? {}).filter(([name, server]) => !isOurs(name, server)));
  return `${JSON.stringify({ ...config, mcpServers: { ...kept, ...(ours ?? {}) } }, null, 2)}\n`;
}

function writeServers(home, ours) {
  const file = mcpFile(home);
  let text = '';
  try { text = fs.readFileSync(file, 'utf8'); } catch { if (!ours) return; }
  writeFile(file, mcpWithServers(text, ours));
}

// ── The skills ───────────────────────────────────────────────────────────────

/** A SKILL.md as Kiro lists it: named as its folder, with a description Kiro will show. */
export function kiroSkill(text, name) {
  const portable = portableSkill(text);
  if (!portable) return null;
  return portable
    .replace(/^name:.*$/mu, `name: ${name}`)
    .replace(/^(description:\s*)(.+)$/mu, (line, key, value) => (line.length - key.length > MAX_DESCRIPTION
      ? `${key}${JSON.stringify(`${value.replace(/^["']|["']$/gu, '').slice(0, MAX_DESCRIPTION - 30).trimEnd()}…`)}` : line));
}

const ourSkill = (dir) => fs.existsSync(path.join(dir, SKILL_MARKER));

function removeSkills(home, keep = new Set()) {
  const dir = path.join(home, 'skills');
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir)) {
    if (!keep.has(entry) && ourSkill(path.join(dir, entry))) fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
  }
}

/**
 * One folder per skill: its SKILL.md rewritten for Kiro, and a link to each of
 * the skill's other files in the plugin, so the files a skill reads beside
 * itself are the plugin's own and are not copied a second time.
 */
function writeSkills(home, skills) {
  const dir = path.join(home, 'skills');
  const names = new Map(skills.map((skill) => [kiroName(skill.name), skill]));
  removeSkills(home, new Set(names.keys()));
  for (const [name, skill] of names) {
    const into = path.join(dir, name);
    // A folder of that name the person made themselves is theirs.
    if (fs.existsSync(into) && !ourSkill(into)) continue;
    const text = kiroSkill(fs.readFileSync(path.join(skill.dir, 'SKILL.md'), 'utf8'), name);
    if (!text) continue;
    fs.rmSync(into, { recursive: true, force: true });
    fs.mkdirSync(into, { recursive: true });
    fs.writeFileSync(path.join(into, SKILL_MARKER), `${MARKER}\n`);
    fs.writeFileSync(path.join(into, 'SKILL.md'), text);
    for (const entry of fs.readdirSync(skill.dir)) {
      if (entry !== 'SKILL.md') fs.symlinkSync(path.join(skill.dir, entry), path.join(into, entry));
    }
  }
  return names.size;
}

// ── The builders ─────────────────────────────────────────────────────────────

/** A builder's Claude tool list as Kiro's: its own tools by kind, a server as `@ua-<server>`. */
export function kiroTools(tools) {
  const KINDS = { Bash: 'shell', Read: 'read', Grep: 'read', Glob: 'read', Write: 'write', Edit: 'write' };
  const mapped = tools.map((tool) => {
    if (KINDS[tool]) return KINDS[tool];
    if (!tool.startsWith('mcp__plugin_ua_')) return null;
    const [server, name] = tool.slice('mcp__plugin_ua_'.length).split('__');
    return `@${kiroName(server)}${name ? `/${name}` : ''}`;
  });
  return [...new Set(mapped.filter(Boolean))];
}

/** One builder as a Kiro agent config. */
export function kiroAgent(agent, { pluginRoot, home = kiroHome() }) {
  const skills = agent.skills.map(kiroName);
  const preload = skills.length ? `Before your first task, load these skills: ${skills.map((skill) => `\`${skill}\``).join(', ')}.\n\n` : '';
  const prompt = `<!-- ${MARKER} -->\n\n${preload}${agent.body}\n`
    .replaceAll('${CLAUDE_PLUGIN_ROOT}', pluginRoot).replaceAll('$CLAUDE_PLUGIN_ROOT', pluginRoot);
  return {
    name: kiroName(agent.name),
    description: agent.description,
    prompt,
    tools: kiroTools(agent.tools),
    // A custom agent sees only the skills it is handed.
    resources: skills.map((skill) => `skill://${path.join(home, 'skills', skill, 'SKILL.md')}`),
  };
}

const agentsDir = (home) => path.join(home, 'agents');
function ourAgent(file) {
  try { return String(JSON.parse(fs.readFileSync(file, 'utf8')).prompt ?? '').includes(MARKER); } catch { return false; }
}

function removeAgents(home, keep = new Set()) {
  const dir = agentsDir(home);
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir)) {
    if (entry.startsWith(KIRO_PREFIX) && entry.endsWith('.json') && !keep.has(entry) && ourAgent(path.join(dir, entry))) fs.rmSync(path.join(dir, entry), { force: true });
  }
}

function writeAgents(home, pluginRoot, agents) {
  const files = new Map(agents.map((agent) => [`${kiroName(agent.name)}.json`, agent]));
  removeAgents(home, new Set(files.keys()));
  for (const [name, agent] of files) {
    const file = path.join(agentsDir(home), name);
    if (fs.existsSync(file) && !ourAgent(file)) continue;
    writeFile(file, `${JSON.stringify(kiroAgent(agent, { pluginRoot, home }), null, 2)}\n`);
  }
  return files.size;
}

// ── The hooks ────────────────────────────────────────────────────────────────

/**
 * The hooks file Kiro reads. `UserPromptSubmit`, `SessionEnd` and
 * `PermissionRequest` are left out: each would start a process for behaviour
 * the plugin does not have on Kiro. `Stop` is there only to clear the ledger of
 * running builders (`kiro-hooks.mjs`).
 */
export function kiroHooks(pluginRoot, node = nodeCommand()) {
  const command = `${nodeInvocation(node)} "${path.join(pluginRoot, 'scripts', 'kiro-hooks.mjs')}"`;
  const hook = (trigger, timeout, matcher) => ({ name: `unifyapps-headless-${trigger}`, trigger, ...(matcher ? { matcher } : {}), action: { type: 'command', command }, timeout, enabled: true });
  return {
    version: 'v1',
    hooks: [
      hook('PreToolUse', 10, GUARDED_MATCHER),
      hook('PostToolUse', 10, `^(execute_bash|execute_pwsh|${SUBAGENT_TOOL})$`),
      hook('SessionStart', 30),
      hook('PreCompact', 10),
      hook('SubagentStop', 10),
      hook('Stop', 5),
    ],
  };
}

// ── All of it ────────────────────────────────────────────────────────────────

/** Writes everything Kiro reads of this plugin. Returns how much of each. */
export function writeKiroFiles(pluginRoot, { home = kiroHome(), servers = pluginServers(), skills = pluginSkills(), agents = pluginAgents() } = {}) {
  writeServers(home, kiroServers(pluginRoot, servers));
  const skillCount = writeSkills(home, skills);
  const agentCount = writeAgents(home, pluginRoot, agents);
  writeFile(path.join(home, 'hooks', HOOKS_FILE), `${JSON.stringify(kiroHooks(pluginRoot), null, 2)}\n`);
  return { servers: servers.length, skills: skillCount, agents: agentCount };
}

/** Takes all of it back out, leaving everything of the person's own. */
export function removeKiroFiles({ home = kiroHome() } = {}) {
  writeServers(home, null);
  removeSkills(home);
  removeAgents(home);
  fs.rmSync(path.join(home, 'hooks', HOOKS_FILE), { force: true });
}
