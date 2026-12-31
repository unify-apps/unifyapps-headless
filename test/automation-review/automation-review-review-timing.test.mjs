// The report with saved run timing: the slowest-node lines and the performance field.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as built from './ar-test-builders.mjs';
import * as review from '../../skills/automation-review/scripts/review.mjs';
import * as reviewPerformance from '../../skills/automation-review/scripts/review-performance.mjs';
import * as report from '../../skills/automation-review/scripts/review-report.mjs';
import { ROOT_ID, tempDir, writeFolder } from './review-test-builders.mjs';

function writeFlow() {
  const fetch = built.action({ nodeId: 'n_fetch', resource: 'storage_by_unifyapps_fetch_records',
    inputs: { object_type: 'e_order', page: { limit: 100 } } });
  const loop = built.loop({ nodeId: 'n_loop', listSource: '{{ n_fetch.outputs.objects }}' });
  const write = built.action({ nodeId: 'n_write', resource: 'storage_by_unifyapps_create_record', label: 'Write one' });
  write.groupId = built.inside({ container: loop, arm: 'l' });
  return built.workflow({ nodes: [built.start(), fetch, loop, write, built.stop()], edges: [] });
}

function timingRecord({ slowest = null, endTime = 2000 } = {}) {
  return { runId: 'r1', workflowId: ROOT_ID, status: 'COMPLETED', startTime: 1000, endTime,
    nodeExecutions: [{ nodeId: 'n_write', executionTimeMs: 40 }, { nodeId: 'n_fetch', executionTimeMs: 20 }],
    slowestNodes: slowest ?? [{ nodeId: 'n_write', totalTimeMs: 900 }, { nodeId: 'n_fetch', totalTimeMs: 20 }] };
}

function reviewFolder(t, parts) {
  const directory = tempDir(t);
  writeFolder({ directory, ...parts });
  return review.review(directory);
}

test('timing review: slowest nodes are printed and findings carry no measured label', t => {
  const result = reviewFolder(t, { root: writeFlow(), timing: { r1: timingRecord() } });
  const found = result.findings.filter(item => item.rule === 'PER_RECORD_WRITE_IN_LOOP');
  assert.deepEqual(found.map(item => [item.performance, item.severity]), [[true, 'high']]);
  assert.ok(!('measured' in found[0]));
  assert.equal(result.performance.runId, 'r1');
  const text = report.render(result);
  assert.ok(text.includes('slowest: n_write 900 ms (run r1, last pass only)'), text);
  assert.ok(!text.includes('measured'));
});

test('timing review: a folder without timing behaves as before', t => {
  const result = reviewFolder(t, { root: writeFlow() });
  assert.ok(!('performance' in result));
  assert.ok(!report.render(result).includes('slowest:'));
});

test('timing review: the newest finished run with timing is the one shown', () => {
  const older = timingRecord({ endTime: 1500 });
  const newer = timingRecord({ endTime: 3000, slowest: [{ nodeId: 'n_other', totalTimeMs: 990 }] });
  const measured = reviewPerformance.measure({ r0: older, r2: newer });
  assert.deepEqual([measured.runId, measured.slowestNodes[0].nodeId], ['r1', 'n_other']);
  assert.equal(reviewPerformance.measure({}), null);
  assert.equal(reviewPerformance.measure(null), null);
});

test('timing review: a completed run is preferred over a newer failed one', () => {
  const failed = { ...timingRecord({ endTime: 4000, slowest: [{ nodeId: 'n_fail', totalTimeMs: 9000 }] }), runId: 'r_fail', status: 'FAILED' };
  const done = { ...timingRecord({ endTime: 3000 }), runId: 'r_done', status: 'COMPLETED' };
  assert.equal(reviewPerformance.measure({ a: failed, b: done }).runId, 'r_done');
});

test('timing review: loop steps are marked last pass only', () => {
  const shown = reviewPerformance.measure({ r1: timingRecord() }, { loopNodes: ['n_write'] });
  assert.deepEqual(shown.slowestNodes.map(item => [item.nodeId, item.lastPassOnly]), [['n_write', true], ['n_fetch', undefined]]);
});

test('timing review: a run on another deployed version is flagged', () => {
  const record = { ...timingRecord(), deployedWorkflowId: 'd_old' };
  assert.equal(reviewPerformance.measure({ r1: record }, { currentDeployedId: 'd_new' }).differsFromDraft, true);
  assert.ok(!('differsFromDraft' in reviewPerformance.measure({ r1: { ...timingRecord(), deployedWorkflowId: 'd_new' } }, { currentDeployedId: 'd_new' })));
  assert.ok(!('differsFromDraft' in reviewPerformance.measure({ r1: record })));
});

test('timing review: a draft ahead of the deployed version is flagged', () => {
  const record = { ...timingRecord(), deployedWorkflowId: 'd_same' };
  assert.equal(reviewPerformance.measure({ r1: record }, { currentDeployedId: 'd_same', draftVersion: 7, deployedWorkflowVersion: 6 }).differsFromDraft, true);
  assert.ok(!('differsFromDraft' in reviewPerformance.measure({ r1: record }, { currentDeployedId: 'd_same', draftVersion: 7, deployedWorkflowVersion: 7 })));
});

test('timing review: the report notes an undeployed draft edit', t => {
  const result = reviewFolder(t, { root: { ...writeFlow(), version: 7, deploymentState: { deployedDefinitionId: 'd_same', workflowVersion: 6 } },
    timing: { r1: { ...timingRecord(), deployedWorkflowId: 'd_same' } } });
  assert.ok(report.render(result).includes('note: run r1 ran a different deployed version than the draft under review'));
});

test('timing review: a standard automation draft ahead of the deployed version prints no note', t => {
  const result = reviewFolder(t, { root: { ...writeFlow(), standard: true, version: 7,
    deploymentState: { deployedDefinitionId: 'd_same', workflowVersion: 6 } }, timing: { r1: { ...timingRecord(), deployedWorkflowId: 'd_same' } } });
  assert.ok(!('differsFromDraft' in result.performance));
  assert.ok(!report.render(result).includes('note:'));
  assert.ok(!('differsFromDraft' in reviewPerformance.measure({ r1: timingRecord() },
    { currentDeployedId: 'd_same', draftVersion: 7, deployedWorkflowVersion: 6, standard: true })));
});

test('timing review: a non-standard automation draft ahead of the deployed version prints the note', t => {
  for (const flag of [false, null]) {
    const root = { ...writeFlow(), version: 7, deploymentState: { deployedDefinitionId: 'd_same', workflowVersion: 6 } };
    if (flag !== null) root.standard = flag;
    const result = reviewFolder(t, { root, timing: { r1: { ...timingRecord(), deployedWorkflowId: 'd_same' } } });
    assert.ok(report.render(result).includes('note: run r1 ran a different deployed version than the draft under review'), String(flag));
  }
});

test('timing review: a standard automation run from another deployed definition prints the note', t => {
  const result = reviewFolder(t, { root: { ...writeFlow(), standard: true, version: 7,
    deploymentState: { deployedDefinitionId: 'd_new', workflowVersion: 7 } }, timing: { r1: { ...timingRecord(), deployedWorkflowId: 'd_old' } } });
  assert.ok(report.render(result).includes('note: run r1 ran a different deployed version than the draft under review'));
});

test('timing review: the loop step itself is not marked last pass only', t => {
  const record = timingRecord({ slowest: [{ nodeId: 'n_loop', totalTimeMs: 900 }, { nodeId: 'n_write', totalTimeMs: 40 }] });
  const result = reviewFolder(t, { root: writeFlow(), timing: { r1: record } });
  const marked = Object.fromEntries(result.performance.slowestNodes.map(item => [item.nodeId, item.lastPassOnly]));
  assert.deepEqual(marked, { n_loop: undefined, n_write: true });
  const text = report.render(result);
  assert.ok(text.includes('slowest: n_loop 900 ms (run r1)'), text);
  assert.ok(!text.includes('slowest: n_loop 900 ms (run r1, last pass only)'));
  assert.ok(text.includes('slowest: n_write 40 ms (run r1, last pass only)'));
});

test('timing review: the version note prints even with no slowest nodes', t => {
  const result = reviewFolder(t, { root: { ...writeFlow(), deploymentState: { deployedDefinitionId: 'd_new' } },
    timing: { r1: { ...timingRecord({ slowest: [] }), deployedWorkflowId: 'd_old' } } });
  assert.deepEqual(result.performance.slowestNodes, []);
  assert.ok(report.render(result).includes('note: run r1 ran a different deployed version than the draft under review'));
});

test('timing review: a folder with no slowest nodes and no version diff has no performance block', t => {
  const quiet = built.workflow({ nodes: [built.start(),
    built.action({ nodeId: 'n_fetch', resource: 'storage_by_unifyapps_fetch_records', inputs: { object_type: 'e_order', page: { limit: 100 } } }),
    built.loop({ nodeId: 'n_loop', listSource: '{{ n_fetch.outputs.objects }}' }), built.stop()], edges: [] });
  const result = reviewFolder(t, { root: { ...quiet, deploymentState: { deployedDefinitionId: 'd_old' } },
    timing: { r1: { ...timingRecord({ slowest: [] }), deployedWorkflowId: 'd_old' } } });
  assert.ok(!report.render(result).includes('Performance'));
});

test('timing review: the report prints the version note and last pass marker', t => {
  const result = reviewFolder(t, { root: { ...writeFlow(), deploymentState: { deployedDefinitionId: 'd_new' } },
    timing: { r1: { ...timingRecord(), deployedWorkflowId: 'd_old' } } });
  const text = report.render(result);
  assert.ok(text.includes('slowest: n_write 900 ms (run r1, last pass only)'));
  assert.ok(text.includes('note: run r1 ran a different deployed version than the draft under review'));
});

test('timing review: a timing file that is not JSON is skipped', async t => {
  const directory = tempDir(t);
  writeFolder({ directory, root: writeFlow() });
  const fs = await import('node:fs');
  const path = await import('node:path');
  fs.mkdirSync(path.join(directory, 'timing'), { recursive: true });
  fs.writeFileSync(path.join(directory, 'timing', 'bad.json'), '{not json');
  assert.ok(!('performance' in review.review(directory)));
});

test('timing review: a symlink or a subfolder in the timing folder is skipped', async t => {
  const directory = tempDir(t);
  writeFolder({ directory, root: writeFlow() });
  const fs = await import('node:fs');
  const path = await import('node:path');
  const outside = path.join(directory, 'outside.json');
  fs.writeFileSync(outside, JSON.stringify(timingRecord()));
  const timing = path.join(directory, 'timing');
  fs.mkdirSync(timing, { recursive: true });
  fs.symlinkSync(outside, path.join(timing, 'r_link.json'));
  fs.mkdirSync(path.join(timing, 'r_dir.json'), { recursive: true });
  fs.writeFileSync(path.join(timing, 'r_dir.json', 'inner.json'), JSON.stringify(timingRecord()));
  assert.ok(!('performance' in review.review(directory)));
});
