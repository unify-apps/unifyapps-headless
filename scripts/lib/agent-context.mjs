// What the model in an agent other than Claude Code needs to know to follow
// skills written for Claude Code: the plugin's folder (the skills name it
// `${CLAUDE_PLUGIN_ROOT}`, which these agents' shells do not set) and what the
// Claude Code tool names in them mean here. Gemini CLI gets it from its
// SessionStart hook, as do Kiro and GitHub Copilot (hooks.mjs), Codex from the
// solution server's MCP instructions, and the UnifyApps app from its
// SessionStart and SubagentStart hooks.
// No angle brackets: Gemini escapes them in hook context.

import { modelLine } from './agent-models.mjs';

const BUILDERS = {
  gemini: (root) => `- The Agent or Task tool with a builder (subagent_type) means doing that builder's work yourself: read ${root}/agents/NAME.md and follow it. Gemini has no UnifyApps Headless builders.`,
  codex: (root) => `- The Agent or Task tool with a builder (subagent_type NAME) means spawning the Codex agent of that name with dashes as underscores (app-agent is app_agent). UnifyApps Headless writes them to ~/.codex/agents when it starts; a session that started before they existed does the work itself from ${root}/agents/NAME.md.`,
  antigravity: (root) => `- The Agent or Task tool with a builder (subagent_type NAME) means the UnifyApps Headless subagent NAME; when it is not available, do that builder's work yourself from ${root}/agents/NAME.md.`,
  kiro: (root) => `- The Agent or Task tool with a builder (subagent_type NAME, or ua:NAME) means delegating to the Kiro subagent ua-NAME (app-agent is ua-app-agent). When it is not available, do that builder's work yourself from ${root}/agents/NAME.md.`,
  copilot: (root) => `- The Agent or Task tool with a builder (subagent_type NAME, or ua:NAME) means the task tool with the custom agent ua:NAME. When it is not available, do that builder's work yourself from ${root}/agents/NAME.md.`,
  unifyapps: (root) => `- A step that gives work to a builder or agent (the Agent or Task tool, subagent_type "ua:NAME", or a builder named in words): when Agent is listed, start the builder with it as the step says (subagent_type "ua:NAME", the step's prompt; together where it says together). When SendMessage is listed, use it where a step does; when it is not, do not try it: give that message to a new builder started with Agent. When Agent is not listed, the step is yours to do: first Read ${root}/agents/NAME.md in full, because it holds that builder's rules; then do the work with the prompt the step gives.`,
};

const COMMANDS = {
  gemini: (root) => `- A /ua:NAME command, the Skill tool, or a skill named ua:NAME means the UnifyApps Headless skill NAME. Read its SKILL.md in ${root}/skills or ${root}/loops (the command names the file) and follow it.`,
  codex: () => '- A /ua:NAME command, the Skill tool, or a skill named ua:NAME means the skill ua:NAME, which Codex lists as $ua:NAME.',
  antigravity: () => '- A /ua:NAME command, the Skill tool, or a skill named ua:NAME means the UnifyApps Headless skill NAME.',
  kiro: () => '- A /ua:NAME command, the Skill tool, or a skill named NAME or ua:NAME means the Kiro skill ua-NAME, typed as /ua-NAME (a skill whose name already starts with ua- keeps it: ua-safety).',
  copilot: (root) => `- A /ua:NAME command, the Skill tool, or a skill named ua:NAME means the UnifyApps Headless skill NAME: load it with the skill tool, or read its SKILL.md in ${root}/skills or ${root}/loops when the skill tool does not list it.`,
  unifyapps: () => '- A /ua:NAME command or a skill named ua:NAME means the UnifyApps Headless skill NAME, loaded with the Skill tool.',
};

const TOOLS = {
  gemini: '- mcp__plugin_ua_SERVER__TOOL is the tool TOOL of the SERVER MCP server.',
  codex: '- mcp__plugin_ua_SERVER__TOOL is the tool mcp__SERVER__TOOL here.',
  antigravity: '- mcp__plugin_ua_SERVER__TOOL is the tool TOOL of the SERVER MCP server.',
  kiro: '- mcp__plugin_ua_SERVER__TOOL is the tool TOOL of the ua-SERVER MCP server. ToolSearch means loading that tool by its name.',
  copilot: '- mcp__plugin_ua_SERVER__TOOL is the tool TOOL of the SERVER MCP server. A tenant server lists its tools once this folder is signed in; when they are still missing after setup, start a new chat rather than retrying, and if that does not help, load the check-plugin skill.',
  unifyapps: '- Go by the tools listed in this chat, not by what a skill assumes. When ToolSearch is listed, a tool a step names is found with it. When no browser tool is listed, a link a step would open goes to the person in chat.',
};

// The UnifyApps app has AskUserQuestion and asks for a delete itself; the other agents need these two lines.
const ASK = '- AskUserQuestion means asking the person in chat and waiting for their answer.';
const DELETE = (name) => `- A delete waits for the person: the tenant tool asks them through ${name}, and a refusal says so.`;

// The UnifyApps app reads a folder's AGENTS.md and .unifyapps/skills, never its CLAUDE.md or .claude/.
const FOLDER_FILES = {
  unifyapps: '- A folder guide a skill calls CLAUDE.md is this folder\'s AGENTS.md here, and a folder\'s .claude/skills is its .unifyapps/skills. This app reads neither CLAUDE.md nor .claude/.',
};

// Claude Code's own commands and settings, which the skills name but the UnifyApps app does not have.
const NOT_HERE = {
  unifyapps: '- /permissions, /exit, /model, claude commands, ~/.claude files and auto mode are Claude Code\'s and do not exist here. Skip such a step; when a script\'s message names the step to take, say that. The app\'s own Manual and Auto modes decide what asks first.',
};

const NAMES = { gemini: 'Gemini CLI', codex: 'Codex', antigravity: 'Antigravity', kiro: 'Kiro', copilot: 'GitHub Copilot', unifyapps: 'UnifyApps app' };

export function agentContext(agent, root, { sessionId = null, notice = null } = {}) {
  const app = agent === 'unifyapps';
  return [
    `UnifyApps Headless is installed in this ${NAMES[agent]} from ${root}. Its skills were written for Claude Code. In this session:`,
    `- \${CLAUDE_PLUGIN_ROOT} and $CLAUDE_PLUGIN_ROOT in a skill mean ${root}. The shell does not set it: write that path in their place in every command you run.`,
    ...(sessionId ? [`- A Claude session means this chat, and its id is ${sessionId}. The shell sets CLAUDE_CODE_SESSION_ID to it, as Claude Code does.`] : []),
    COMMANDS[agent](root),
    ...(app ? [] : [ASK]),
    BUILDERS[agent](root),
    ...(modelLine(agent) ? [modelLine(agent)] : []),
    TOOLS[agent],
    ...(app ? [FOLDER_FILES[agent], NOT_HERE[agent]] : [DELETE(NAMES[agent])]),
    ...(notice ? [`- ${notice}`] : []),
  ].join('\n');
}
