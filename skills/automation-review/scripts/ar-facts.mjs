// The facts block: plain data about one automation, for the rules a script cannot decide.
// Everything here is read straight from the saved definition. A value is null when the definition cannot say.
// `branches[].hasDefault` is null for an if/else: it always has a yes and a no arm, so the question does not apply.
import { codeSteps, inputNames } from './ar-code-steps.mjs';
import { STORAGE_WRITE, calleeRef, callsAutomation, isAutomationId, isObject, nodesById, stepName } from './ar-common.mjs';
import { catchBodies, codeLines, isEmptyCatch, maxNesting } from './ar-script.mjs';
import { HTTP_APPS, HTTP_RES, LLM_HINT, STORAGE_READS, app, enclosingLoops, res } from './wf-review.mjs';

export const STORAGE_READ = new Set([
  ...STORAGE_READS, 'storage_by_unifyapps_get_record_by_id', 'storage_by_unifyapps_get_records_by_ids',
  'storage_by_unifyapps_semantic_query_records',
]);
const CONNECTOR_WRITE = /_(create|update|delete|insert|upsert|send|post|put|patch|write|upload|remove|publish)(?:_|$)/;
const RETURNS_SUCCESS = /\breturn\b.{0,200}?(?:success\W{1,3}(?:true)|status\W{1,3}(?:success|ok)\b)/is;
const MESSENGER_APPS = new Set(['microsoft_teams', 'slack', 'webex_teams', 'azure_bot', 'chat_by_unifyapps', 'ai_agents_by_unifyapps']);
const HTTP_APP_SET = new Set(HTTP_APPS);
const HTTP_RES_SET = new Set(HTTP_RES);
const LLM = new RegExp(LLM_HINT.source, LLM_HINT.flags.replace('g', ''));

const ref = node => ({ node: node.id ?? null, title: stepName(node) });
const propertyNames = schema => (isObject(schema) ? Object.keys(schema.properties || {}) : null);
const text = value => (value === null || value === undefined ? 'None' : String(value));

function trigger(nodes) {
  const start = nodes.find(node => node.type === 'START');
  if (!start) return null;
  const inputs = start.inputs || {};
  return { type: (start.trigger || {}).type ?? null, resource: res(start),
    inputs: propertyNames(inputs.setup), outputs: propertyNames(inputs.result) };
}

function codeStepFacts(workflow) {
  return codeSteps(workflow).map(([node, language, rows]) => {
    const bodies = catchBodies({ rows, language });
    return {
      ...ref(node), language, codeLines: codeLines(rows).length,
      maxNesting: maxNesting({ rows, language })[0], inputs: inputNames(node),
      emptyCatches: bodies.filter(isEmptyCatch).length,
      returnsLiteralSuccessInCatch: bodies.some(body => RETURNS_SUCCESS.test(body)),
    };
  });
}

function loops({ nodes, byId }) {
  const members = new Map();
  for (const node of nodes) {
    for (const loopId of enclosingLoops(node, byId)) {
      if (!members.has(loopId)) members.set(loopId, []);
      members.get(loopId).push(node.id ?? null);
    }
  }
  return nodes.filter(node => node.type === 'LOOP').map(node => ({
    ...ref(node), kind: res(node).replaceAll('loop_', ''), depth: enclosingLoops(node, byId).length + 1,
    body: members.get(node.id) || [],
  }));
}

function storageCalls({ nodes, byId, matches }) {
  const calls = [];
  for (const node of nodes) {
    const resource = res(node);
    if (!matches(resource)) continue;
    const objectType = (node.inputs || {}).object_type;
    calls.push({ ...ref(node), resource, objectType: typeof objectType === 'string' ? objectType : null,
      inLoop: enclosingLoops(node, byId).length > 0 });
  }
  return calls;
}

const isLlm = node => LLM.test(res(node)) && !MESSENGER_APPS.has(app(node));

function connectorWrites({ nodes, byId }) {
  const builtin = new Set([...HTTP_APP_SET, 'callables', 'standard_entities']);
  return nodes
    .filter(node => node.type === 'ACTION' && !app(node).endsWith('_by_unifyapps') && !builtin.has(app(node))
      && CONNECTOR_WRITE.test(res(node)) && !isLlm(node))
    .map(node => ({ ...ref(node), resource: res(node), objectType: null, inLoop: enclosingLoops(node, byId).length > 0 }));
}

/** The host part of a URL with a scheme, as the address bar shows it; '' when there is none. */
function netloc(url) {
  const scheme = /^[A-Za-z][A-Za-z0-9+.-]*:/.exec(url);
  const rest = scheme ? url.slice(scheme[0].length) : url;
  if (!rest.startsWith('//')) return '';
  const end = rest.slice(2).search(/[/?#]/);
  return end === -1 ? rest.slice(2) : rest.slice(2, 2 + end);
}

function httpCalls(nodes) {
  const calls = [];
  for (const node of nodes) {
    if (!HTTP_RES_SET.has(res(node)) && !HTTP_APP_SET.has(app(node))) continue;
    const inputs = node.inputs || {};
    const base = inputs.baseUrl;
    const path = inputs.path;
    const literal = typeof base === 'string' && base !== '' && !base.includes('{{');
    calls.push({ ...ref(node), host: literal ? (netloc(base) || null) : null,
      url: literal ? base + (typeof path === 'string' ? path : '') : null });
  }
  return calls;
}

/** Keys sent to the callee: its `parameters`, or the objects of a batch call's `parametersList`. */
function passedKeys(inputs) {
  if (isObject(inputs.parameters)) return Object.keys(inputs.parameters);
  let batch = inputs.parametersList;
  if (isObject(batch)) batch = batch.items;
  if (Array.isArray(batch)) batch = batch.find(isObject);
  return isObject(batch) ? Object.keys(batch) : [];
}

function callees(nodes) {
  return nodes.filter(callsAutomation).map(node => {
    const target = calleeRef(node);
    return { ...ref(node), callee: isAutomationId(target) ? target : 'dynamic', inputKeys: passedKeys(node.inputs || {}) };
  });
}

function branches({ nodes, workflow }) {
  const members = new Map();
  for (const node of nodes) {
    const key = text(node.groupId);
    if (!members.has(key)) members.set(key, []);
    members.get(key).push(node);
  }
  const namedEdges = new Set((workflow.edges || []).map(edge => JSON.stringify([edge.fromNodeId ?? null, edge.name ?? null, edge.type ?? null])));
  const found = [];
  for (const node of nodes) {
    if (node.type !== 'IF_ELSE' && node.type !== 'BRANCH') continue;
    const isIf = node.type === 'IF_ELSE';
    const arms = isIf
      ? ['y', 'n'].map(arm => ({ arm: arm === 'y' ? 'yes' : 'no', id: arm }))
      : ((node.inputs || {}).branches || []).map(entry => ({ arm: (entry.inputs || {}).name || (entry.id ?? null), id: entry.id ?? null }));
    for (const arm of arms) {
      const body = members.get(`${node.id}@${text(node.groupId)}@${text(arm.id)}`) || [];
      arm.steps = body.filter(member => member.type !== 'BRANCH_CONDITION').length;
    }
    const hasDefault = isIf ? null : arms.some(arm => arm.id === 'default')
      || namedEdges.has(JSON.stringify([node.id, 'default', 'branch'])) || namedEdges.has(JSON.stringify([node.id, null, 'next']));
    found.push({ ...ref(node), kind: isIf ? 'if' : 'switch', arms, hasDefault });
  }
  return found;
}

const llmCalls = nodes => nodes.filter(isLlm).map(node => ({ ...ref(node), resource: res(node) }));

export function facts(workflow) {
  const byId = nodesById(workflow);
  const nodes = [...byId.values()];
  return {
    stepCount: (workflow.nodes || []).length,
    trigger: trigger(nodes),
    codeSteps: codeStepFacts(workflow),
    loops: loops({ nodes, byId }),
    writes: [...storageCalls({ nodes, byId, matches: resource => STORAGE_WRITE.test(resource) }), ...connectorWrites({ nodes, byId })],
    reads: storageCalls({ nodes, byId, matches: resource => STORAGE_READ.has(resource) }),
    httpCalls: httpCalls(nodes),
    callees: callees(nodes),
    branches: branches({ nodes, workflow }),
    llmCalls: llmCalls(nodes),
  };
}
