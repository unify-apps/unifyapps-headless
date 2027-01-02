// Pieces shared by the ar-* rule modules and fetch.mjs: the finding shape, node names, the ids each rule
// overlaps and which steps call another automation.
import { withRefs } from './performance.mjs';

// The same write list as the product check CHECK_107.
export const STORAGE_WRITE = /^storage_by_unifyapps_(create|bulk|update|upsert|delete|archive|clone|import|share|insert)/;
// Call, batch, async and streaming calls, and a scheduled callable. An interface call targets an interface,
// not one automation, and its fallbackWorkflowId is not followed.
export const CALLS_AUTOMATION = /_call_\w*automation|^callables_schedule_a_callable$/;
export const CALLEE_ID_KEYS = ['automationId', 'automation_id'];
export const AUTOMATION_ID = /^[0-9a-f]{24}$/;

// For each rule: the in-product checks it overlaps and the other review rules it overlaps.
export const RULES = {
  'AR-01': { checks: ['CHECK_32', 'CHECK_33', 'CHECK_34'], overlaps: [] },
  'AR-02': { checks: [], overlaps: [] },
  'AR-04a': { checks: ['CHECK_60', 'CHECK_61', 'CHECK_62', 'CHECK_63'], overlaps: [] },
  'AR-04b': { checks: [], overlaps: [] },
  'AR-04d': { checks: [], overlaps: [] },
  'AR-04e': { checks: [], overlaps: [] },
  'AR-04g': { checks: ['CHECK_42'], overlaps: [] },
  'AR-08': { checks: ['CHECK_11', 'CHECK_22', 'CHECK_44'], overlaps: [] },
  'AR-09': { checks: [], overlaps: [] },
  'AR-10': { checks: [], overlaps: [] },
  FP04_OBJECTS0_IN_LOOP: { checks: [], overlaps: [] },
  FP10_DUPLICATE_FETCH: { checks: [], overlaps: [] },
  FP15_VERSION_KEY_HYGIENE: { checks: [], overlaps: [] },
  NLY_FETCH_ALL_FOR_DISTINCT: { checks: [], overlaps: [] },
  NLY_BATCHED_CREATE_TIMESTAMP: { checks: [], overlaps: [] },
};

export const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

/** The label the maker sees: subTitle on most nodes, title when a node has no subTitle. */
export function stepName(node) {
  return node.subTitle || node.title || node.id || '';
}

/** id → node, in the order of `nodes`. */
export function nodesById(workflow) {
  const byId = new Map();
  for (const node of workflow.nodes || []) if (node.id) byId.set(node.id, node);
  return byId;
}

/** False for a node the maker switched off (skip: true): it never executes. */
export function runs(node) {
  return node.skip !== true;
}

/** Keyed on the resource, not the node type: a streaming call is a LOOP node and a scheduled call is an ACTION. */
export function callsAutomation(node) {
  return CALLS_AUTOMATION.test((node.context || {}).resourceName || '');
}

/** What a call step names as its target: an automation id, or an expression that builds one. */
export function calleeRef(node) {
  const inputs = node.inputs || {};
  const key = CALLEE_ID_KEYS.find(name => Object.hasOwn(inputs, name));
  return key === undefined ? null : inputs[key];
}

/** True for a literal automation id: the only call target fetch.mjs follows and the facts block names. */
export function isAutomationId(value) {
  return typeof value === 'string' && AUTOMATION_ID.test(value);
}

/** True for an expression or formula, so the real id or object type is only known when the step runs. */
export function builtAtRunTime(value) {
  return typeof value === 'string' && (value.includes('{{') || value.startsWith('='));
}

export function finding({ rule, severity, evidence, why, fix, node = null, title = '' }) {
  return {
    rule,
    severity,
    node: node ? (node.id ?? '') : '',
    title: node ? stepName(node) : title,
    evidence,
    why,
    fix: withRefs(rule, fix),
    checks: [...RULES[rule].checks],
    overlaps: [...RULES[rule].overlaps],
  };
}

/** Every string in a nested value, except the per-element template of a mapped array.
 * A mapped array stores `items: "{{ n.outputs.objects[0] }}"` next to `source`. The `[0]` there names the
 * shape of one element for the mapping, it is not a read of the first record. */
export function* stringsOf(value) {
  if (typeof value === 'string') yield value;
  else if (Array.isArray(value)) for (const child of value) yield* stringsOf(child);
  else if (isObject(value)) {
    const templateKey = value['ua:type'] === 'mappedArray' ? 'items' : null;
    for (const [key, child] of Object.entries(value)) if (key !== templateKey) yield* stringsOf(child);
  }
}
