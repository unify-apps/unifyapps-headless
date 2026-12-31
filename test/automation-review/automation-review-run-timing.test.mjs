// Run timing reads: the query shapes match the product's run reader, and failed or malformed answers are gaps.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as runTiming from '../../skills/automation-review/scripts/run-timing.mjs';
import * as fetchTiming from '../../skills/automation-review/scripts/fetch-timing.mjs';

const RUN = { ID: 'r1', STATUS: 'COMPLETED', START_TIME: 1000, END_TIME: 2000, EXECUTION_TIME: 700,
  RUN_TIME_TYPE: 'DEFAULT', DEPLOYED_WORKFLOW_ID: 'd1', OTEL_TRACE_ID: 't1' };

test('run timing: the node execution request uses the runs endpoint and aggregation query', () => {
  const body = runTiming.nodeExecutionsQuery(RUN, runTiming.RUN_STORES[0], { workflowId: 'wf', now: 5000 });
  const query = body.aggregationQuery;
  assert.deepEqual([query.entityType, query.group], ['WORKFLOW_NODE_EXECUTION', 'PLATFORM']);
  assert.equal(query.projections[0].name, 'CURRENT_NODE_ID');
  assert.deepEqual(query.page, { limit: 999, offset: 0 });
  assert.equal(body.traceId, 't1');
  assert.deepEqual(body.executedWorkflowDefinitionRequest, { deployedWorkflowId: 'd1', test: true, workflowId: 'wf' });
  assert.deepEqual(query.timeFilter, { since: -9000, until: 12000 });
  assert.deepEqual(query.filter.values[0], { op: 'IN', field: 'DEPLOYED_WORKFLOW', values: ['d1'] });
});

test('run timing: the test store queries the test group and every node read asks for the test definition', () => {
  const store = runTiming.RUN_STORES[1];
  assert.equal(store.group, 'TEST_WORKFLOW_EXECUTION');
  const body = runTiming.nodeExecutionsQuery(RUN, store, { workflowId: 'wf', now: 5000 });
  assert.equal(body.aggregationQuery.group, 'TEST_WORKFLOW_EXECUTION');
  assert.equal(body.executedWorkflowDefinitionRequest.test, true);
  assert.equal(runTiming.nodeExecutionsQuery(RUN, runTiming.RUN_STORES[0], { workflowId: 'wf', now: 5000 })
    .executedWorkflowDefinitionRequest.test, true);
  assert.equal(runTiming.RUN_STORES[0].group, 'PLATFORM');
});

/** A fake platform that answers by [path, entityType]. */
function platformThat(answers) {
  const calls = [];
  const platform = async (method, pathname, body) => {
    calls.push([method, pathname, body]);
    const entity = body && typeof body === 'object' ? body.entityType : null;
    return answers.get(`${pathname}|${entity}`) ?? answers.get(`${pathname}|null`);
  };
  return { platform, calls };
}

test('fetch timing: reads node executions through the endpoint and ranks the slowest nodes', async () => {
  const answers = new Map([
    ['/api/aggregation|WORKFLOW_EXECUTION', { objects: [{ columns: RUN }] }],
    ['/api/workflow-runs/node-executions|null', { objects: [
      { columns: { CURRENT_NODE_ID: 'n_llm' }, projections: [{ columns: { STATUS: 'COMPLETED', ENTRY_TIME: 1010, EXIT_TIME: 1050, EXECUTION_TIME: 40, RETRY_COUNT: 0 } }] },
      { columns: { CURRENT_NODE_ID: 'n_loop' }, projections: [{ columns: { STATUS: 'COMPLETED', ENTRY_TIME: 1000, EXIT_TIME: 1500, EXECUTION_TIME: 500, RETRY_COUNT: 0 } }] },
    ] }],
  ]);
  const { platform, calls } = platformThat(answers);
  const { data, gaps } = await fetchTiming.readRunTiming({ platform, runId: 'r1', workflowId: 'wf' });
  assert.deepEqual(gaps, []);
  assert.deepEqual(data.slowestNodes, [{ nodeId: 'n_loop', totalTimeMs: 500 }, { nodeId: 'n_llm', totalTimeMs: 40 }]);
  assert.deepEqual(calls.map(call => call[1]), ['/api/aggregation', '/api/workflow-runs/node-executions']);
});

test('fetch timing: a run row found in the test store reads timing from that store', async () => {
  const calls = [];
  const platform = async (method, pathname, body) => {
    calls.push([method, pathname, body]);
    if (pathname === '/api/aggregation' && body.group === 'PLATFORM') return { objects: [] };
    if (pathname === '/api/aggregation') return { objects: [{ columns: RUN }] };
    return { objects: [{ columns: { CURRENT_NODE_ID: 'n_llm' },
      projections: [{ columns: { STATUS: 'COMPLETED', EXECUTION_TIME: 40, RETRY_COUNT: 0 } }] }] };
  };
  const { data, gaps } = await fetchTiming.readRunTiming({ platform, runId: 'r1', workflowId: 'wf' });
  assert.deepEqual(gaps, []);
  assert.deepEqual(data.slowestNodes, [{ nodeId: 'n_llm', totalTimeMs: 40 }]);
  assert.deepEqual(calls.filter(call => call[1] === '/api/aggregation').map(call => call[2].group),
    ['PLATFORM', 'TEST_WORKFLOW_EXECUTION']);
  assert.equal(calls.at(-1)[2].aggregationQuery.group, 'TEST_WORKFLOW_EXECUTION');
});

test('fetch timing: a unit test run is a gap', async () => {
  const platform = async () => ({ objects: [{ columns: { ...RUN, RUN_TIME_TYPE: 'UNIT_TEST_SUITE' } }] });
  const { data, gaps } = await fetchTiming.readRunTiming({ platform, runId: 'r1', workflowId: 'wf' });
  assert.equal(data, null);
  assert.deepEqual(gaps, [{ read: 'timing of run r1', reason: 'unit-test runs carry no node timing' }]);
});

test('fetch timing: a run without a trace id is a gap', async () => {
  const platform = async () => ({ objects: [{ columns: { ...RUN, OTEL_TRACE_ID: null } }] });
  const { data, gaps } = await fetchTiming.readRunTiming({ platform, runId: 'r1', workflowId: 'wf' });
  assert.equal(data, null);
  assert.deepEqual(gaps, [{ read: 'timing of run r1', reason: 'run has no trace id' }]);
});

test('fetch timing: a failing endpoint is a gap, not an exception', async () => {
  const platform = async (method, pathname) => (pathname === '/api/workflow-runs/node-executions'
    ? { __error__: 'HTTP 500' } : { objects: [{ columns: RUN }] });
  const { data, gaps } = await fetchTiming.readRunTiming({ platform, runId: 'r1', workflowId: 'wf' });
  assert.equal(data, null);
  assert.deepEqual(gaps, [{ read: 'node timing of run r1', reason: 'HTTP 500' }]);
});

test('fetch timing: an answer without an objects list is a gap', async () => {
  const platform = async (method, pathname) => (pathname === '/api/workflow-runs/node-executions'
    ? { objects: 'nope' } : { objects: [{ columns: RUN }] });
  const { data, gaps } = await fetchTiming.readRunTiming({ platform, runId: 'r1', workflowId: 'wf' });
  assert.equal(data, null);
  assert.deepEqual(gaps, [{ read: 'node timing of run r1', reason: 'answer has no objects list' }]);
});

test('fetch timing: no run row in either store is a gap', async () => {
  const platform = async () => ({ objects: [] });
  const { data, gaps } = await fetchTiming.readRunTiming({ platform, runId: 'r1', workflowId: 'wf' });
  assert.equal(data, null);
  assert.deepEqual(gaps, [{ read: 'run details of run r1', reason: 'answer has no run row' }]);
});

test('run timing: finished runs take completed runs first then other terminal runs up to three', () => {
  const runs = { runs: [{ ID: 'a', STATUS: 'ACTIVE' }, { ID: 'b', STATUS: 'COMPLETED' },
    { ID: 'c', STATUS: 'FAILED' }, { ID: 'd', STATUS: 'COMPLETED_WITH_FAILURE' }, { ID: 'e', STATUS: 'COMPLETED' }] };
  assert.deepEqual(runTiming.finishedRuns(runs).map(row => row.ID), ['b', 'e', 'c']);
  const newestThreeFailed = { runs: [{ ID: 'f', STATUS: 'FAILED' }, { ID: 'g', STATUS: 'CANCELLED' },
    { ID: 'h', STATUS: 'COMPLETED_WITH_FAILURE' }, { ID: 'old', STATUS: 'COMPLETED' }] };
  assert.deepEqual(runTiming.finishedRuns(newestThreeFailed).map(row => row.ID), ['old', 'f', 'g']);
  assert.deepEqual(runTiming.finishedRuns(null), []);
});

test('run timing: a time filter skips a run with an end before its start or no times', () => {
  assert.equal(runTiming.graceTimeFilter({ ID: 'x' }), null);
  assert.equal(runTiming.graceTimeFilter({ START_TIME: 2000, END_TIME: 1000 }), null);
  assert.deepEqual(runTiming.graceTimeFilter({ START_TIME: 1000, END_TIME: 2000 }, { now: 0 }), { since: -9000, until: 12000 });
});
