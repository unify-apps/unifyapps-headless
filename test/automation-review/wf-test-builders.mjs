// Builders shared by the wf-review and wf-lint tests: one node, one flow, a few common shapes,
// and the assertions every rule test uses.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function wf(nodes, { settings, edges } = {}) {
  return { nodes, edges: edges ?? [], settings: settings ?? {} };
}

/** One node. `extra` may set title, type, options, skip, groupId and any other field. */
export function node(resource, { nodeId, inputs, title, type, options, skip, groupId, ...extra } = {}) {
  return {
    id: nodeId,
    title: title ?? resource,
    type: type ?? 'ACTION',
    context: { appName: resource.split('_')[0], resourceName: resource },
    inputs: inputs ?? {},
    options: options ?? {},
    skip: skip ?? false,
    groupId: groupId ?? '',
    ...extra,
  };
}

/** Put a node in the body of a loop, the way the builder writes groupId. */
export function inLoop(member, { loopId }) {
  return { ...member, groupId: `${loopId}@g@l` };
}

export function http({ options, ...inputs } = {}) {
  const base = {
    baseUrl: 'https://api.example.com', path: '/v1/x', httpMethod: 'POST',
    authType: 'CONNECTION', sslVerify: true,
    headersList: [{ key: 'Authorization', value: '{{ __ENV__.outputs.TOKEN }}' }],
    requestTimeoutInSecs: 30,
    ...inputs,
  };
  const built = node('custom_http_endpoint_execute', { nodeId: 'n_http', inputs: base });
  built.options = options === undefined ? { stepError: 'STOP', retryConfig: { enabled: true } } : options;
  return built;
}

export function trigger(inputs = null, { triggerType = 'WEBHOOK' } = {}) {
  return node('webhooks_default', {
    nodeId: 'n_start', inputs: inputs ?? { request: { contentType: 'application/json' } },
    type: 'START', trigger: { type: triggerType },
  });
}

export function fetchStep(nodeId = 'n_fetch', inputs = {}) {
  const base = { object_type: 'orders', page: { limit: 100, paginateBy: 'OFFSET' }, ...inputs };
  return node('storage_by_unifyapps_fetch_records', { nodeId, inputs: base });
}

export function loop(nodeId = 'n_loop', inputs = {}) {
  const base = { listSource: '{{ n_fetch.outputs.records }}', captureIterations: false, batchSize: 10, ...inputs };
  return node('loop_for_each', { nodeId, inputs: base });
}

/** One filter of a condition: `prop operator value`. */
export function pair(prop, operator, value) {
  return { filter: { operator, value }, property: prop };
}

export const TAUTOLOGY = pair('1', 'EQUAL', '1');
export const HAS_MORE = pair('{{ n_x.outputs.hasMore }}', 'EQUAL', 'true');

export function whileLoop(filters, { nodeId = 'n_w', ...extra } = {}) {
  return node('loop_while', { nodeId, inputs: { condition: { filters: [...filters], operator: 'AND' } }, ...extra });
}

export function groovy(nodeId, code = 'return [ok: true]\n') {
  return node('code_by_unifyapps_groovy', { nodeId, inputs: { code } });
}

/** A small flow with no security finding and no best-practice blocker. */
export function clean() {
  return wf([trigger(), fetchStep(), groovy('n_code'), http()]);
}

// Assertions on rule ids and severities, never on message text, so findings can be reworded.

export function findings(linter, flow, rule = null, bundle = null) {
  const workflow = linter.findWorkflow(flow) ?? flow;
  const found = bundle === null ? linter.lint(workflow) : linter.lint(workflow, bundle);
  return found.filter(each => rule === null || each.rule === rule);
}

export function severities(linter, flow, rule, bundle = null) {
  return findings(linter, flow, rule, bundle).map(each => each.severity);
}

export function assertFires(linter, flow, ...rules) {
  const fired = new Set(findings(linter, flow).map(each => each.rule));
  for (const rule of rules) assert.ok(fired.has(rule), `${rule} did not fire; fired: ${[...fired].join(', ')}`);
}

export function assertQuiet(linter, flow, ...rules) {
  const fired = new Set(findings(linter, flow).map(each => each.rule));
  for (const rule of rules) assert.ok(!fired.has(rule), `${rule} fired`);
}

/** Runs a linter's main() with argv, and answers [exit code, printed text]. */
export function runMain(linter, ...argv) {
  let printed = '';
  const code = linter.main(argv, { out: text => { printed += text; }, err: () => {} });
  return [code, printed];
}

/** Writes the flow to a file, runs the linter on it with --json, and answers [code, printed, report]. */
export function runOnFlow(linter, flow, ...flags) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'wf-review-'));
  try {
    const source = path.join(folder, 'f.json');
    const report = path.join(folder, 'r.json');
    fs.writeFileSync(source, JSON.stringify(flow));
    const [code, printed] = runMain(linter, source, '--json', report, ...flags);
    return [code, printed, JSON.parse(fs.readFileSync(report, 'utf8'))];
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}
