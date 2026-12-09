#!/usr/bin/env node
/**
 * The plugin's hooks, as Kiro runs them. Registered in `~/.kiro/hooks` by the
 * installer (`folder/kiro-files.mjs`).
 *
 * Kiro's payload and its refusal are Claude Code's, so the work is done by the
 * same code that serves Codex (`codex-hooks.mjs`), after `kiro/host-events.mjs`
 * renames the tools. One thing is Kiro's own: a hook is not told which agent is
 * calling, so this file keeps the ledger that says which builders a session is
 * running, and names the caller from it. A hook written into a builder's own
 * agent file would need no ledger, but Kiro does not run those hooks when the
 * agent runs as a subagent (kiro-cli 3.8.1), so the guard would never run.
 *
 * The ledger is one file per session, appended to and never rewritten, because
 * two hooks of one session can run at the same moment:
 *
 *   `+ua:fde-agent`   the session is about to start that builder
 *   `-ua:fde-agent`   that call returned
 *
 * and the file is removed when the session's own turn ends, when no builder
 * can still be running, so a builder that never returned cannot leave the
 * session jailed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleEvents, readInput } from './codex-hooks.mjs';
import { SUBAGENT_TOOL, builderOf, callerOf, kiroEvent, runningBuilders } from './kiro/host-events.mjs';
import { UA_HOME, sessionIdPattern } from './lib/session-paths.mjs';
import { agentContext } from './lib/agent-context.mjs';

const PLUGIN_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

export const ledgerFile = (sessionId, home = UA_HOME) => (sessionIdPattern.test(String(sessionId ?? ''))
  ? path.join(home, 'session', 'kiro-builders', `${sessionId}.log`) : null);

function note(file, line) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.appendFileSync(file, `${line}\n`);
}

/**
 * Who is calling in this session. A ledger that exists and cannot be read is a
 * builder: a broken guard must never let a builder through.
 */
export function caller(file) {
  if (!file) return undefined;
  let text;
  try { text = fs.readFileSync(file, 'utf8'); }
  catch (error) { return error?.code === 'ENOENT' ? undefined : 'ua:builder'; }
  return callerOf(runningBuilders(text));
}

/** The plugin's MCP servers, by the names its manifest gives them. */
function servers() {
  try { return Object.keys(JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, '.mcp.json'), 'utf8')).mcpServers ?? {}); }
  catch { return []; }
}

export async function handle(input, { home = UA_HOME } = {}) {
  const name = String(input?.hook_event_name ?? '');
  const file = ledgerFile(input?.session_id, home);
  if (name === 'Stop') { if (file) fs.rmSync(file, { force: true }); return null; }
  if (name === 'SessionStart' && file) fs.rmSync(file, { force: true });

  const started = input?.tool_name === SUBAGENT_TOOL ? builderOf(input?.tool_input?.name) : '';
  if (name === 'PostToolUse' && started && file) note(file, `-${started}`);
  const event = kiroEvent(input, { agentType: caller(file), servers: servers() });
  if (!event) return null;
  // Someone else's subagent finishing is not this plugin's to report.
  if (name === 'SubagentStop' && !event.agent_type) return null;

  const output = await handleEvents([event]);
  const refused = output?.hookSpecificOutput?.permissionDecision === 'deny';
  // Written only once the call is let through, so a refused start leaves no builder behind.
  if (name === 'PreToolUse' && started && file && !refused) note(file, `+${started}`);
  if (name !== 'SessionStart') return output;

  const context = [agentContext('kiro', PLUGIN_ROOT), output?.hookSpecificOutput?.additionalContext].filter(Boolean).join('\n');
  return { ...output, hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context } };
}

async function main() {
  const exit0 = () => process.exit(0);
  process.on('uncaughtException', exit0);
  process.on('unhandledRejection', exit0);
  const input = readInput();
  if (!input) return;
  let output = null;
  try { output = await handle(input); }
  catch { output = null; }
  if (output) process.stdout.write(`${JSON.stringify(output)}\n`);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
