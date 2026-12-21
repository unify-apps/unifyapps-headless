// Rules about the shape of the flow: AR-01, AR-08, AR-09 and AR-10.
// Size rules stop at medium, so size alone never makes a BLOCK.
import { finding, isObject, nodesById, runs, stringsOf } from './ar-common.mjs';
import { containers } from './wf-review.mjs';

export const MEDIUM_STEPS = 40;
export const MAX_FLOW_DEPTH = 3;
export const MEDIUM_INPUTS = 8;
// Loops, ifs and branches. Scopes have their own check (CHECK_44) and do not count here.
const LEVEL_TYPES = new Set(['LOOP', 'IF_ELSE', 'BRANCH']);
const ENV_BLOCK = /\{\{([\s\S]*?)\}\}/g;
const ENV_NAME = /__ENV__\.outputs(?:\.([\w-]+)|\[\s*['"]([^'"]+)['"]\s*\])/g;
const UPPER_SNAKE = /^[A-Z0-9]+(?:_[A-Z0-9]+)*$/;

export function checkStepCount(workflow) {
  // CHECK_32 to CHECK_34 count every entry in `nodes`: START, STOP and branch condition nodes included.
  const count = (workflow.nodes || []).length;
  if (count <= MEDIUM_STEPS) return [];
  return [finding({
    rule: 'AR-01', severity: 'medium', title: workflow.name || '',
    evidence: `the automation has ${count} steps (every entry in nodes, as CHECK_32 to CHECK_34 count)`,
    why: 'A large automation usually holds several jobs, so it is slow to read and hard to test.',
    fix: 'Decide which group of steps is one job, move it into its own callable automation and call it from here.',
  })];
}

export function checkFlowNesting(workflow) {
  const byId = nodesById(workflow);
  let deepest = 0;
  let deepestNode = null;
  for (const node of byId.values()) {
    if (!LEVEL_TYPES.has(node.type) || !runs(node)) continue;
    let outerLevels = 0;
    for (const [head, kind] of containers(node, byId)) {
      if (kind !== 'error' && LEVEL_TYPES.has((byId.get(head) || {}).type)) outerLevels += 1;
    }
    if (outerLevels + 1 > deepest) {
      deepest = outerLevels + 1;
      deepestNode = node;
    }
  }
  if (deepest <= MAX_FLOW_DEPTH) return [];
  return [finding({
    rule: 'AR-08', severity: 'medium', node: deepestNode,
    evidence: `loops, ifs and branches nest ${deepest} levels deep, down to this step`,
    why: 'Deep nesting hides which conditions lead to a step and makes the flow hard to follow.',
    fix: 'Flatten it: use one branch step instead of nested ifs, or move the inner part into its own automation.',
  })];
}

export function checkCallableInputs(workflow) {
  const findings = [];
  for (const node of workflow.nodes || []) {
    const setup = (node.inputs || {}).setup;
    const properties = isObject(setup) ? setup.properties : undefined;
    // The platform defines the inputs of an event trigger (it also has `setup`) and of a platform interface
    // (`__ua__…`), so the maker cannot cut them down.
    const isCallable = node.type === 'START' && (node.trigger || {}).type === 'CALLABLE';
    const platformInterface = String((node.inputs || {}).callableInterfaceId || '').startsWith('__ua__');
    if (!isCallable || platformInterface || !isObject(properties) || Object.keys(properties).length <= MEDIUM_INPUTS) continue;
    findings.push(finding({
      rule: 'AR-09', severity: 'medium', node,
      evidence: `the callable takes ${Object.keys(properties).length} inputs`,
      why: 'A callable with many inputs is hard to call correctly and usually does more than one job.',
      fix: 'Group related inputs into one object input, or split the callable by job.',
    }));
  }
  return findings;
}

export function checkEnvNames(workflow) {
  const users = new Map();
  for (const node of (workflow.nodes || []).filter(runs)) {
    for (const string of stringsOf(node.inputs)) {
      for (const [, block] of string.matchAll(ENV_BLOCK)) {
        for (const [, dotted, bracketed] of block.matchAll(ENV_NAME)) {
          const name = dotted || bracketed || '';
          if (!users.has(name)) users.set(name, []);
          users.get(name).push(node);
        }
      }
    }
  }
  const findings = [];
  for (const [name, nodes] of users) {
    if (UPPER_SNAKE.test(name)) continue;
    const others = new Set(nodes.map(node => node.id)).size - 1;
    findings.push(finding({
      rule: 'AR-10', severity: 'low', node: nodes[0],
      evidence: `environment variable ${name} is not UPPER_SNAKE_CASE`
        + (others ? ` (also read in ${others} other step(s))` : ''),
      why: 'The standard names environment variables in upper snake case, so a name like this is hard to spot as one.',
      fix: `Rename ${name} to upper snake case in the environment settings and in every step that reads it.`,
    }));
  }
  return findings;
}
