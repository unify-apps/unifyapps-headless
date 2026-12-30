// The model each agent starts on, given in the call that starts it. An agent's own file names no model: a model's
// name only means something inside one tool, and a tool that reads our agent files as they are drops or fails an
// agent whose model it does not know (Antigravity: "Invalid model tier sonnet. The loader skips this agent"; Copilot,
// on an account without Sonnet: a 400 when the main agent hands that agent work). The call is where Claude Code takes
// a model, so the default lives here and a call without one is refused there. Pure: no files, no network.

/** The model an agent starts on unless the main session picks another for that call. */
export const DEFAULT_MODEL_BY_AGENT = Object.freeze({ 'fde-agent': 'sonnet' });

/**
 * The models of the other tools that do the work of ours, best match first.
 * Copilot: the plan decides which exist, and a call naming one it lacks fails
 * with that name, so the next is tried. Antigravity takes only its own tiers; its docs
 * name them for an agent's file and not for a call, where it may ignore one.
 * Codex: written into the builder's file when the account lists it.
 * No entry means the tool's own default, on purpose: OpenCode's models are the
 * person's own choice of provider, and in Kiro a model the plan lacks fails the
 * first prompt with nothing to fall back to.
 */
const SAME_LEVEL_MODELS = Object.freeze({
  sonnet: { copilot: ['claude-sonnet-5.5', 'gpt-6.2-sol'], antigravity: ['pro'], codex: ['gpt-6.2-sol'] },
});

/** The models an agent may start on in another tool, best match first; empty when that tool's own default is right. */
export const modelsIn = (tool, agent) => SAME_LEVEL_MODELS[defaultModelOf(agent)]?.[tool] ?? [];

/** The line that tells the main agent of a tool which model to name when it starts such an agent, or null. */
export function modelLine(tool) {
  // Codex reads the model from the builder's own file.
  if (tool === 'codex') return null;
  const lines = Object.keys(DEFAULT_MODEL_BY_AGENT).filter((agent) => modelsIn(tool, agent).length).map((agent) => {
    const [first, ...others] = modelsIn(tool, agent);
    const next = [...others.map((model) => `with model ${model}`), 'with no model'].join(', then ');
    return `Start ${agent} with model ${first}. When the call fails because the model is not available, make it again ${next}, and keep the one that worked for the rest of the chat.`;
  });
  return lines.length ? `- ${lines.join(' ')} The model names sonnet, haiku and opus in a skill are Claude Code's: do not use them here.` : null;
}

/** The default model of an agent, named with or without its `ua:` prefix; null when it has none. */
export const defaultModelOf = (agent) => DEFAULT_MODEL_BY_AGENT[String(agent ?? '').replace(/^ua:/u, '')] ?? null;

/**
 * Why a call that starts an agent is refused, or null. `input` is the hook's input for one tool call. An agent with a
 * default model starts only from a call that names a model, any model: the main session may pick a smaller or a
 * larger one, and its choice stands. A printed call says the default, but the main session copies it by hand and can
 * drop it, and a dropped model would run the agent on the session's own model without anyone noticing. Only where
 * the tool takes a model in the call (`inClaudeCode`): elsewhere the agent runs on its tool's own default.
 */
export function missingModelReason(input, { inClaudeCode }) {
  if (!inClaudeCode || !['Task', 'Agent'].includes(String(input?.tool_name ?? ''))) return null;
  const agent = String(input?.tool_input?.subagent_type ?? '');
  // Without our prefix it is the person's own agent.
  const model = agent.startsWith('ua:') ? defaultModelOf(agent) : null;
  if (!model || String(input?.tool_input?.model ?? '').trim()) return null;
  return `${agent} starts on the model its call names, and this call names none. Make the same call again with model: "${model}" added (its default), or "haiku" or "opus" when ua-change § Build it directly says so.`;
}
