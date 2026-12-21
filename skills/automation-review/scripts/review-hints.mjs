// The "needs a read" list: where a person must judge a rule that no script can decide.
// A hint points at a step and says what the facts show there. It is not a finding.

export const MANY_STEPS = 20;

function count({ number, word, names = [] }) {
  const named = names.length ? ` (${names.join(', ')})` : '';
  return `${number} ${word}${number === 1 ? '' : 's'}${named}`;
}

/** One hint per fact entry that `describe` has something to say about. */
function hints({ rule, automationId, items, describe }) {
  return items.flatMap(item => {
    const text = describe(item);
    return text ? [{ rule, automationId, node: item.node, title: item.title, hint: text }] : [];
  });
}

const codeStep = step => `${step.language} code step, ${count({ number: step.codeLines, word: 'code line' })}, nesting ${step.maxNesting}`;

function caughtError(step) {
  return [
    [count({ number: step.emptyCatches, word: 'empty catch block' }), step.emptyCatches],
    ['a catch returns a literal success', step.returnsLiteralSuccessInCatch],
  ].filter(([, present]) => present).map(([text]) => text).join(', ');
}

function write(item) {
  const target = item.objectType ? ` to ${item.objectType}` : '';
  return `write via ${item.resource}${target}, ${item.inLoop ? 'inside a loop' : 'not in a loop'}`;
}

/** An if/else has hasDefault null, so only a switch can answer here. */
function missingDefault(branch) {
  const defaultArm = branch.arms.find(arm => arm.id === 'default');
  if (branch.hasDefault === false) return 'the switch has no default arm';
  return defaultArm && defaultArm.steps === 0 ? 'the default arm holds no steps' : '';
}

const llmCall = call => `LLM call via ${call.resource}`;

/** One hint for a large automation, naming its loops and what it calls so the reader can judge the jobs. */
function splitHint({ name, facts }) {
  const loops = facts.loops.map(loop => loop.title);
  const callees = [...new Set(facts.callees.map(call => call.callee))];
  const parts = [count({ number: facts.stepCount, word: 'step' }), count({ number: loops.length, word: 'loop', names: loops }),
    `calls ${count({ number: callees.length, word: 'callee', names: callees })}`];
  return facts.stepCount > MANY_STEPS ? [{ node: '', title: name, hint: parts.join(', ') }] : [];
}

const byRuleThenNode = (a, b) => (a.rule < b.rule ? -1 : a.rule > b.rule ? 1 : a.node < b.node ? -1 : a.node > b.node ? 1 : 0);

/** Hints for one automation, from its facts block, sorted by rule then step. */
export function needsRead({ automationId, automationName, facts }) {
  const collect = ({ rule, items, describe }) => hints({ rule, automationId, items, describe });
  const entries = [
    ...collect({ rule: 'AR-01', items: splitHint({ name: automationName, facts }), describe: item => item.hint }),
    ...collect({ rule: 'AR-03', items: facts.codeSteps, describe: codeStep }),
    ...collect({ rule: 'AR-04h', items: facts.codeSteps, describe: caughtError }),
    ...collect({ rule: 'AR-05', items: facts.writes, describe: write }),
    ...collect({ rule: 'AR-06', items: facts.branches, describe: missingDefault }),
    ...collect({ rule: 'AR-07', items: facts.llmCalls, describe: llmCall }),
  ];
  return entries.sort(byRuleThenNode);
}
