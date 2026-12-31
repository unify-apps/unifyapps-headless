// fetch.mjs and its reads. A fake tenant stands in for the definition read and the tools, and records every call.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as fetching from '../../skills/automation-review/scripts/fetch.mjs';
import * as reads from '../../skills/automation-review/scripts/fetch-reads.mjs';
import { facts } from '../../skills/automation-review/scripts/ar-facts.mjs';
import { review } from '../../skills/automation-review/scripts/review.mjs';
import { render } from '../../skills/automation-review/scripts/review-report.mjs';
import { tempDir } from './review-test-builders.mjs';

const ROOT = 'a'.repeat(24);
const HOST = 'h.example';
const NOT_FOUND = 'not found on the tenant, or this sign-in cannot see it';

const automationId = number => number.toString(16).padStart(24, '0');
const callNode = (nodeId, ref, { resource = 'callables_call_automation', kind = 'CALL_WORKFLOW', key = 'automationId' } = {}) =>
  ({ id: nodeId, type: kind, context: { resourceName: resource }, inputs: { [key]: ref } });
const storageNode = (nodeId, objectType) =>
  ({ id: nodeId, type: 'ACTION', context: { resourceName: 'storage_by_unifyapps_fetch_records' }, inputs: { object_type: objectType } });
const plainNode = nodeId => ({ id: nodeId, type: 'ACTION', context: { resourceName: 'variable_by_unifyapps_update_variables' }, inputs: {} });
const definition = (name, ...nodes) => ({ name, version: 7, nodes, edges: [], settings: {},
  deploymentState: { status: 'DEPLOYED', workflowVersion: 6 } });

/** Answers the reads fetch.mjs makes. `answers[tool]` replaces a tool's normal answer: a value, an Error to throw,
 * or a function of the arguments that returns the answer (undefined keeps the normal one). */
class FakeTenant {
  constructor(definitions, { answers = {}, platformAnswers = {}, apis = [], groups = {}, objects = {} } = {}) {
    Object.assign(this, { definitions, answers, platformAnswers, apis, groups, objects });
    this.calls = [];
    this.platformCalls = [];
    this.definition = async id => {
      this.calls.push(['definition', id]);
      if (Object.hasOwn(this.definitions, id)) return this.definitions[id];
      throw new Error(NOT_FOUND);
    };
    this.platform = async (method, pathname, body) => {
      this.platformCalls.push([method, pathname, body]);
      const replaced = Object.hasOwn(this.platformAnswers, pathname) ? this.platformAnswers[pathname] : undefined;
      const answer = typeof replaced === 'function' ? replaced(body) : replaced;
      if (answer !== undefined) return answer;
      if (pathname === '/api/aggregation' && body?.filter?.field === 'ID') {
        const runId = body.filter.values[0];
        return { objects: [{ columns: { ID: runId, STATUS: 'COMPLETED', START_TIME: 1000, END_TIME: 2000,
          EXECUTION_TIME: 700, RUN_TIME_TYPE: 'DEFAULT', DEPLOYED_WORKFLOW_ID: 'd1', OTEL_TRACE_ID: 't1' } }] };
      }
      if (pathname === '/api/workflow-runs/node-executions') {
        return { objects: [{ columns: { CURRENT_NODE_ID: 'n_fetch' },
          projections: [{ columns: { STATUS: 'COMPLETED', ENTRY_TIME: 1000, EXIT_TIME: 1049, EXECUTION_TIME: 49, RETRY_COUNT: 0 } }] }] };
      }
      return { __error__: `unexpected platform call ${method} ${pathname}` };
    };
    this.call = async (server, tool, args) => {
      this.calls.push([server, tool, args]);
      if (Object.hasOwn(this.answers, tool)) {
        const answer = this.answers[tool];
        const replaced = typeof answer === 'function' ? answer(args) : answer;
        if (replaced instanceof Error) throw replaced;
        if (replaced !== undefined) return replaced;
      }
      return this.normal(tool, args);
    };
  }

  normal(tool, args) {
    if (tool === 'get_workflow_best_practice_report') {
      return { success: true, response: { workflows: [{ workflowId: args.workflowIds[0], workflowName: 'Root', version: 7, score: 95,
        passedChecks: 9, totalChecks: 10, categories: { performance: 90 }, failing: [{ checkId: 'CHECK_1' }] }] } };
    }
    if (tool === 'list_workflow_runs') {
      return { success: true, response: { total: 9, runs: [{ runId: 'r1', status: 'FAILED', executionTimeMs: 12, failedNodeIds: ['n_1'] }] } };
    }
    if (tool === 'list_apis') return { apis: this.apis.map(({ apiId, groupId }) => ({ apiId, groupId })), total: this.apis.length };
    if (tool === 'get_api') {
      const api = this.apis.find(row => row.apiId === args.apiId);
      if (!api) throw new Error(`get_api: no API ${args.apiId}`);
      return api;
    }
    if (tool === 'get_api_group') return this.groups[args.groupId];
    if (tool === 'get_objects') {
      return { objects: args.objectIds.filter(id => this.objects[id]).map(id => this.objects[id]),
        missing: args.objectIds.filter(id => !this.objects[id]) };
    }
    throw new Error(`unexpected call ${tool}`);
  }

  tools(name) { return this.calls.filter(call => call[1] === name); }

  definitionReads() { return this.calls.filter(call => call[0] === 'definition').map(call => call[1]); }
}

async function runFetch(t, tenant, { withBpc = true } = {}) {
  const out = tempDir(t);
  const manifest = await fetching.fetchAll({ definition: tenant.definition, call: tenant.call, platform: tenant.platform,
    host: HOST, automationId: ROOT, out, withBpc });
  return { manifest, out };
}

const read = (out, name) => JSON.parse(fs.readFileSync(path.join(out, name), 'utf8'));
const exists = (out, name) => fs.existsSync(path.join(out, name));
const reasons = manifest => Object.fromEntries(manifest.notVerified.map(item => [item.read, item.reason]));

// The output folder.

test('a folder with files is refused and left as it was', t => {
  const out = tempDir(t);
  fs.writeFileSync(path.join(out, 'bpc.json'), '{"score": {"overallScore": 1}}');
  assert.throws(() => fetching.refuseUsedFolder(out), /already has files/u);
  assert.deepEqual(fs.readdirSync(out), ['bpc.json']);
});

test('an empty or new folder is used', async t => {
  const out = tempDir(t);
  assert.doesNotThrow(() => fetching.refuseUsedFolder(out));
  assert.doesNotThrow(() => fetching.refuseUsedFolder(path.join(out, 'new')));
  const tenant = new FakeTenant({ [ROOT]: definition('Root') });
  await fetching.fetchAll({ definition: tenant.definition, call: tenant.call, host: HOST, automationId: ROOT, out, withBpc: true });
  assert.ok(fs.readdirSync(out).includes('manifest.json'));
});

// The target.

test('a bare automation id names no host', () => {
  assert.deepEqual(fetching.parseTarget(ROOT), { host: null, automationId: ROOT });
  assert.deepEqual(fetching.parseTarget(` ${ROOT} `), { host: null, automationId: ROOT });
});

test('builder URLs give the host and the id', () => {
  const base = `https://your-tenant.unifyapps.com/p/0/automations/${ROOT}`;
  for (const url of [`${base}/builder`, `${base}/tests/test-cases/x/builder`, `${base}?tab=runs`, base]) {
    assert.deepEqual(fetching.parseTarget(url), { host: 'your-tenant.unifyapps.com', automationId: ROOT }, url);
  }
});

test("a URL's host is lower-cased so it compares with the folder's tenant", () => {
  assert.deepEqual(fetching.parseTarget(`https://Your-Tenant.UnifyApps.com/p/0/automations/${ROOT}/builder`), { host: 'your-tenant.unifyapps.com', automationId: ROOT });
});

test('a bad id or a lone host is refused', () => {
  for (const target of ['../../etc', 'abc', 'h.example', 'https://h.example/p/0/automations/templates', '', undefined, 'A'.repeat(24)]) {
    assert.throws(() => fetching.parseTarget(target), /automation id/u, String(target));
  }
});

// Callees.

test('literal ids are followed and dynamic ones recorded', async t => {
  const child = automationId(1);
  const batchChild = automationId(2);
  const formula = `=IF(ISBLANK({{ n_s.outputs.id }}), "${automationId(3)}", {{ n_s.outputs.id }})`;
  const tenant = new FakeTenant({
    [ROOT]: definition('Root', callNode('n_1', child), callNode('n_2', batchChild, { resource: 'callables_call_automation_batch' }),
      callNode('n_3', '{{ n_x.outputs.automationId }}'), callNode('n_4', formula),
      callNode('n_5', automationId(4), { resource: 'callables_call_interface' }),
      { id: 'n_6', context: { resourceName: 'variable_by_unifyapps_create_variables' }, inputs: { automationId: automationId(5) } }),
    [child]: definition('Child'), [batchChild]: definition('Batch child') });
  const { manifest, out } = await runFetch(t, tenant);
  assert.deepEqual(manifest.tree[ROOT].calls, [child, batchChild]);
  assert.deepEqual(manifest.tree[ROOT].dynamic.map(item => item.node), ['n_3', 'n_4']);
  assert.deepEqual(tenant.definitionReads().sort(), [ROOT, child, batchChild].sort());
  assert.equal(read(out, `callees/${child}.json`).name, 'Child');
  assert.equal(manifest.fetched.callees, 2);
  assert.ok(`callee at n_4 in ${ROOT}` in reasons(manifest));
});

test('streaming and scheduled calls are followed', async t => {
  const scheduled = automationId(1);
  const streamed = automationId(2);
  const tenant = new FakeTenant({
    [ROOT]: definition('Root', callNode('n_1', scheduled, { resource: 'callables_schedule_a_callable', kind: 'ACTION', key: 'automation_id' }),
      callNode('n_2', streamed, { resource: 'callables_call_automation_streaming', kind: 'LOOP' })),
    [scheduled]: definition('Scheduled'), [streamed]: definition('Streamed') });
  const { manifest, out } = await runFetch(t, tenant);
  assert.deepEqual(manifest.tree[ROOT].calls, [scheduled, streamed]);
  assert.deepEqual([scheduled, streamed].map(callee => read(out, `callees/${callee}.json`).name), ['Scheduled', 'Streamed']);
});

test('fetch and the facts block name the same steps as calls to another automation', async t => {
  const calls = [callNode('n_call', automationId(1)), callNode('n_batch', automationId(2), { resource: 'callables_call_automation_batch' }),
    callNode('n_async', automationId(3), { resource: 'callables_call_automation_async' }),
    callNode('n_stream', automationId(4), { resource: 'callables_call_automation_streaming', kind: 'LOOP' }),
    callNode('n_evaluate', automationId(5), { resource: 'ai_evaluator_by_unifyapps_call_metric_evaluation_automation' }),
    callNode('n_schedule', automationId(6), { resource: 'callables_schedule_a_callable', kind: 'ACTION', key: 'automation_id' })];
  const notCalls = [callNode('n_interface', automationId(7), { resource: 'callables_call_interface', key: 'callableInterfaceId' }),
    callNode('n_cancel', automationId(8), { resource: 'callables_cancel_scheduled_callable', kind: 'ACTION' })];
  const flow = definition('Root', ...calls, ...notCalls);
  const expected = calls.map(call => [call.id, call.inputs.automationId ?? call.inputs.automation_id]);
  const { manifest } = await runFetch(t, new FakeTenant({ [ROOT]: flow }));
  assert.deepEqual(manifest.tree[ROOT].calls, expected.map(([, id]) => id));
  assert.deepEqual(facts(flow).callees.map(call => [call.node, call.callee]), expected);
});

test('a literal that is not an id is a gap that says so, and a run time id keeps its own reason', async t => {
  const expression = '{{ n_x.outputs.automationId }}';
  const tenant = new FakeTenant({ [ROOT]: definition('Root', callNode('n_1', 'Order Intake'), callNode('n_2', expression), callNode('n_3', '')) });
  const { manifest } = await runFetch(t, tenant);
  const found = reasons(manifest);
  assert.deepEqual([found[`callee at n_1 in ${ROOT}`], found[`callee at n_2 in ${ROOT}`], found[`callee at n_3 in ${ROOT}`]], [
    "'Order Intake' is not an automation id, so it is not followed",
    'id is built at run time, so it is not followed',
    'the step names no automation']);
  assert.deepEqual(manifest.tree[ROOT].calls, []);
  assert.deepEqual(manifest.tree[ROOT].dynamic.map(item => item.ref), ['Order Intake', expression, '']);
});

test('fetch and the facts block agree on which callee ids are fixed', async t => {
  const refs = [automationId(1), 'Order Intake', '{{ n_s.outputs.id }}', '=IF(TRUE, "a", "b")'];
  const flow = definition('Root', ...refs.map((ref, index) => callNode(`n_${index}`, ref)));
  const { manifest } = await runFetch(t, new FakeTenant({ [ROOT]: flow, [automationId(1)]: definition('Child') }));
  const listed = facts(flow).callees.map(call => call.callee).filter(callee => callee !== 'dynamic');
  assert.deepEqual([manifest.tree[ROOT].calls, listed], [[automationId(1)], [automationId(1)]]);
});

test('a cycle reads each automation once', async t => {
  const other = automationId(1);
  const tenant = new FakeTenant({ [ROOT]: definition('A', callNode('n_1', other)), [other]: definition('B', callNode('n_1', ROOT), callNode('n_2', other)) });
  const { manifest } = await runFetch(t, tenant);
  assert.deepEqual(tenant.definitionReads().sort(), [ROOT, other].sort());
  assert.deepEqual(manifest.tree[other].calls, [ROOT, other]);
});

test('a fan out stops at the cap and names what it skipped', async t => {
  const callees = Array.from({ length: 30 }, (unused, index) => automationId(index + 1));
  const tenant = new FakeTenant({ [ROOT]: definition('Root', ...callees.map((callee, index) => callNode(`n_${index}`, callee))),
    ...Object.fromEntries(callees.map(callee => [callee, definition(callee)])) });
  const { manifest } = await runFetch(t, tenant);
  assert.equal(tenant.definitionReads().length, fetching.MAX_AUTOMATIONS);
  const skipped = Object.keys(reasons(manifest)).filter(name => name.startsWith('callee '));
  assert.deepEqual(skipped.sort(), callees.slice(fetching.MAX_AUTOMATIONS - 1).map(callee => `callee ${callee}`).sort());
});

test('a chain stops at the cap', async t => {
  const chain = [ROOT, ...Array.from({ length: 29 }, (unused, index) => automationId(index + 1))];
  const tenant = new FakeTenant(Object.fromEntries(chain.slice(0, -1).map((current, index) => [current, definition(current, callNode('n_1', chain[index + 1]))])));
  const { manifest } = await runFetch(t, tenant);
  assert.equal(tenant.definitionReads().length, fetching.MAX_AUTOMATIONS);
  assert.equal(manifest.notVerified.filter(item => item.read.startsWith('callee')).length, 1);
});

test('a callee that fails is a gap and the rest continue', async t => {
  const missing = automationId(1);
  const present = automationId(2);
  const tenant = new FakeTenant({ [ROOT]: definition('Root', callNode('n_1', missing), callNode('n_2', present)), [present]: definition('Present') });
  const { manifest, out } = await runFetch(t, tenant);
  assert.equal(reasons(manifest)[`callee ${missing}`], NOT_FOUND);
  assert.ok(exists(out, `callees/${present}.json`));
  assert.ok(!exists(out, `callees/${missing}.json`));
});

// Failures.

test('a failing read is listed and the other files still write', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') },
    { answers: { list_workflow_runs: new Error('list_workflow_runs: HTTP 500'), list_apis: new Error('list_apis: HTTP 500') } });
  const { manifest, out } = await runFetch(t, tenant);
  assert.equal(reasons(manifest).runs, 'list_workflow_runs: HTTP 500');
  assert.equal(reasons(manifest).APIs, 'list_apis: HTTP 500');
  assert.ok(exists(out, 'definition.json'));
  assert.ok(!exists(out, 'runs.json'));
  assert.ok(exists(out, 'manifest.json'));
});

test('an answer with an error code is a failure', async t => {
  const tenant = new FakeTenant({ [ROOT]: { errorCode: 'E_DENIED' } },
    { answers: { list_workflow_runs: { success: false, error: { message: 'E_DENIED' } } } });
  const { manifest } = await runFetch(t, tenant);
  assert.equal(reasons(manifest).definition, 'E_DENIED');
  assert.equal(reasons(manifest).runs, 'E_DENIED');
});

test('an answer of the wrong shape is a gap, not a crash', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') }, { answers: { list_workflow_runs: { success: true, response: { runs: 5 } } } });
  const { manifest, out } = await runFetch(t, tenant);
  assert.equal(reasons(manifest).runs, 'answer has no runs list');
  assert.ok(exists(out, 'manifest.json'));
});

test('a definition with no nodes list is a gap', async t => {
  const { manifest, out } = await runFetch(t, new FakeTenant({ [ROOT]: { name: 'Root' } }));
  assert.equal(reasons(manifest).definition, 'answer has no nodes list');
  assert.ok(!exists(out, 'definition.json'));
});

test('a failed root definition still reads runs, APIs and the best practice check', async t => {
  const tenant = new FakeTenant({});
  const { manifest, out } = await runFetch(t, tenant);
  assert.equal(manifest.fetched.definition, false);
  assert.equal(reasons(manifest).definition, NOT_FOUND);
  assert.equal(manifest.fetched.runs, 1);
  assert.notEqual(manifest.fetched.bpc, null);
  assert.ok(!exists(out, 'definition.json'));
});

// The Best Practice Check.

test('the score and the failing checks are read once and saved in the review shape', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') });
  const { manifest, out } = await runFetch(t, tenant);
  assert.deepEqual(tenant.tools('get_workflow_best_practice_report').map(call => [call[0], call[2]]),
    [['automation-code', { workflowIds: [ROOT] }]]);
  assert.deepEqual(read(out, 'bpc.json'), {
    score: { overallScore: 95, checksPassed: 9, totalChecks: 10, categories: { performance: 90 }, version: 7 },
    issues: [{ checkId: 'CHECK_1' }] });
  assert.deepEqual(manifest.fetched.bpc, { score: true, issues: 1 });
});

test('--no-bpc makes no best practice call and says so', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') });
  const { manifest, out } = await runFetch(t, tenant, { withBpc: false });
  assert.deepEqual(tenant.tools('get_workflow_best_practice_report'), []);
  assert.ok(!exists(out, 'bpc.json'));
  assert.equal(reasons(manifest)['best practice check'], 'skipped with --no-bpc');
});

const bpcAnswer = entry => ({ success: true, response: { workflows: [{ workflowId: ROOT, passedChecks: 9, totalChecks: 10, failing: [{ checkId: 'CHECK_1' }], ...entry }] } });

test('a missing score still saves the failing checks', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') }, { answers: { get_workflow_best_practice_report: bpcAnswer({ score: null }) } });
  const { manifest, out } = await runFetch(t, tenant);
  assert.equal(reasons(manifest)['best practice score'], 'answer has no score number');
  assert.deepEqual(read(out, 'bpc.json'), { score: null, issues: [{ checkId: 'CHECK_1' }] });
});

test('the default answers review and print', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root', plainNode('n_1')) });
  const { out } = await runFetch(t, tenant);
  const lines = render(review(out)).split('\n');
  assert.ok(lines.includes('Get Score: 95 (9 of 10 checks passed)'), lines.join('\n'));
  assert.ok(lines.includes('[medium] CHECK_1 | - | CHECK_1'), lines.join('\n'));
});

test('a score without a number is a gap and is not saved', async t => {
  for (const score of [undefined, 'high', '', true, { value: 1 }]) {
    const tenant = new FakeTenant({ [ROOT]: definition('Root', plainNode('n_1')) }, { answers: { get_workflow_best_practice_report: bpcAnswer({ score }) } });
    const { manifest, out } = await runFetch(t, tenant);
    assert.equal(reasons(manifest)['best practice score'], 'answer has no score number', String(score));
    assert.equal(read(out, 'bpc.json').score, null);
    assert.deepEqual(manifest.fetched.bpc, { score: false, issues: 1 });
    assert.deepEqual(render(review(out)).split('\n').filter(line => line.startsWith('Get Score')), []);
  }
});

test('a numeric string score is read as a number', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root', plainNode('n_1')) }, { answers: { get_workflow_best_practice_report: bpcAnswer({ score: '95' }) } });
  const { out } = await runFetch(t, tenant);
  assert.equal(read(out, 'bpc.json').score.overallScore, 95);
  assert.ok(render(review(out)).split('\n').includes('Get Score: 95 (9 of 10 checks passed)'));
});

test('a row that is not an object with a check id is left out and counted', async t => {
  const failing = [{ checkId: 'CHECK_1' }, 'junk', { checkTitle: 'no id' }, { checkId: 7 }];
  const tenant = new FakeTenant({ [ROOT]: definition('Root') }, { answers: { get_workflow_best_practice_report: bpcAnswer({ score: 90, failing }) } });
  const { manifest, out } = await runFetch(t, tenant);
  assert.equal(reasons(manifest)['best practice issues'], '3 of 4 rows have no checkId and were left out');
  assert.deepEqual(read(out, 'bpc.json').issues, [{ checkId: 'CHECK_1' }]);
});

test('an automation the report does not score is a gap and saves no bpc.json', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') },
    { answers: { get_workflow_best_practice_report: { success: true, response: { workflows: [], notFound: [ROOT] } } } });
  const { manifest, out } = await runFetch(t, tenant);
  assert.match(reasons(manifest)['best practice check'], /no score for this automation/u);
  assert.equal(manifest.fetched.bpc, null);
  assert.ok(!exists(out, 'bpc.json'));
});

test('ignored rows are kept for the review to drop', async () => {
  const call = async () => bpcAnswer({ score: 80, failing: [{ checkId: 'CHECK_1', ignored: true }, { checkId: 'CHECK_2', ignored: false }] });
  const { data, gaps } = await reads.bestPractice({ call, automationId: ROOT });
  assert.deepEqual(data.issues.map(row => [row.checkId, row.ignored]), [['CHECK_1', true], ['CHECK_2', false]]);
  assert.deepEqual(gaps, []);
});

// Runs, APIs and objects.

test('runs are read once, newest first, and their fields keep the review names', async () => {
  const seen = [];
  const call = async (server, tool, args) => {
    seen.push([server, tool, args]);
    return { success: true, response: { total: 3204, rows: [], runs: [
      { runId: 'r1', status: 'FAILED', startTime: 1, endTime: 2, executionTimeMs: 12, runTimeType: 'DEFAULT', deployedWorkflowId: 'd1', failedNodeIds: ['n_a'] },
      { ID: 'r2', STATUS: 'COMPLETED', EXECUTION_TIME: 5, FAILED_NODES: null }] } };
  };
  const { data, gaps } = await reads.readRuns({ call, automationId: ROOT });
  assert.deepEqual(seen, [['automation-code', 'list_workflow_runs', { workflowId: ROOT, runType: 'workflow', limit: reads.MAX_RUNS }]]);
  assert.deepEqual(gaps, []);
  assert.equal(data.total, 3204);
  assert.deepEqual(data.runs[0], { ID: 'r1', WORKFLOW_ID: ROOT, STATUS: 'FAILED', START_TIME: 1, END_TIME: 2, EXECUTION_TIME: 12,
    RUN_TIME_TYPE: 'DEFAULT', DEPLOYED_WORKFLOW_ID: 'd1', FAILED_NODES: ['n_a'] });
  assert.deepEqual([data.runs[1].ID, data.runs[1].STATUS, data.runs[1].EXECUTION_TIME, data.runs[1].FAILED_NODES], ['r2', 'COMPLETED', 5, null]);
});

test('APIs come with their group and the policies on both', async t => {
  const apis = [
    { apiId: 'e1', name: 'API one', path: 'one', groupId: 'g1', policies: [{ policyId: 'p1', type: 'RATE_LIMITING' }], contract: { big: true } },
    { apiId: 'e2', name: 'API two', path: 'two', groupId: 'g1', policies: [] }];
  const groups = { g1: { groupId: 'g1', name: 'Group', policies: [{ policyId: 'p2', type: 'ACL' }], apis: [{}], accessProfiles: [{ auth: 'secret' }] } };
  const tenant = new FakeTenant({ [ROOT]: definition('Root') }, { apis, groups });
  const { manifest, out } = await runFetch(t, tenant);
  const saved = read(out, 'apis.json');
  assert.deepEqual(tenant.tools('list_apis').map(call => [call[0], call[2]]), [['api-gateway', { host: HOST, automationId: ROOT, limit: reads.MAX_APIS }]]);
  assert.deepEqual(tenant.tools('get_api_group').map(call => call[2]), [{ host: HOST, groupId: 'g1' }]);
  assert.deepEqual(saved.apis.map(entry => [entry.api.id, entry.api.name, entry.group.name,
    entry.policies.map(policy => policy.policyId), entry.groupPolicies.map(policy => policy.policyId)]),
  [['e1', 'API one', 'Group', ['p1'], ['p2']], ['e2', 'API two', 'Group', [], ['p2']]]);
  assert.equal('contract' in saved.apis[0].api, false);
  assert.equal('accessProfiles' in saved.apis[0].group, false);
  assert.equal(manifest.fetched.apis, 2);
});

test('an API that cannot be read is a gap and the others are kept', async t => {
  const apis = [{ apiId: 'e1', name: 'One', path: 'one', policies: [] }, { apiId: 'e2', name: 'Two', path: 'two', policies: [] }];
  const tenant = new FakeTenant({ [ROOT]: definition('Root') }, { apis, answers: { get_api: args => (args.apiId === 'e1' ? new Error('get_api: HTTP 403') : undefined) } });
  const { manifest, out } = await runFetch(t, tenant);
  assert.equal(reasons(manifest)['API e1'], 'get_api: HTTP 403');
  assert.deepEqual(read(out, 'apis.json').apis.map(entry => entry.api.id), ['e2']);
});

test('a list of APIs cut short by its limit is a gap', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') }, { apis: [{ apiId: 'e1', policies: [] }],
    answers: { list_apis: { apis: [{ apiId: 'e1' }], total: 30 } } });
  const { manifest } = await runFetch(t, tenant);
  assert.equal(reasons(manifest).APIs, '1 of 30 APIs read');
});

test('objects are read in one call, saved by a safe name, and dynamic or missing ones are gaps', async t => {
  const orders = { id: 'e_orders', name: 'Orders', indexes: [{ name: 'by_key', fields: [{ field: 'key', direction: 'asc' }] }] };
  const tenant = new FakeTenant({ [ROOT]: definition('Root', storageNode('n_1', 'e_orders'), storageNode('n_2', 'a/b'),
    storageNode('n_3', '{{ n_1.outputs.type }}'), storageNode('n_4', 'e_orders'), storageNode('n_5', 'e_missing')) },
  { objects: { e_orders: orders, 'a/b': { id: 'a/b', indexes: [] } } });
  const { manifest, out } = await runFetch(t, tenant);
  assert.deepEqual(tenant.tools('get_objects').map(call => [call[0], call[2]]),
    [['object', { host: HOST, objectIds: ['e_orders', 'a/b', 'e_missing'], parts: ['indexes'] }]]);
  assert.deepEqual(read(out, 'objects/e_orders.json'), orders);
  assert.ok(exists(out, 'objects/a%2Fb.json'));
  assert.deepEqual(manifest.fetched.objects, ['a/b', 'e_orders']);
  assert.match(reasons(manifest)['object e_missing'], /not found/u);
  assert.match(reasons(manifest)[`object at n_3 in ${ROOT}`], /built at run time/u);
});

test('objects past the cap are not read and are named', async t => {
  const types = Array.from({ length: reads.MAX_OBJECTS + 2 }, (unused, index) => `e_obj${index}`);
  const tenant = new FakeTenant({ [ROOT]: definition('Root', ...types.map((type, index) => storageNode(`n_${index}`, type))) },
    { objects: Object.fromEntries(types.map(type => [type, { id: type, indexes: [] }])) });
  const { manifest } = await runFetch(t, tenant);
  assert.equal(tenant.tools('get_objects')[0][2].objectIds.length, reads.MAX_OBJECTS);
  assert.deepEqual(types.slice(reads.MAX_OBJECTS).map(type => reasons(manifest)[`object ${type}`]),
    types.slice(reads.MAX_OBJECTS).map(() => `not read: the cap of ${reads.MAX_OBJECTS} objects was reached`));
});

test('an object read that fails is a gap for each object', async () => {
  const call = async () => { throw new Error('get_objects: HTTP 500'); };
  const { data, gaps } = await reads.readObjects({ call, host: HOST, objectTypes: ['e_a', 'e_b'] });
  assert.deepEqual(data, {});
  assert.deepEqual(gaps, [{ read: 'object e_a', reason: 'get_objects: HTTP 500' }, { read: 'object e_b', reason: 'get_objects: HTTP 500' }]);
});

test('the manifest names the deployment the draft is ahead of', async t => {
  const { manifest, out } = await runFetch(t, new FakeTenant({ [ROOT]: definition('Root') }));
  assert.deepEqual([manifest.name, manifest.version, manifest.deployment], ['Root', 7, { status: 'DEPLOYED', workflowVersion: 6 }]);
  assert.deepEqual(read(out, 'manifest.json'), manifest);
});

// Run timing.

test('timing is saved per finished run and counted in the manifest', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') });
  const { manifest, out } = await runFetch(t, tenant);
  assert.deepEqual(tenant.platformCalls.filter(call => call[1] === '/api/workflow-runs/node-executions').length, 1);
  const [, , body] = tenant.platformCalls.find(call => call[1] === '/api/workflow-runs/node-executions');
  assert.equal(body.aggregationQuery.entityType, 'WORKFLOW_NODE_EXECUTION');
  assert.equal(body.executedWorkflowDefinitionRequest.workflowId, ROOT);
  assert.equal(body.executedWorkflowDefinitionRequest.test, true);
  const saved = read(out, 'timing/r1.json');
  assert.equal(saved.runId, 'r1');
  assert.deepEqual(saved.slowestNodes, [{ nodeId: 'n_fetch', totalTimeMs: 49 }]);
  assert.deepEqual(manifest.fetched.timing, { r1: 1 });
  assert.ok(fetching.summary(manifest).includes("timing=[\"r1\"]"));
});

test('a tenant with no runs reads no timing', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') },
    { answers: { list_workflow_runs: { success: true, response: { total: 0, runs: [] } } } });
  const { manifest, out } = await runFetch(t, tenant);
  assert.deepEqual(tenant.platformCalls, []);
  assert.deepEqual(manifest.fetched.timing, {});
  assert.ok(!exists(out, 'timing'));
});

test('a failed timing read is a gap and the other reads still run', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') },
    { platformAnswers: { '/api/workflow-runs/node-executions': { __error__: 'the tenant answered HTTP 404' } } });
  const { manifest, out } = await runFetch(t, tenant);
  assert.equal(reasons(manifest)['node timing of run r1'], 'the tenant answered HTTP 404');
  assert.equal(manifest.fetched.definition, true);
  assert.deepEqual(manifest.fetched.timing, {});
  assert.ok(!exists(out, 'timing'));
});

test('a timing read that throws is a gap and the other reads still run', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') },
    { platformAnswers: { '/api/workflow-runs/node-executions': () => { throw new Error('boom'); } } });
  const { manifest } = await runFetch(t, tenant);
  assert.match(reasons(manifest)['timing of run r1'], /^Error: boom/u);
  assert.equal(manifest.fetched.definition, true);
});

test('every platform call the fetch makes is a read of the solution folder tenant', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') });
  await runFetch(t, tenant);
  for (const [method, pathname] of tenant.platformCalls) {
    assert.ok([['POST', '/api/aggregation'], ['POST', '/api/workflow-runs/node-executions']]
      .some(([ok, prefix]) => method === ok && pathname === prefix), `${method} ${pathname}`);
  }
});

// The pieces of the new reads.

test('unwrap takes off the success and response wrapper and keeps any other answer', () => {
  assert.deepEqual(reads.unwrap({ success: true, response: { a: 1 } }), { a: 1 });
  assert.deepEqual(reads.unwrap({ apis: [] }), { apis: [] });
  assert.deepEqual(reads.unwrap({ success: true, response: [1] }), { success: true, response: [1] });
  assert.equal(reads.unwrap('text'), 'text');
});

test('unwrap throws on success false, with the reason the tool gave', () => {
  assert.throws(() => reads.unwrap({ success: false, error: { message: 'no access' } }), /no access/u);
  assert.throws(() => reads.unwrap({ success: false, error: 'E_DENIED' }), /E_DENIED/u);
  assert.throws(() => reads.unwrap({ success: false }), /success: false/u);
});

test('asScore reads numbers and numeric strings only', () => {
  assert.deepEqual([95, '95', '97.5', 0].map(reads.asScore), [95, 95, 97.5, 0]);
  assert.deepEqual([true, '', ' ', 'high', null, undefined, Number.NaN, Infinity, {}].map(reads.asScore), [null, null, null, null, null, null, null, null, null]);
});

function fakePlatform(answer) {
  const seen = [];
  const platformCall = async (tenant, method, pathname) => { seen.push([tenant, method, pathname]); return answer; };
  return { seen, reader: fetching.definitionReader({ platformCall, tenant: HOST }) };
}

test('the definition reader sends only a GET of the definition, to the folder tenant', async () => {
  const { seen, reader } = fakePlatform({ status: 200, text: JSON.stringify({ name: 'Root', nodes: [] }) });
  assert.deepEqual(await reader(ROOT), { name: 'Root', nodes: [] });
  assert.deepEqual(seen, [[HOST, 'GET', `/api/workflow-definition/${ROOT}`]]);
});

test('the definition reader refuses anything but an automation id, before any call', async () => {
  const { seen, reader } = fakePlatform({ status: 200, text: '{}' });
  for (const target of ['../../x', `${ROOT}/delete`, 'abc', '']) await assert.rejects(reader(target), /is not an automation id/u, target);
  assert.deepEqual(seen, []);
});

test('the definition reader says not found for a 404, and for a 500 whose cause says not found', async () => {
  for (const answer of [{ status: 404, text: '' }, { status: 500, text: JSON.stringify({ rootCauseMessage: 'Workflow Not Found for id' }) }]) {
    await assert.rejects(fakePlatform(answer).reader(ROOT), { message: NOT_FOUND }, String(answer.status));
  }
});

test('the definition reader names the status and the cause of any other failure', async () => {
  await assert.rejects(fakePlatform({ status: 500, text: JSON.stringify({ rootCauseMessage: 'boom' }) }).reader(ROOT), { message: 'the tenant answered HTTP 500: boom' });
  await assert.rejects(fakePlatform({ status: 502, text: '<html>bad gateway</html>' }).reader(ROOT), { message: 'the tenant answered HTTP 502' });
  await assert.rejects(fakePlatform({ status: 200, text: '<html>sign in</html>' }).reader(ROOT), { message: 'answer is not JSON' });
});

// The summary and the whole path.

test('the summary names the automation, what was saved and every gap', async t => {
  const { manifest } = await runFetch(t, new FakeTenant({ [ROOT]: definition('Root', callNode('n_1', '{{ x }}')) }, { answers: { list_apis: new Error('list_apis: HTTP 500') } }));
  assert.deepEqual(fetching.summary(manifest).split('\n'), [
    `Root (${ROOT}) on ${HOST}: draft v7, deployment DEPLOYED (workflow v6)`,
    'saved: definition=true, callees=0, bpc={"score":true,"issues":1}, runs=1 of 9, apis=null, objects=0, timing=["r1"]',
    `NOT VERIFIED callee at n_1 in ${ROOT}: id is built at run time, so it is not followed`,
    'NOT VERIFIED APIs: list_apis: HTTP 500']);
});

test('the summary says plainly when the automation could not be read', async t => {
  const { manifest } = await runFetch(t, new FakeTenant({}));
  const [head] = fetching.summary(manifest).split('\n');
  assert.equal(head, `Automation ${ROOT} could not be read on ${HOST}: no review is possible without its definition.`);
});

test('a fetched folder reviews end to end with its tenant facts', async t => {
  const child = automationId(1);
  const orders = { id: 'e_orders', name: 'Orders', indexes: [{ name: 'by_status', fields: [{ field: 'status', direction: 'asc' }] }] };
  const tenant = new FakeTenant({ [ROOT]: { ...definition('Root', callNode('n_call', child), storageNode('n_read', 'e_orders')), id: ROOT },
    [child]: { ...definition('Child', plainNode('n_x')), id: child } }, { objects: { e_orders: orders },
    apis: [{ apiId: 'e1', name: 'Orders API', path: 'orders', groupId: 'g1', policies: [] }],
    groups: { g1: { groupId: 'g1', name: 'Group', policies: [{ policyId: 'p1', type: 'RATE_LIMITING' }] } } });
  const { out } = await runFetch(t, tenant);
  const result = review(out);
  assert.deepEqual(result.automation.callees, [{ id: child, name: 'Child' }]);
  assert.deepEqual([result.automation.host, result.automation.version, result.getScore.overallScore], [HOST, 7, 95]);
  const facts_ = result.facts[ROOT].tenant;
  assert.deepEqual([facts_.callTreeDepth, facts_.runs.failedAt, facts_.apis, facts_.objects.e_orders.indexedFields],
    [1, { n_1: 1 }, [{ name: 'Orders API', path: 'orders', policyTypes: ['RATE_LIMITING'], hasRateLimit: true }], ['status']]);
  const text = render(result);
  assert.ok(text.includes('Recent runs: 1 read of 9: 1 FAILED (failed 1 at n_1)'), text);
});

test('an API list with a null row is a gap for the APIs, and the other reads still run', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') }, { answers: { list_apis: { apis: [null], total: 1 } } });
  const { manifest, out } = await runFetch(t, tenant);
  assert.match(reasons(manifest).APIs, /^TypeError: /u);
  assert.ok(exists(out, 'runs.json') && exists(out, 'bpc.json') && exists(out, 'manifest.json'));
});

test('an API read that answers nothing is a gap, not a crash', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root') },
    { apis: [{ apiId: 'api1', groupId: 'g1' }], groups: { g1: { groupId: 'g1', policies: [] } }, answers: { get_api: null } });
  const { manifest } = await runFetch(t, tenant);
  assert.ok(reasons(manifest).APIs);
  assert.equal(manifest.fetched.definition, true);
});

test('a definition with a null step keeps the root and turns the callee walk into a gap', async t => {
  const tenant = new FakeTenant({ [ROOT]: definition('Root', null) });
  const { manifest, out } = await runFetch(t, tenant);
  assert.match(reasons(manifest).callees, /^TypeError: /u);
  assert.ok(exists(out, 'definition.json'));
  assert.equal(manifest.fetched.callees, 0);
});

test('the timing platform adapter sends the body as JSON and turns a failure into an error answer', async () => {
  const seen = [];
  const platformCall = async (tenant, method, pathname, options) => { seen.push([tenant, method, pathname, options]); return { status: 200, text: '{"objects":[]}' }; };
  const platform = fetching.timingPlatform({ platformCall, tenant: HOST });
  assert.deepEqual(await platform('POST', '/api/aggregation', { a: 1 }), { objects: [] });
  assert.deepEqual(seen, [[HOST, 'POST', '/api/aggregation', { body: '{"a":1}', headers: { 'content-type': 'application/json' } }]]);
  const failing = fetching.timingPlatform({ platformCall: async () => ({ status: 500, text: '{"rootCauseMessage":"boom"}' }), tenant: HOST });
  assert.deepEqual(await failing('POST', '/api/aggregation', {}), { __error__: 'the tenant answered HTTP 500: boom' });
  const notJson = fetching.timingPlatform({ platformCall: async () => ({ status: 200, text: '<html>' }), tenant: HOST });
  assert.deepEqual(await notJson('POST', '/api/aggregation', {}), { __error__: 'answer is not JSON' });
});
