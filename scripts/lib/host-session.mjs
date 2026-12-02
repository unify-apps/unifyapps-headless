// Names this process's session the way the rest of the plugin reads it.
//
// Every session lookup (the CLI's state, the MCP bridge's solution, a builder's
// batch folder) keys on CLAUDE_CODE_SESSION_ID, which Claude Code sets for its
// shells, hooks and MCP servers. GitHub Copilot sets its own instead,
// COPILOT_AGENT_SESSION_ID, for the same three. Without it, setup in Copilot
// opened a solution under no session at all, and the bridge could find the
// solution only by the folder Copilot started it in: when that was not the
// folder setup ran in, the tenant tools listed nothing and every call answered
// "Run /ua:setup first". So under Copilot the plugin uses Copilot's id.
//
// A Claude id that is set always wins, and Codex keeps its own thread id
// (mcp-bridge.mjs, callerSessionId).
//
// Import it first, for its effect:
//   import './lib/host-session.mjs';

export function copilotSessionId(env = process.env) {
  if (String(env.CLAUDE_CODE_SESSION_ID ?? '').trim() || String(env.CODEX_THREAD_ID ?? '').trim()) return null;
  const id = String(env.COPILOT_AGENT_SESSION_ID ?? '').trim();
  return /^[A-Za-z0-9._-]{1,128}$/u.test(id) ? id : null;
}

const id = copilotSessionId();
if (id) process.env.CLAUDE_CODE_SESSION_ID = id;
