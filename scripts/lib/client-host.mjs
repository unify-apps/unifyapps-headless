/** Which host started this plugin process, read from its environment: Claude, or the UnifyApps app. */

// Claude Code sets these in the shells, hooks and servers it starts.
const CLAUDE_MARKERS = ['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT'];
const filled = value => Boolean(String(value ?? '').trim());

export const UNIFYAPPS_HOST = 'unifyapps';
export const hasClaudeMarker = (env = process.env) => CLAUDE_MARKERS.some(name => filled(env[name]));

// Codex and Copilot set these in theirs. One started from a Claude Code shell carries Claude's marker as well.
const OTHER_AGENT_MARKERS = ['CODEX_THREAD_ID', 'COPILOT_CLI', 'COPILOT_AGENT_SESSION_ID', 'COPILOT_PLUGIN_ROOT'];
/** Claude Code itself runs this, so a call that starts an agent takes Claude's model names. */
export const inClaudeCode = (env = process.env) => hasClaudeMarker(env) && !OTHER_AGENT_MARKERS.some(name => filled(env[name]));

// The UnifyApps app sets UA_CLIENT_HOST=unifyapps in every shell, hook and MCP server of a folder chat,
// as Claude Code sets CLAUDECODE in its own; it sets no Claude marker.
export function clientHost(env = process.env) {
  return !hasClaudeMarker(env) && env.UA_CLIENT_HOST === UNIFYAPPS_HOST ? UNIFYAPPS_HOST : 'claude';
}
