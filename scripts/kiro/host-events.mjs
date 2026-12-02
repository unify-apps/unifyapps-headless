/**
 * Kiro hook events, translated to the shape the plugin's own hook code reads.
 *
 * Kiro sends a hook the same envelope Claude Code does — `hook_event_name`,
 * `session_id`, `cwd`, `tool_name`, `tool_input`, `tool_response` — and takes
 * the same refusal: a `permissionDecision: "deny"` answer, or exit 2. Each of
 * the following was measured on kiro-cli 3.8.1, not read from its docs:
 *
 *   the tool names    Kiro's own: `execute_bash`, `fs_write`, `read_file`,
 *                     `invoke_sub_agent`, and `mcp_<server>_<tool>` for a
 *                     server's tool, with every `-` in the server's name turned
 *                     into `_`. `kiroEvent` maps them onto the Claude names the
 *                     guard already knows.
 *   the caller        a PreToolUse payload does not say which agent is calling,
 *                     and a subagent's calls carry the session id of the
 *                     session that started it. So the caller cannot be read
 *                     from the payload at all. What can be seen is the
 *                     `invoke_sub_agent` call that starts a builder and the
 *                     same call returning, so `kiro-hooks.mjs` keeps a ledger
 *                     of the builders running in a session and `callerOf`
 *                     names the caller from it.
 *   the builder names a Kiro agent is named by its file, and the installer
 *                     writes the builders as `ua-fde-agent`. `canonicalAgent`
 *                     already reads that as `ua:fde-agent`.
 *
 * Pure: no files, no network, no process.
 */
import { canonicalAgent } from '../codex/host-events.mjs';

/** The prefix every server and every builder of this plugin carries in Kiro. */
export const KIRO_PREFIX = 'ua-';

const SHELL_TOOLS = new Set(['execute_bash', 'execute_pwsh', 'execute_cmd', 'shell']);
const WRITE_TOOLS = new Set(['fs_write', 'fs_append', 'delete_file']);
const EDIT_TOOLS = new Set(['str_replace']);
const READ_TOOLS = new Set(['read_file', 'fs_read']);
const SEARCH_TOOLS = new Set(['grep_search', 'grep', 'code']);
const LIST_TOOLS = new Set(['file_search', 'list_directory', 'glob']);
export const SUBAGENT_TOOL = 'invoke_sub_agent';

/** Every Kiro tool the guard has a rule for, as the matcher a hook file takes. */
export const GUARDED_MATCHER = `^(${[...SHELL_TOOLS, ...WRITE_TOOLS, ...EDIT_TOOLS, ...READ_TOOLS, ...SEARCH_TOOLS, SUBAGENT_TOOL].join('|')})$`;

const first = (args, keys) => {
  for (const key of keys) if (typeof args?.[key] === 'string' && args[key]) return args[key];
  return undefined;
};
const filePath = (args) => first(args, ['path', 'file_path', 'filePath', 'file', 'targetFile']);
const writtenText = (args) => first(args, ['text', 'content', 'new_str', 'newStr', 'new_string', 'insert_text']) ?? '';

/** The builder a Kiro agent name stands for (`ua-fde-agent` is `ua:fde-agent`), or '' for anyone else's agent. */
export function builderOf(agentName) {
  const name = String(agentName ?? '').trim();
  return name.startsWith(KIRO_PREFIX) ? canonicalAgent(name) : '';
}

/** The Claude tool name for one of this plugin's MCP tools, from Kiro's `mcp_ua_<server>_<tool>`. */
export function mcpToolName(toolName, servers) {
  const name = String(toolName ?? '');
  if (!name.startsWith('mcp_ua_')) return null;
  const rest = name.slice('mcp_ua_'.length);
  // A server's own name may hold a dash, which Kiro writes as `_`, so the
  // longest server name that fits is the server.
  const server = [...servers].sort((a, b) => b.length - a.length)
    .find((candidate) => rest.startsWith(`${candidate.replace(/-/gu, '_')}_`));
  return server ? `mcp__plugin_ua_${server}__${rest.slice(server.length + 1)}` : null;
}

/**
 * Who is calling, from the builders the ledger holds for this session.
 *
 * No builder running means the session itself. One kind of builder running
 * means that builder. Several kinds at once cannot be told apart, so the call
 * is held to the rules every builder shares: `ua:builder` is jailed like any
 * of them and is given no builder's own extra folder.
 */
export function callerOf(running) {
  const kinds = [...new Set(running)];
  if (!kinds.length) return undefined;
  return kinds.length === 1 ? kinds[0] : 'ua:builder';
}

/**
 * The builders running after these ledger lines: `+name` when one starts,
 * `-name` when it returns. A line that is neither is skipped.
 */
export function runningBuilders(text) {
  const running = [];
  for (const line of String(text ?? '').split('\n')) {
    const name = line.slice(1);
    if (line.startsWith('+') && name) running.push(name);
    else if (line.startsWith('-')) {
      const at = running.indexOf(name);
      if (at >= 0) running.splice(at, 1);
    }
  }
  return running;
}

/** One Kiro hook payload as the Claude-shaped event the plugin's hook code reads. */
export function kiroEvent(input, { agentType, servers = [] } = {}) {
  if (!input || typeof input !== 'object') return null;
  const base = { ...input, host: 'kiro', kiro_tool_name: input.tool_name };
  if (agentType) base.agent_type = agentType;
  const tool = String(input.tool_name ?? '');
  const args = input.tool_input && typeof input.tool_input === 'object' ? input.tool_input : {};
  if (input.hook_event_name === 'SubagentStop') return { ...base, agent_type: builderOf(input.agent_name) || undefined };
  if (SHELL_TOOLS.has(tool)) return { ...base, tool_name: 'Bash', tool_input: { ...args, command: String(args.command ?? '') } };
  if (WRITE_TOOLS.has(tool)) return { ...base, tool_name: 'Write', tool_input: { file_path: filePath(args), content: writtenText(args) } };
  if (EDIT_TOOLS.has(tool)) return { ...base, tool_name: 'Edit', tool_input: { file_path: filePath(args), new_string: writtenText(args) } };
  if (READ_TOOLS.has(tool)) return { ...base, tool_name: 'Read', tool_input: { file_path: filePath(args) } };
  if (SEARCH_TOOLS.has(tool)) return { ...base, tool_name: 'Grep', tool_input: { path: filePath(args), pattern: first(args, ['query', 'pattern', 'regex']), glob: first(args, ['include', 'glob', 'includePattern']) } };
  if (LIST_TOOLS.has(tool)) return { ...base, tool_name: 'Glob', tool_input: { path: filePath(args), pattern: first(args, ['query', 'pattern']) } };
  if (tool === SUBAGENT_TOOL) return { ...base, tool_name: 'Agent', tool_input: { ...args, subagent_type: builderOf(args.name) || String(args.name ?? '') } };
  const mcp = mcpToolName(tool, servers);
  return mcp ? { ...base, tool_name: mcp } : base;
}
