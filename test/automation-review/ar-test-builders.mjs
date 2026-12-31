// Builders for the saved-definition shapes the ar-* rules read, copied from real definitions.
// Only the tests build automations here. Nothing generates the files under fixtures/automation-review/.
export const ROOT = '_root-1';
const RESOURCE_VERSION = 90;

export function node({ nodeId, kind, app, resource, title, label, inputs = null, group = ROOT, skip = false }) {
  return {
    context: { appName: app, resourceVersion: RESOURCE_VERSION, resourceName: resource, type: 'APPLICATION' },
    debug: false, dirty: false, fallbackMode: 'STOP', groupId: group, id: nodeId,
    inputs: inputs || {}, skip, subTitle: label, title, type: kind,
  };
}

export function start({ inputs = ['order_id'], nodeId = 'n_start' } = {}) {
  const properties = Object.fromEntries(inputs.map(name => [name, { title: name, type: 'string' }]));
  const setup = { additionalProperties: false, properties, required: [], type: 'object' };
  const built = node({ nodeId, kind: 'START', app: 'callables', resource: 'callables_from_automation',
    title: 'Trigger via automation', label: 'Callable', inputs: { setup } });
  return { ...built, trigger: { type: 'CALLABLE' } };
}

export function stop({ nodeId = 'n_stop', group = ROOT } = {}) {
  return node({ nodeId, kind: 'STOP', app: 'callables', resource: 'callables_return_to_automation',
    title: 'Respond to automation', label: 'Return', inputs: { result: { success: true } }, group });
}

export function action({ nodeId, resource = 'variable_by_unifyapps_update_variables', inputs = null, label = 'Update', group = ROOT, skip = false }) {
  const app = resource.includes('_by_unifyapps') ? `${resource.split('_by_unifyapps')[0]}_by_unifyapps` : resource;
  return node({ nodeId, kind: 'ACTION', app, resource, title: 'Update variables', label,
    inputs: inputs ?? { variables: [] }, group, skip });
}

/** A code step. `inputs` are the declared input names, each called with a pill from the start step. */
export function code({ nodeId, text, language = 'groovy', inputs = [], required = [], label = 'Code', group = ROOT, capture = false }) {
  const properties = Object.fromEntries(inputs.map(name => [name, { title: name, type: 'string' }]));
  const body = {
    code: typeof text === 'string' ? text : text.join('\n'),
    input: { additionalProperties: false, properties, required: [...required], type: 'object' },
    output: { additionalProperties: false, properties: { result: { title: 'result', type: 'string' } }, type: 'object' },
    parameters: Object.fromEntries(inputs.map(name => [name, `{{ n_start.outputs.${name} }}`])),
    captureStdOutput: capture,
  };
  return node({ nodeId, kind: 'ACTION', app: 'code_by_unifyapps', resource: `code_by_unifyapps_${language}`,
    title: 'Execute code', label, inputs: body, group });
}

export function ifElse({ nodeId, label = 'Check', group = ROOT }) {
  const filters = [{ filter: { operator: 'MISSING' }, property: '{{ n_start.outputs.order_id }}' }];
  return node({ nodeId, kind: 'IF_ELSE', app: 'if_else', resource: 'if_else_condition', title: 'Condition', label,
    inputs: { filters, operator: 'AND' }, group });
}

export function branch({ nodeId, arms, withDefault = true, label = 'Route', group = ROOT }) {
  const entries = arms.map((name, index) => ({ id: String(index + 1), inputs: { name, conditions: { filters: [], operator: 'AND' } } }));
  if (withDefault) entries.push({ id: 'default' });
  return node({ nodeId, kind: 'BRANCH', app: 'branch', resource: '', title: 'Branch', label, inputs: { branches: entries }, group });
}

export function loop({ nodeId, listSource, label = 'Loop', group = ROOT }) {
  return node({ nodeId, kind: 'LOOP', app: 'loop', resource: 'loop_for_each', title: 'Loop', label, inputs: { listSource }, group });
}

export function getRecord({ nodeId, objectType, recordId, label = 'Get record', group = ROOT }) {
  return action({ nodeId, resource: 'storage_by_unifyapps_get_record_by_id', label, group,
    inputs: { object_type: objectType, id: recordId } });
}

/** The groupId of the steps in one arm of an if or in the body of a loop (arm "l"). */
export function inside({ container, arm }) {
  return `${container.id}@${container.groupId}@${arm}`;
}

export function edge({ source, target, kind = 'next', name = null }) {
  const built = { fromNodeId: source, toNodeId: target, type: kind, priority: 0, skip: false };
  return name ? { ...built, name } : built;
}

/** A next edge between each pair of neighbours that share a group. */
export function chain(nodes) {
  return nodes.slice(0, -1).flatMap((before, index) => {
    const after = nodes[index + 1];
    return before.groupId === after.groupId ? [edge({ source: before.id, target: after.id })] : [];
  });
}

export function workflow({ nodes, edges = null, name = 'Fixture' }) {
  return { name, nodes, edges: edges === null ? chain(nodes) : edges,
    settings: { enableNodeLevelLogging: false, enableRunLogging: false } };
}

/** An automation with exactly `count` steps: start, stop and plain update steps between them. */
export function padded({ count, name = 'Fixture' }) {
  const middle = Array.from({ length: count - 2 }, (unused, index) => action({ nodeId: `n_pad${index}`, label: `Update ${index}` }));
  return workflow({ nodes: [start(), ...middle, stop()], name });
}

/** Loops and ifs nested `levels` deep, with one update step in the innermost body. */
export function nested({ levels, name = 'Fixture' }) {
  const nodes = [start()];
  let group = ROOT;
  for (let depth = 0; depth < levels; depth += 1) {
    const level = depth % 2 === 0
      ? loop({ nodeId: `n_lvl${depth}`, listSource: '{{ n_start.outputs.order_id }}', group })
      : ifElse({ nodeId: `n_lvl${depth}`, group });
    nodes.push(level);
    group = inside({ container: level, arm: depth % 2 === 0 ? 'l' : 'y' });
  }
  nodes.push(action({ nodeId: 'n_leaf', group }));
  nodes.push(stop());
  return workflow({ nodes, edges: [], name });
}

/** The shape of an exported automation asset file, around one saved definition. */
export function repoAsset({ flow, workflowVersion = 2, deployedVersion = 2, key = 'LAST_DEPLOYED' }) {
  const deployed = Object.fromEntries(Object.entries({ ...flow, workflowVersion, deployedWorkflowVersion: deployedVersion })
    .filter(([, value]) => value !== null && value !== undefined));
  return { assetId: '6b0a11d0f1c24a9e8d000001', id: '6b0a11d0f1c24a9e8d000001', name: flow.name,
    version: 0, versions: ['LAST_DEPLOYED'], deployedAssets: { [key]: deployed } };
}
